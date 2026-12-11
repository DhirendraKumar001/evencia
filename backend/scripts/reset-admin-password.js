require("dotenv").config({ quiet: true });

const { connectDB, getPool } = require("../src/config/db");
const User = require("../src/models/User");

const resetAdminPassword = async () => {
  const email = String(process.env.ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || password.length < 8) {
    throw new Error(
      "Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters in backend/.env",
    );
  }

  await connectDB();
  try {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error("No account found for ADMIN_EMAIL.");
    }

    await User.setPassword(user.id, password);
    await User.promoteToAdmin(user.id);
    console.log("Admin password updated.");
  } finally {
    await getPool().end();
  }
};

resetAdminPassword().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
