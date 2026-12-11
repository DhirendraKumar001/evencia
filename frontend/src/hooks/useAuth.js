import { useContext } from "react";
import { AuthContext } from "../context/auth-context";
import { BookingContext } from "../context/booking-context";

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export function useBookings() {
  const context = useContext(BookingContext);
  if (!context)
    throw new Error("useBookings must be used within BookingProvider");
  return context;
}
