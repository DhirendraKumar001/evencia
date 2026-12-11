import { apiRequest } from "./api";

export const bookingService = {
  listMine: (token) => apiRequest("/bookings/me", { token }),
  create: (eventId, quantity, token) =>
    apiRequest(`/events/${eventId}/book`, {
      method: "POST",
      body: { tickets: quantity },
      token,
    }),
  createPaymentOrder: (eventId, quantity, token) =>
    apiRequest(`/events/${eventId}/book`, {
      method: "POST",
      body: { tickets: quantity },
      token,
    }),
  verifyPayment: (bookingId, payment, token) =>
    apiRequest("/bookings/verify-payment", {
      method: "POST",
      body: { bookingId, ...payment },
      token,
    }),
  cancel: (id, token) =>
    apiRequest(`/bookings/${id}/cancel`, { method: "POST", token }),
};
