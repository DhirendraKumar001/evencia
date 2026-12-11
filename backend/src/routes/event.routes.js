const express = require("express");
const {
  getEvents,
  searchEvents,
  getAdminEvents,
  getEvent,
  createEvent,
  updateEvent,
  addSeats,
  deleteEvent,
} = require("../controllers/event.controller");
const { bookEvent } = require("../controllers/booking.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/", getEvents);
router.get("/search", searchEvents);
router.get("/admin", protect, authorize("admin"), getAdminEvents);
router.post("/", protect, authorize("admin"), createEvent);
router.post("/:id/book", protect, bookEvent);
router.post("/:id/add-seats", protect, authorize("admin"), addSeats);
router.get("/:id", getEvent);
router.put("/:id", protect, authorize("admin"), updateEvent);
router.delete("/:id", protect, authorize("admin"), deleteEvent);

module.exports = router;
