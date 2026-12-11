require("dotenv").config({ quiet: true });

const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const app = require("../src/app");
const { connectDB, getPool } = require("../src/config/db");
const Booking = require("../src/models/Booking");

let server;
let baseUrl;
let adminToken;
let userToken;
let otherUserToken;
let adminId;
let userId;
let otherUserId;
const eventIds = [];
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const eventCode = `TEST-${suffix}`.toUpperCase();

const request = async (path, { method = "GET", token, body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
};

const register = async (label) => {
  const { response, data } = await request("/api/auth/register", {
    method: "POST",
    body: {
      name: `Test ${label}`,
      email: `test-${label}-${suffix}@example.test`,
      password: "Test-only-password-123!",
    },
  });
  assert.equal(response.status, 201, data?.message);
  return data;
};

before(async () => {
  await connectDB();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const admin = await register("admin");
  adminId = admin.user.id;
  adminToken = admin.token;
  await getPool().execute("UPDATE users SET role = 'admin' WHERE id = ?", [
    adminId,
  ]);

  const user = await register("user");
  userId = user.user.id;
  userToken = user.token;

  const otherUser = await register("other");
  otherUserId = otherUser.user.id;
  otherUserToken = otherUser.token;
  await getPool().execute("UPDATE users SET role = 'organizer' WHERE id = ?", [
    otherUserId,
  ]);
});

after(async () => {
  if (eventIds.length) {
    await getPool().execute(
      `DELETE FROM events WHERE id IN (${eventIds.map(() => "?").join(",")})`,
      eventIds,
    );
  }
  const userIds = [adminId, userId, otherUserId].filter(Boolean);
  if (userIds.length) {
    await getPool().execute(
      `DELETE FROM users WHERE id IN (${userIds.map(() => "?").join(",")})`,
      userIds,
    );
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  await getPool().end();
});

test("event codes, search, capacity, and booking rules are enforced", async () => {
  const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const eventPayload = {
    eventCode,
    title: `API Test Event ${suffix}`,
    location: "Test Venue",
    category: "Music",
    date: futureDate,
    capacity: 3,
    price: 0,
    currency: "INR",
  };

  const forbiddenCreate = await request("/api/events", {
    method: "POST",
    token: userToken,
    body: eventPayload,
  });
  assert.equal(forbiddenCreate.response.status, 403);
  const organizerCreate = await request("/api/events", {
    method: "POST",
    token: otherUserToken,
    body: { ...eventPayload, eventCode: `${eventCode}-ORGANIZER` },
  });
  if (organizerCreate.response.status === 201)
    eventIds.push(organizerCreate.data._id);
  assert.equal(organizerCreate.response.status, 403);

  const created = await request("/api/events", {
    method: "POST",
    token: adminToken,
    body: eventPayload,
  });
  assert.equal(created.response.status, 201, created.data?.message);
  const eventId = created.data._id;
  eventIds.push(eventId);
  assert.equal(created.data.eventCode, eventCode);
  assert.equal(created.data.availableSeats, 3);

  const duplicate = await request("/api/events", {
    method: "POST",
    token: adminToken,
    body: { ...eventPayload, title: "Duplicate event" },
  });
  assert.equal(duplicate.response.status, 409);

  const secondCode = `${eventCode}-SECOND`;
  const secondCreated = await request("/api/events", {
    method: "POST",
    token: adminToken,
    body: {
      ...eventPayload,
      eventCode: secondCode,
      title: "Second test event",
    },
  });
  assert.equal(secondCreated.response.status, 201);
  eventIds.push(secondCreated.data._id);

  const paidEvent = await request("/api/events", {
    method: "POST",
    token: adminToken,
    body: {
      ...eventPayload,
      eventCode: `${eventCode}-PAID`,
      title: "Paid snapshot event",
      capacity: 4,
      price: 25.5,
      currency: "USD",
    },
  });
  assert.equal(paidEvent.response.status, 201);
  eventIds.push(paidEvent.data._id);
  const paidReservation = await Booking.reserveForPayment({
    event: paidEvent.data._id,
    user: userId,
    quantity: 2,
  });
  assert.equal(paidReservation.amount, 51);
  assert.equal(paidReservation.currency, "USD");
  await getPool().execute("UPDATE events SET price = 100 WHERE id = ?", [
    paidEvent.data._id,
  ]);
  const snapshot = await Booking.findById(paidReservation._id);
  assert.equal(snapshot.amount, 51);
  await Booking.setCancelled(paidReservation._id);

  const previousRazorpayKeyId = process.env.RAZORPAY_KEY_ID;
  const previousRazorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  let unavailableCheckout;
  try {
    unavailableCheckout = await request(
      `/api/events/${paidEvent.data._id}/book`,
      {
        method: "POST",
        token: userToken,
        body: { tickets: 1 },
      },
    );
  } finally {
    if (previousRazorpayKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = previousRazorpayKeyId;
    if (previousRazorpayKeySecret === undefined)
      delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = previousRazorpayKeySecret;
  }
  assert.equal(unavailableCheckout.response.status, 503);
  assert.match(
    unavailableCheckout.data.message,
    /RAZORPAY_KEY_ID.*RAZORPAY_KEY_SECRET/i,
  );
  assert.equal(
    (await request(`/api/events/${paidEvent.data._id}`)).data.availableSeats,
    4,
  );

  const duplicateUpdate = await request(`/api/events/${eventId}`, {
    method: "PUT",
    token: adminToken,
    body: { eventCode: secondCode },
  });
  assert.equal(duplicateUpdate.response.status, 409);

  const forbiddenUpdate = await request(`/api/events/${eventId}`, {
    method: "PUT",
    token: userToken,
    body: { title: "Unauthorized update" },
  });
  assert.equal(forbiddenUpdate.response.status, 403);
  const forbiddenDelete = await request(`/api/events/${eventId}`, {
    method: "DELETE",
    token: userToken,
  });
  assert.equal(forbiddenDelete.response.status, 403);

  const search = new URLSearchParams({
    name: "API Test",
    venue: "Test Venue",
    category: "Music",
    startDate: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    minPrice: "0",
    maxPrice: "0",
  });
  const matches = await request(`/api/events/search?${search}`);
  assert.equal(matches.response.status, 200);
  assert.ok(matches.data.some((event) => event._id === eventId));

  const invalidCount = await request(`/api/events/${eventId}/book`, {
    method: "POST",
    token: userToken,
    body: { tickets: 0 },
  });
  assert.equal(invalidCount.response.status, 400);

  const booked = await request(`/api/events/${eventId}/book`, {
    method: "POST",
    token: userToken,
    body: { tickets: 2 },
  });
  assert.equal(booked.response.status, 201, booked.data?.message);
  assert.equal(booked.data.quantity, 2);
  assert.equal(booked.data.status, "confirmed");
  assert.equal(booked.data.amount, 0);
  assert.ok(booked.data.createdAt);

  const afterBooking = await request(`/api/events/${eventId}`);
  assert.equal(afterBooking.data.availableSeats, 1);
  const undersizedCapacity = await request(`/api/events/${eventId}`, {
    method: "PUT",
    token: adminToken,
    body: { capacity: 1 },
  });
  assert.equal(undersizedCapacity.response.status, 409);
  assert.equal(
    (await request(`/api/events/${eventId}`)).data.availableSeats,
    1,
  );
  const oversold = await request(`/api/events/${eventId}/book`, {
    method: "POST",
    token: userToken,
    body: { tickets: 2 },
  });
  assert.equal(oversold.response.status, 409);
  assert.equal(
    (await request(`/api/events/${eventId}`)).data.availableSeats,
    1,
  );

  const unauthorizedSeats = await request(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    token: userToken,
    body: { seats: 50 },
  });
  assert.equal(unauthorizedSeats.response.status, 403);
  const invalidSeats = await request(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    token: adminToken,
    body: { seats: 0 },
  });
  assert.equal(invalidSeats.response.status, 400);
  const addedSeats = await request(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    token: adminToken,
    body: { seats: 50 },
  });
  assert.equal(addedSeats.response.status, 200, addedSeats.data?.message);
  assert.equal(addedSeats.data.availableSeats, 51);

  const myBookings = await request("/api/bookings/me", { token: userToken });
  assert.equal(myBookings.response.status, 200);
  const bookingId = myBookings.data.find(
    (booking) => booking.event._id === eventId,
  )?._id;
  assert.ok(bookingId);

  const otherUserCancel = await request(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token: otherUserToken,
  });
  assert.equal(otherUserCancel.response.status, 403);

  await request(`/api/events/${eventId}`, {
    method: "PUT",
    token: adminToken,
    body: { date: new Date(Date.now() - 60 * 1000).toISOString() },
  });
  const pastEvents = await request("/api/events");
  assert.ok(!pastEvents.data.some((event) => event._id === eventId));
  const pastBooking = await request(`/api/events/${eventId}/book`, {
    method: "POST",
    token: userToken,
    body: { tickets: 1 },
  });
  assert.equal(pastBooking.response.status, 409);
  const lateCancel = await request(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token: userToken,
  });
  assert.equal(lateCancel.response.status, 409);

  await request(`/api/events/${eventId}`, {
    method: "PUT",
    token: adminToken,
    body: { date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() },
  });
  const cancelled = await request(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token: userToken,
  });
  assert.equal(cancelled.response.status, 200, cancelled.data?.message);
  assert.equal(cancelled.data.status, "cancelled");
  assert.equal(
    (await request(`/api/events/${eventId}`)).data.availableSeats,
    53,
  );

  const cancelledAgain = await request(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token: userToken,
  });
  assert.equal(cancelledAgain.response.status, 409);
});
