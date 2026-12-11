const RAZORPAY_CHECKOUT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let checkoutScriptPromise;

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (checkoutScriptPromise) return checkoutScriptPromise;

  checkoutScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_CHECKOUT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) resolve();
      else {
        checkoutScriptPromise = undefined;
        reject(new Error("Razorpay Checkout could not be initialized."));
      }
    };
    script.onerror = () => {
      checkoutScriptPromise = undefined;
      reject(
        new Error(
          "Unable to load Razorpay Checkout. Check your internet connection and try again.",
        ),
      );
    };
    document.body.appendChild(script);
  });

  return checkoutScriptPromise;
}

export const paymentService = {
  async startCheckout({ order, user, onSuccess, onDismiss, onFailure }) {
    await loadRazorpay();
    const checkout = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "Evencia",
      description: order.eventTitle,
      order_id: order.orderId,
      prefill: { name: user?.name || "", email: user?.email || "" },
      theme: { color: "#315b4c" },
      handler: onSuccess,
      modal: { ondismiss: onDismiss },
    });
    checkout.on("payment.failed", (response) => {
      onFailure(
        response.error?.description || "Payment failed. Please try again.",
      );
    });
    checkout.open();
  },
};
