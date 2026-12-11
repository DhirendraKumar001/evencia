const mysql = require("mysql2/promise");

let pool;

const connectDB = async () => {
  const { DB_HOST, DB_USER, DB_PASSWORD = "", DB_NAME } = process.env;
  const DB_PORT = Number(process.env.DB_PORT || 3306);

  if (!DB_HOST || !DB_USER || !DB_NAME) {
    throw new Error("DB_HOST, DB_USER, and DB_NAME must be configured");
  }

  const bootstrap = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
  });

  try {
    const escapedDatabaseName = DB_NAME.replace(/`/g, "``");
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${escapedDatabaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await bootstrap.end();
  }

  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: false,
    timezone: "Z",
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('user', 'organizer', 'admin') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      event_code VARCHAR(50) NOT NULL UNIQUE,
      title VARCHAR(180) NOT NULL,
      description TEXT,
      location VARCHAR(255) NOT NULL,
      date DATETIME NOT NULL,
      capacity INT UNSIGNED NOT NULL,
      price DECIMAL(10, 2) NOT NULL DEFAULT 0,
      currency CHAR(3) NOT NULL DEFAULT 'INR',
      category VARCHAR(80),
      organizer_id INT UNSIGNED NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users(id)
    ) ENGINE=InnoDB
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      event_id INT UNSIGNED NOT NULL,
      user_id INT UNSIGNED NOT NULL,
      quantity INT UNSIGNED NOT NULL DEFAULT 1,
      amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
      currency CHAR(3) NOT NULL DEFAULT 'INR',
      razorpay_order_id VARCHAR(80) NULL UNIQUE,
      razorpay_payment_id VARCHAR(80) NULL UNIQUE,
      expires_at DATETIME NULL,
      status ENUM('pending', 'confirmed', 'cancelled', 'refunding') NOT NULL DEFAULT 'confirmed',
      razorpay_refund_id VARCHAR(80) NULL UNIQUE,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_bookings_event_status (event_id, status),
      INDEX idx_bookings_user (user_id),
      CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
      CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);

  const ensureColumn = async (table, column, definition) => {
    const [rows] = await pool.execute(
      `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column],
    );
    if (!rows.length) {
      await pool.query(
        `ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`,
      );
    }
  };

  await ensureColumn("events", "event_code", "VARCHAR(50) NULL");
  const [eventCodeColumns] = await pool.execute(
    `SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'events' AND COLUMN_NAME = 'event_code'`,
  );
  if (eventCodeColumns[0]?.IS_NULLABLE === "YES") {
    await pool.query(
      "UPDATE events SET event_code = CONCAT('EVT-', id) WHERE event_code IS NULL OR TRIM(event_code) = ''",
    );
    await pool.query(
      "ALTER TABLE events MODIFY event_code VARCHAR(50) NOT NULL",
    );
  }
  const [eventCodeIndexes] = await pool.execute(
    `SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'events'
       AND COLUMN_NAME = 'event_code' AND NON_UNIQUE = 0`,
  );
  if (!eventCodeIndexes.length) {
    await pool.query(
      "ALTER TABLE events ADD UNIQUE INDEX uq_events_event_code (event_code)",
    );
  }
  await ensureColumn("events", "currency", "CHAR(3) NOT NULL DEFAULT 'INR'");
  await ensureColumn("bookings", "amount", "DECIMAL(10, 2) NOT NULL DEFAULT 0");
  await ensureColumn("bookings", "currency", "CHAR(3) NOT NULL DEFAULT 'INR'");
  await ensureColumn(
    "bookings",
    "razorpay_order_id",
    "VARCHAR(80) NULL UNIQUE",
  );
  await ensureColumn(
    "bookings",
    "razorpay_payment_id",
    "VARCHAR(80) NULL UNIQUE",
  );
  await ensureColumn("bookings", "expires_at", "DATETIME NULL");
  await ensureColumn(
    "bookings",
    "razorpay_refund_id",
    "VARCHAR(80) NULL UNIQUE",
  );
  const [bookingStatusColumns] = await pool.execute(
    `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'status'`,
  );
  if (!bookingStatusColumns[0].COLUMN_TYPE.includes("'refunding'")) {
    await pool.query(
      "ALTER TABLE bookings MODIFY status ENUM('pending', 'confirmed', 'cancelled', 'refunding') NOT NULL DEFAULT 'confirmed'",
    );
  }

  console.log("MySQL connected");
};

const getPool = () => {
  if (!pool) {
    throw new Error("MySQL pool is not initialized");
  }
  return pool;
};

module.exports = { connectDB, getPool };
