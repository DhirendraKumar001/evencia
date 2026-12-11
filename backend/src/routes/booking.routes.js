const express = require("express");
const {
  getMyBookings,
  createBooking,
  createPaymentOrder,
  verifyPayment,
  cancelBooking,
} = require("../controllers/booking.controller");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(protect);
router.get("/me", getMyBookings);
router.get("/my", getMyBookings);
router.post("/payment-order", createPaymentOrder);
router.post("/verify-payment", verifyPayment);
router.post("/", createBooking);
router.post("/:id/cancel", cancelBooking);
router.patch("/:id/cancel", cancelBooking);

module.exports = router;
