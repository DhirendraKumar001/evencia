import { useCallback, useMemo, useState } from "react";
import { bookingService } from "../services/booking.service";
import { useAuth } from "../hooks/useAuth";
import { BookingContext } from "./booking-context";

export function BookingProvider({ children }) {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);

  const refreshBookings = useCallback(async () => {
    if (!token) {
      setBookings([]);
      return [];
    }
    const result = await bookingService.listMine(token);
    setBookings(result);
    return result;
  }, [token]);

  const createBooking = useCallback(
    async (eventId, quantity) => {
      const booking = await bookingService.create(eventId, quantity, token);
      setBookings((current) => [booking, ...current]);
      return booking;
    },
    [token],
  );

  const cancelBooking = useCallback(
    async (id) => {
      const updated = await bookingService.cancel(id, token);
      setBookings((current) =>
        current.map((booking) => (booking._id === id ? updated : booking)),
      );
      return updated;
    },
    [token],
  );

  const value = useMemo(
    () => ({ bookings, refreshBookings, createBooking, cancelBooking }),
    [bookings, refreshBookings, createBooking, cancelBooking],
  );
  return (
    <BookingContext.Provider value={value}>{children}</BookingContext.Provider>
  );
}
