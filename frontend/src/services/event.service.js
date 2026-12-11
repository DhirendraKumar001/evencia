import { apiRequest } from "./api";

export const eventService = {
  list: () => apiRequest("/events"),
  listAdmin: (token) => apiRequest("/events/admin", { token }),
  search: (filters) => {
    const params = new URLSearchParams(
      Object.entries(filters).filter(
        ([, value]) => value !== "" && value !== undefined,
      ),
    );
    return apiRequest(`/events/search?${params}`);
  },
  get: (id) => apiRequest(`/events/${id}`),
  create: (event, token) =>
    apiRequest("/events", { method: "POST", body: event, token }),
  update: (id, event, token) =>
    apiRequest(`/events/${id}`, { method: "PUT", body: event, token }),
  addSeats: (id, seats, token) =>
    apiRequest(`/events/${id}/add-seats`, {
      method: "POST",
      body: { seats },
      token,
    }),
  remove: (id, token) =>
    apiRequest(`/events/${id}`, { method: "DELETE", token }),
};
