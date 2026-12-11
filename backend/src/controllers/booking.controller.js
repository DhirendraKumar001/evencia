const crypto = require("crypto");
const Booking = require("../models/Booking");
const Event = require("../models/Event");
const { getRazorpayClient } = require("../config/razorpay");

const buildRazorpayOrderPayload = ({ booking, userId }) => ({
  amount: Math.round(booking.amount * 100),
  currency: booking.currency,
  receipt: `booking_${booking._id}`,
  notes: { booking_id: String(booking._id), user_id: String(userId) },
});

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.findByUser(req.user._id);
    res.json(bookings);
  } catch (error) {
    next(error);
  }
};

const createBooking = async (req, res, next) => {
  try {
    const eventId = req.body.event || req.params.id;
    const parsedQuantity = Number(req.body.quantity ?? req.body.tickets ?? 1);
    if (!eventId || !Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({
        message: "A valid event ID and positive integer quantity are required",
      });
    }

    const booking = await Booking.create({
      event: eventId,
      user: req.user._id,
      quantity: parsedQuantity,
    });
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
};

const bookEvent = async (req, res, next) => {
  try {
    const tickets = Number(req.body.tickets);
    if (!Number.isInteger(tickets) || tickets < 1) {
      return res
        .status(400)
        .json({ message: "tickets must be a positive whole number" });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    req.body = { ...req.body, event: req.params.id, quantity: tickets };
    if (event.price > 0) return createPaymentOrder(req, res, next);
    return createBooking(req, res, next);
  } catch (error) {
    next(error);
  }
};

const createPaymentOrder = async (req, res, next) => {
  let booking;
  try {
    const eventId = req.body.event || req.params.id;
    const parsedQuantity = Number(req.body.quantity ?? req.body.tickets ?? 1);
    if (!eventId || !Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({
        message: "A valid event ID and positive integer quantity are required",
      });
    }

    const { client, keyId } = getRazorpayClient();
    booking = await Booking.reserveForPayment({
      event: eventId,
      user: req.user._id,
      quantity: parsedQuantity,
    });

    let order;
    try {
      order = await client.orders.create(
        buildRazorpayOrderPayload({ booking, userId: req.user._id }),
      );
    } catch (error) {
      const description =
        error?.error?.description || error?.message || "Unknown Razorpay error";
      console.error("Razorpay order creation failed:", {
        statusCode: error?.statusCode,
        code: error?.error?.code,
        description,
      });
      try {
        await Booking.setCancelled(booking._id);
      } catch (cleanupError) {
        console.error(
          "Could not release failed payment reservation:",
          cleanupError.message,
        );
      }
      return res.status(502).json({
        message: `Unable to create a payment order: ${description}`,
      });
    }

    await Booking.attachOrder({
      bookingId: booking._id,
      userId: req.user._id,
      orderId: order.id,
    });
    res.status(201).json({
      bookingId: booking._id,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      eventTitle: booking.event.title,
    });
  } catch (error) {
    if (booking) {
      try {
        await Booking.setCancelled(booking._id);
      } catch (cleanupError) {
        console.error(
          "Could not release payment reservation:",
          cleanupError.message,
        );
      }
    }
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body;
    if (
      !Number.isInteger(Number(bookingId)) ||
      Number(bookingId) < 1 ||
      typeof orderId !== "string" ||
      typeof paymentId !== "string" ||
      typeof signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(signature)
    ) {
      return res
        .status(400)
        .json({ message: "Invalid payment verification details" });
    }

    const booking = await Booking.findById(Number(bookingId));
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (Number(booking.user) !== Number(req.user._id)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (!booking.razorpayOrderId || booking.razorpayOrderId !== orderId) {
      return res
        .status(400)
        .json({ message: "Payment order does not match this booking" });
    }

    const { client } = getRazorpayClient();
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest();
    const receivedSignature = Buffer.from(signature, "hex");
    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      return res.status(400).json({ message: "Payment signature is invalid" });
    }

    const expectedAmount = Math.round(booking.amount * 100);
    let payment = await client.payments.fetch(paymentId);
    if (
      payment.order_id !== orderId ||
      Number(payment.amount) !== expectedAmount ||
      payment.currency !== booking.currency
    ) {
      return res
        .status(409)
        .json({ message: "Payment has not been captured for this booking" });
    }
    if (payment.status === "authorized") {
      payment = await client.payments.capture(
        paymentId,
        expectedAmount,
        booking.currency,
      );
    }
    if (payment.status !== "captured") {
      return res
        .status(409)
        .json({ message: "Payment has not been captured for this booking" });
    }

    const confirmedBooking = await Booking.confirmPayment({
      bookingId: Number(bookingId),
      userId: req.user._id,
      orderId,
      paymentId,
    });
    if (confirmedBooking.expired) {
      return res.status(409).json({
        message: "The payment reservation expired. Please contact support.",
      });
    }
    res.json(confirmedBooking);
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const cancellation = await Booking.beginCancellation(
      req.params.id,
      req.user._id,
    );
    if (!cancellation.needsRefund) {
      return res.json(cancellation.booking);
    }

    let refund;
    try {
      const { client } = getRazorpayClient();
      refund = await client.payments.refund(cancellation.paymentId, {
        amount: Math.round(cancellation.amount * 100),
        notes: { booking_id: String(req.params.id) },
      });
      if (!refund.id)
        throw new Error("Razorpay did not return a refund reference");
    } catch (error) {
      await Booking.rollbackCancellation(req.params.id);
      if (error.status === 503) {
        return res.status(503).json({ message: error.message });
      }
      console.error("Razorpay refund failed:", error.message);
      return res.status(502).json({
        message: "Unable to refund this booking. It remains confirmed.",
      });
    }

    res.json(await Booking.finishCancellation(req.params.id, refund.id));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyBookings,
  createBooking,
  bookEvent,
  createPaymentOrder,
  verifyPayment,
  cancelBooking,
  buildRazorpayOrderPayload,
};
