const bcrypt = require("bcryptjs");
const { getPool } = require("../config/db");

const toUser = (row) =>
  row && {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    ...(row.password ? { password: row.password } : {}),
  };

const findById = async (id) => {
  const [rows] = await getPool().execute(
    "SELECT id, name, email, role FROM users WHERE id = ?",
    [id],
  );
  return toUser(rows[0]);
};

const findByEmail = async (email) => {
  const [rows] = await getPool().execute(
    "SELECT id, name, email, password, role FROM users WHERE email = ?",
    [
      String(email || "")
        .trim()
        .toLowerCase(),
    ],
  );
  return toUser(rows[0]);
};

const create = async ({ name, email, password }) => {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const [result] = await getPool().execute(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [
      String(name || "").trim(),
      normalizedEmail,
      await bcrypt.hash(password, 12),
    ],
  );
  return findById(result.insertId);
};

const comparePassword = (candidatePassword, hashedPassword) =>
  bcrypt.compare(candidatePassword, hashedPassword);

const promoteToAdmin = async (id) => {
  await getPool().execute("UPDATE users SET role = 'admin' WHERE id = ?", [id]);
  return findById(id);
};

const setPassword = async (id, password) => {
  const passwordHash = await bcrypt.hash(password, 12);
  await getPool().execute("UPDATE users SET password = ? WHERE id = ?", [
    passwordHash,
    id,
  ]);
};

module.exports = {
  findById,
  findByEmail,
  create,
  comparePassword,
  promoteToAdmin,
  setPassword,
};
