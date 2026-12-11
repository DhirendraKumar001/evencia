const Razorpay = require("razorpay");

const getRazorpayClient = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    const error = new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the backend environment using Razorpay test-mode credentials, then restart the backend.",
    );
    error.status = 503;
    throw error;
  }
  return { client: new Razorpay({ key_id, key_secret }), keyId: key_id };
};

module.exports = { getRazorpayClient };
