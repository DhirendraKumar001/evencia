const { getPool } = require("../config/db");

const bookingSelect = `
  SELECT b.id, b.event_id, b.user_id, b.quantity, b.amount AS booking_amount,
         b.currency AS booking_currency, b.razorpay_order_id, b.razorpay_payment_id,
         b.expires_at, b.status, b.created_at, b.updated_at,
         e.event_code AS event_code, e.title AS event_title, e.description AS event_description,
         e.location AS event_location, e.date AS event_date, e.capacity AS event_capacity,
         GREATEST(
           CAST(e.capacity AS SIGNED) - COALESCE((
             SELECT SUM(reserved.quantity)
             FROM bookings reserved
             WHERE reserved.event_id = e.id
               AND (reserved.status IN ('confirmed', 'refunding')
                 OR (reserved.status = 'pending' AND reserved.expires_at > UTC_TIMESTAMP()))
           ), 0),
           0
         ) AS event_available_seats,
         e.price AS event_price, e.currency AS event_currency, e.category AS event_category,
         u.name AS event_organizer_name, u.email AS event_organizer_email
  FROM bookings b
  JOIN events e ON e.id = b.event_id
  JOIN users u ON u.id = e.organizer_id
`;

const toBooking = (row) =>
  row && {
    _id: row.id,
    event: row.event_title
      ? {
          _id: row.event_id,
          eventCode: row.event_code,
          title: row.event_title,
          name: row.event_title,
          description: row.event_description,
          location: row.event_location,
          venue: row.event_location,
          date: row.event_date,
          capacity: row.event_capacity,
          availableSeats: Number(row.event_available_seats),
          price: Number(row.event_price),
          currency: row.event_currency || "INR",
          category: row.event_category,
          organizer: {
            name: row.event_organizer_name,
            email: row.event_organizer_email,
          },
        }
      : row.event_id,
    user: row.user_id,
    quantity: row.quantity,
    amount:
      Number(row.booking_amount) ||
      Number(row.event_price || 0) * Number(row.quantity),
    currency: row.booking_currency || row.event_currency || "INR",
    razorpayOrderId: row.razorpay_order_id,
    razorpayPaymentId: row.razorpay_payment_id,
    expiresAt: row.expires_at,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

const expirePendingForEvent = async (connection, eventId) => {
  await connection.execute(
    `UPDATE bookings SET status = 'cancelled'
     WHERE event_id = ? AND status = 'pending'
       AND (expires_at IS NULL OR expires_at <= UTC_TIMESTAMP())`,
    [eventId],
  );
};

const countReservedTickets = async (connection, eventId) => {
  const [totals] = await connection.execute(
    `SELECT COALESCE(SUM(quantity), 0) AS booked
     FROM bookings
     WHERE event_id = ?
       AND (status IN ('confirmed', 'refunding')
         OR (status = 'pending' AND expires_at > UTC_TIMESTAMP()))`,
    [eventId],
  );
  return Number(totals[0].booked);
};

const findByUser = async (userId) => {
  const [rows] = await getPool().execute(
    `${bookingSelect} WHERE b.user_id = ? ORDER BY b.created_at DESC`,
    [userId],
  );
  return rows.map(toBooking);
};

const create = async ({ event: eventId, user: userId, quantity }) => {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();
    const [events] = await connection.execute(
      "SELECT id, capacity, price, currency, date FROM events WHERE id = ? FOR UPDATE",
      [eventId],
    );

    if (!events[0]) {
      const error = new Error("Event not found");
      error.status = 404;
      throw error;
    }

    if (new Date(events[0].date).getTime() <= Date.now()) {
      const error = new Error("This event has already started");
      error.status = 409;
      throw error;
    }

    if (Number(events[0].price) > 0) {
      const error = new Error("Payment is required for this event");
      error.status = 402;
      throw error;
    }

    await expirePendingForEvent(connection, eventId);
    if (
      (await countReservedTickets(connection, eventId)) + quantity >
      events[0].capacity
    ) {
      const error = new Error("Not enough tickets available");
      error.status = 409;
      throw error;
    }

    const [result] = await connection.execute(
      `INSERT INTO bookings (event_id, user_id, quantity, amount, currency, status)
       VALUES (?, ?, ?, 0, ?, 'confirmed')`,
      [eventId, userId, quantity, events[0].currency || "INR"],
    );
    await connection.commit();
    return findById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const reserveForPayment = async ({
  event: eventId,
  user: userId,
  quantity,
}) => {
  const connection = await getPool().getConnection();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  try {
    await connection.beginTransaction();
    const [events] = await connection.execute(
      "SELECT id, title, capacity, price, currency, date FROM events WHERE id = ? FOR UPDATE",
      [eventId],
    );

    if (!events[0]) {
      const error = new Error("Event not found");
      error.status = 404;
      throw error;
    }

    if (new Date(events[0].date).getTime() <= Date.now()) {
      const error = new Error("This event has already started");
      error.status = 409;
      throw error;
    }

    const price = Number(events[0].price);
    if (price <= 0) {
      const error = new Error("This event does not require payment");
      error.status = 400;
      throw error;
    }

    const amount = Math.round(price * quantity * 100) / 100;
    if (!Number.isSafeInteger(Math.round(amount * 100))) {
      const error = new Error("The total exceeds the supported payment amount");
      error.status = 400;
      throw error;
    }

    await expirePendingForEvent(connection, eventId);
    if (
      (await countReservedTickets(connection, eventId)) + quantity >
      events[0].capacity
    ) {
      const error = new Error("Not enough tickets available");
      error.status = 409;
      throw error;
    }

    const currency = events[0].currency || "INR";
    const [result] = await connection.execute(
      `INSERT INTO bookings
        (event_id, user_id, quantity, amount, currency, expires_at, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [eventId, userId, quantity, amount, currency, expiresAt],
    );
    await connection.commit();
    return {
      _id: result.insertId,
      event: { _id: eventId, title: events[0].title },
      user: userId,
      quantity,
      amount,
      currency,
      expiresAt,
      status: "pending",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const attachOrder = async ({ bookingId, userId, orderId }) => {
  const [result] = await getPool().execute(
    `UPDATE bookings SET razorpay_order_id = ?
     WHERE id = ? AND user_id = ? AND status = 'pending' AND expires_at > UTC_TIMESTAMP()`,
    [orderId, bookingId, userId],
  );
  if (!result.affectedRows) {
    const error = new Error("Payment reservation expired; please try again");
    error.status = 409;
    throw error;
  }
};

const findById = async (id) => {
  const [rows] = await getPool().execute(`${bookingSelect} WHERE b.id = ?`, [
    id,
  ]);
  return toBooking(rows[0]);
};

const beginCancellation = async (id, userId) => {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();
    const [references] = await connection.execute(
      "SELECT event_id FROM bookings WHERE id = ?",
      [id],
    );
    if (!references[0]) {
      const error = new Error("Booking not found");
      error.status = 404;
      throw error;
    }

    const [events] = await connection.execute(
      "SELECT date FROM events WHERE id = ? FOR UPDATE",
      [references[0].event_id],
    );
    const [rows] = await connection.execute(
      `SELECT user_id, status, amount, currency, razorpay_payment_id
       FROM bookings WHERE id = ? FOR UPDATE`,
      [id],
    );
    const booking = rows[0];
    if (Number(booking.user_id) !== Number(userId)) {
      const error = new Error("Forbidden");
      error.status = 403;
      throw error;
    }
    if (booking.status === "cancelled") {
      const error = new Error("Booking has already been cancelled");
      error.status = 409;
      throw error;
    }
    if (booking.status !== "confirmed" && booking.status !== "pending") {
      const error = new Error(
        "Booking cannot be cancelled in its current state",
      );
      error.status = 409;
      throw error;
    }
    if (!events[0] || new Date(events[0].date).getTime() <= Date.now()) {
      const error = new Error(
        "Bookings can only be cancelled before the event starts",
      );
      error.status = 409;
      throw error;
    }

    if (booking.status === "pending" || !booking.razorpay_payment_id) {
      await connection.execute(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ?",
        [id],
      );
      await connection.commit();
      return { booking: await findById(id) };
    }

    await connection.execute(
      "UPDATE bookings SET status = 'refunding' WHERE id = ?",
      [id],
    );
    await connection.commit();
    return {
      needsRefund: true,
      paymentId: booking.razorpay_payment_id,
      amount: Number(booking.amount),
      currency: booking.currency,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const finishCancellation = async (id, refundId) => {
  const [result] = await getPool().execute(
    `UPDATE bookings SET status = 'cancelled', razorpay_refund_id = ?
     WHERE id = ? AND status = 'refunding'`,
    [refundId, id],
  );
  if (!result.affectedRows) {
    const error = new Error("Booking cancellation could not be completed");
    error.status = 409;
    throw error;
  }
  return findById(id);
};

const rollbackCancellation = async (id) => {
  await getPool().execute(
    "UPDATE bookings SET status = 'confirmed' WHERE id = ? AND status = 'refunding'",
    [id],
  );
};

const confirmPayment = async ({ bookingId, userId, orderId, paymentId }) => {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();
    const [references] = await connection.execute(
      "SELECT event_id FROM bookings WHERE id = ? AND user_id = ?",
      [bookingId, userId],
    );
    if (!references[0]) {
      const error = new Error("Booking not found");
      error.status = 404;
      throw error;
    }

    await connection.execute("SELECT id FROM events WHERE id = ? FOR UPDATE", [
      references[0].event_id,
    ]);
    const [rows] = await connection.execute(
      `SELECT status, razorpay_order_id, razorpay_payment_id, expires_at
       FROM bookings WHERE id = ? AND user_id = ? FOR UPDATE`,
      [bookingId, userId],
    );
    const booking = rows[0];

    if (
      booking.status === "confirmed" &&
      booking.razorpay_payment_id === paymentId
    ) {
      await connection.commit();
      return findById(bookingId);
    }
    if (booking.status !== "pending" || booking.razorpay_order_id !== orderId) {
      const error = new Error("Booking is no longer awaiting this payment");
      error.status = 409;
      throw error;
    }
    if (
      !booking.expires_at ||
      new Date(booking.expires_at).getTime() <= Date.now()
    ) {
      await connection.execute(
        "UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'pending'",
        [bookingId],
      );
      await connection.commit();
      return { expired: true };
    }

    await connection.execute(
      `UPDATE bookings
       SET status = 'confirmed', razorpay_payment_id = ?, expires_at = NULL
       WHERE id = ? AND status = 'pending'`,
      [paymentId, bookingId],
    );
    await connection.commit();
    return findById(bookingId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const setCancelled = async (id) => {
  await getPool().execute(
    `UPDATE bookings SET status = 'cancelled'
     WHERE id = ? AND status = 'pending'`,
    [id],
  );
  return findById(id);
};

module.exports = {
  findByUser,
  create,
  reserveForPayment,
  attachOrder,
  findById,
  beginCancellation,
  finishCancellation,
  rollbackCancellation,
  confirmPayment,
  setCancelled,
};
