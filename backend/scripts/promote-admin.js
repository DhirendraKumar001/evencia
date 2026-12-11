require("dotenv").config();

const { connectDB, getPool } = require("../src/config/db");
const User = require("../src/models/User");

const email = String(process.argv[2] || "")
  .trim()
  .toLowerCase();

const promoteAdmin = async () => {
  if (!email) {
    throw new Error("Usage: npm run make-admin -- <registered-email>");
  }

  await connectDB();
  try {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error(
        "No account found for that email. Register the account first.",
      );
    }

    await User.promoteToAdmin(user.id);
    console.log("Admin role granted.");
  } finally {
    await getPool().end();
  }
};

promoteAdmin().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
