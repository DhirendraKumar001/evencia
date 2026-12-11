const Event = require("../models/Event");
const SUPPORTED_CURRENCIES = new Set(["INR", "USD"]);
const EVENT_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{0,49}$/;

const getEvents = async (req, res, next) => {
  try {
    res.json(await Event.findAll());
  } catch (error) {
    next(error);
  }
};

const searchEvents = async (req, res, next) => {
  try {
    const filters = {};
    for (const key of ["startDate", "endDate"]) {
      if (req.query[key] !== undefined) {
        const date = new Date(req.query[key]);
        if (Number.isNaN(date.getTime())) {
          return res
            .status(400)
            .json({ message: `${key} must be a valid date` });
        }
        if (key === "endDate" && /^\d{4}-\d{2}-\d{2}$/.test(req.query[key])) {
          date.setUTCHours(23, 59, 59, 999);
        }
        filters[key] = date;
      }
    }
    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      return res
        .status(400)
        .json({ message: "startDate must be before or equal to endDate" });
    }
    for (const key of ["minPrice", "maxPrice"]) {
      if (req.query[key] !== undefined) {
        const price = Number(req.query[key]);
        if (!Number.isFinite(price) || price < 0) {
          return res
            .status(400)
            .json({ message: `${key} must be a non-negative number` });
        }
        filters[key] = price;
      }
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      return res
        .status(400)
        .json({ message: "minPrice must be less than or equal to maxPrice" });
    }

    filters.search = String(req.query.search || req.query.q || "").trim();
    filters.name = String(req.query.name || "").trim();
    filters.venue = String(req.query.venue || "").trim();
    filters.category = String(req.query.category || "").trim();
    res.json(await Event.findAll({ filters }));
  } catch (error) {
    next(error);
  }
};

const getAdminEvents = async (req, res, next) => {
  try {
    res.json(await Event.findAll({ upcomingOnly: false }));
  } catch (error) {
    next(error);
  }
};

const getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (error) {
    next(error);
  }
};

const createEvent = async (req, res, next) => {
  try {
    const { description, date, price, category } = req.body;
    const title = String(req.body.title ?? req.body.name ?? "").trim();
    const location = String(req.body.location ?? req.body.venue ?? "").trim();
    const eventCode = String(req.body.eventCode ?? req.body.event_code ?? "")
      .trim()
      .toUpperCase();
    const capacity = Number(req.body.capacity ?? req.body.seats);
    const parsedDate = new Date(date);
    const parsedPrice = Number(price ?? 0);
    const currency = req.body.currency || "INR";

    if (
      !title ||
      !location ||
      !category ||
      !EVENT_CODE_PATTERN.test(eventCode) ||
      !date ||
      Number.isNaN(parsedDate.getTime()) ||
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !SUPPORTED_CURRENCIES.has(currency)
    ) {
      return res.status(400).json({
        message:
          "A valid event code, name, venue, category, date, ticket price, and seat count are required",
      });
    }

    const event = await Event.create({
      eventCode,
      title,
      description,
      location,
      date: parsedDate,
      capacity,
      price: parsedPrice,
      currency,
      category: String(category).trim(),
      organizer: req.user._id,
    });
    res.status(201).json(event);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "An event with this event code already exists" });
    }
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const body = { ...req.body };
    if (body.name !== undefined && body.title === undefined)
      body.title = body.name;
    if (body.venue !== undefined && body.location === undefined)
      body.location = body.venue;
    if (body.event_code !== undefined && body.eventCode === undefined)
      body.eventCode = body.event_code;
    if (body.eventCode !== undefined) {
      body.eventCode = String(body.eventCode).trim().toUpperCase();
      if (!EVENT_CODE_PATTERN.test(body.eventCode)) {
        return res.status(400).json({
          message:
            "Event code must use 1-50 letters, numbers, dashes, or underscores",
        });
      }
    }
    if (
      (body.capacity !== undefined &&
        (!Number.isInteger(Number(body.capacity)) ||
          Number(body.capacity) < 1)) ||
      (body.date !== undefined &&
        Number.isNaN(new Date(body.date).getTime())) ||
      (body.price !== undefined &&
        (!Number.isFinite(Number(body.price)) || Number(body.price) < 0)) ||
      (body.currency !== undefined && !SUPPORTED_CURRENCIES.has(body.currency))
    ) {
      return res
        .status(400)
        .json({ message: "Date, capacity, price, or currency is invalid" });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    const updated = await Event.update(req.params.id, body);
    res.json(updated);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "An event with this event code already exists" });
    }
    next(error);
  }
};

const addSeats = async (req, res, next) => {
  try {
    const seats = Number(req.body.seats);
    if (!Number.isSafeInteger(seats) || seats < 1) {
      return res
        .status(400)
        .json({ message: "seats must be a positive whole number" });
    }
    const event = await Event.addSeats(req.params.id, seats);
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const removed = await Event.remove(req.params.id);
    if (!removed) return res.status(404).json({ message: "Event not found" });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  searchEvents,
  getAdminEvents,
  getEvent,
  createEvent,
  updateEvent,
  addSeats,
  deleteEvent,
};
