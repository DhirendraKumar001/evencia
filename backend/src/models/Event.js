const { getPool } = require("../config/db");

const eventSelect = `
  SELECT e.id, e.event_code, e.title, e.description, e.location, e.date, e.capacity,
         GREATEST(
           CAST(e.capacity AS SIGNED) - COALESCE((
             SELECT SUM(b.quantity)
             FROM bookings b
             WHERE b.event_id = e.id
               AND (b.status IN ('confirmed', 'refunding')
                 OR (b.status = 'pending' AND b.expires_at > UTC_TIMESTAMP()))
           ), 0),
           0
         ) AS available_seats,
         e.price, e.currency, e.category, e.organizer_id, e.created_at, e.updated_at,
         u.id AS organizer_user_id, u.name AS organizer_name, u.email AS organizer_email
  FROM events e
  JOIN users u ON u.id = e.organizer_id
`;

const toEvent = (row) =>
  row && {
    _id: row.id,
    eventCode: row.event_code,
    title: row.title,
    name: row.title,
    description: row.description,
    location: row.location,
    venue: row.location,
    date: row.date,
    capacity: row.capacity,
    availableSeats: Number(row.available_seats),
    price: Number(row.price),
    currency: row.currency || "INR",
    category: row.category,
    organizerId: row.organizer_id,
    organizer: {
      _id: row.organizer_user_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

const findAll = async ({ upcomingOnly = true, filters = {} } = {}) => {
  const conditions = [];
  const values = [];
  if (upcomingOnly) conditions.push("e.date > UTC_TIMESTAMP()");
  if (filters.search) {
    conditions.push(
      "(LOWER(e.title) LIKE ? OR LOWER(e.location) LIKE ? OR LOWER(e.category) LIKE ?)",
    );
    const term = `%${filters.search.toLowerCase()}%`;
    values.push(term, term, term);
  }
  if (filters.name) {
    conditions.push("LOWER(e.title) LIKE ?");
    values.push(`%${filters.name.toLowerCase()}%`);
  }
  if (filters.venue) {
    conditions.push("LOWER(e.location) LIKE ?");
    values.push(`%${filters.venue.toLowerCase()}%`);
  }
  if (filters.category) {
    conditions.push("LOWER(e.category) = ?");
    values.push(filters.category.toLowerCase());
  }
  if (filters.startDate) {
    conditions.push("e.date >= ?");
    values.push(filters.startDate);
  }
  if (filters.endDate) {
    conditions.push("e.date <= ?");
    values.push(filters.endDate);
  }
  if (filters.minPrice !== undefined) {
    conditions.push("e.price >= ?");
    values.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    conditions.push("e.price <= ?");
    values.push(filters.maxPrice);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [rows] = await getPool().execute(
    `${eventSelect} ${where} ORDER BY e.date ASC`,
    values,
  );
  return rows.map(toEvent);
};

const findById = async (id) => {
  const [rows] = await getPool().execute(`${eventSelect} WHERE e.id = ?`, [id]);
  return toEvent(rows[0]);
};

const create = async ({
  eventCode,
  title,
  description,
  location,
  date,
  capacity,
  price = 0,
  currency = "INR",
  category,
  organizer,
}) => {
  const [result] = await getPool().execute(
    `INSERT INTO events
      (event_code, title, description, location, date, capacity, price, currency, category, organizer_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      eventCode,
      title,
      description || null,
      location,
      date,
      capacity,
      price,
      currency,
      category,
      organizer,
    ],
  );
  return findById(result.insertId);
};

const update = async (id, fields) => {
  const normalized = { ...fields };
  if (normalized.name !== undefined && normalized.title === undefined)
    normalized.title = normalized.name;
  if (normalized.venue !== undefined && normalized.location === undefined)
    normalized.location = normalized.venue;
  if (
    normalized.event_code !== undefined &&
    normalized.eventCode === undefined
  ) {
    normalized.eventCode = normalized.event_code;
  }

  const columns = {
    eventCode: "event_code",
    title: "title",
    description: "description",
    location: "location",
    date: "date",
    capacity: "capacity",
    price: "price",
    currency: "currency",
    category: "category",
  };
  const entries = Object.entries(normalized)
    .filter(([key]) => columns[key])
    .map(([key, value]) => [key, key === "date" ? new Date(value) : value]);

  if (!entries.length) return findById(id);
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();
    const [events] = await connection.execute(
      "SELECT id FROM events WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!events[0]) {
      const error = new Error("Event not found");
      error.status = 404;
      throw error;
    }
    if (entries.some(([key]) => key === "capacity")) {
      const [totals] = await connection.execute(
        `SELECT COALESCE(SUM(quantity), 0) AS booked FROM bookings
         WHERE event_id = ? AND (status IN ('confirmed', 'refunding')
           OR (status = 'pending' AND expires_at > UTC_TIMESTAMP()))`,
        [id],
      );
      const requestedCapacity = Number(normalized.capacity);
      if (requestedCapacity < Number(totals[0].booked)) {
        const error = new Error(
          "Capacity cannot be lower than the number of reserved tickets",
        );
        error.status = 409;
        throw error;
      }
    }

    const assignments = entries
      .map(([key]) => `\`${columns[key]}\` = ?`)
      .join(", ");
    const values = entries.map(([, value]) => value);
    await connection.execute(`UPDATE events SET ${assignments} WHERE id = ?`, [
      ...values,
      id,
    ]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return findById(id);
};

const addSeats = async (id, seats) => {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [events] = await connection.execute(
      "SELECT id, capacity FROM events WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!events[0]) {
      const error = new Error("Event not found");
      error.status = 404;
      throw error;
    }
    if (Number(events[0].capacity) + seats > 4294967295) {
      const error = new Error(
        "Seat count exceeds the supported event capacity",
      );
      error.status = 400;
      throw error;
    }
    await connection.execute(
      "UPDATE events SET capacity = capacity + ? WHERE id = ?",
      [seats, id],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return findById(id);
};

const remove = async (id) => {
  const [result] = await getPool().execute("DELETE FROM events WHERE id = ?", [
    id,
  ]);
  return result.affectedRows > 0;
};

module.exports = { findAll, findById, create, update, addSeats, remove };
