const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  buildRazorpayOrderPayload,
} = require("../src/controllers/booking.controller");

test("Razorpay order payload contains supported fields and converts the amount to minor units", () => {
  const payload = buildRazorpayOrderPayload({
    booking: {
      _id: 42,
      amount: 1500,
      currency: "INR",
    },
    userId: 7,
  });

  assert.deepEqual(payload, {
    amount: 150000,
    currency: "INR",
    receipt: "booking_42",
    notes: { booking_id: "42", user_id: "7" },
  });
  assert.equal(Object.hasOwn(payload, "expire_by"), false);
});
