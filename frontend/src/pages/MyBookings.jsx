import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BookingCard from "../components/booking/BookingCard";
import Loader from "../components/common/Loader";
import { useBookings } from "../hooks/useAuth";

export default function MyBookings() {
  const { bookings, refreshBookings, cancelBooking } = useBookings();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(null);
  useEffect(() => {
    let active = true;
    const updateNow = () => {
      if (active) setNow(Date.now());
    };
    const timer = setInterval(updateNow, 60_000);
    refreshBookings()
      .then(updateNow)
      .catch((err) => setError(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refreshBookings]);
  const cancel = async (id) => {
    try {
      await cancelBooking(id);
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <main className="main-content page-section">
      <div className="container">
        <div className="eyebrow">Your plans</div>
        <h1 style={{ fontSize: "3.2rem" }}>My bookings</h1>
        <p className="muted">
          All your upcoming moments, together in one place.
        </p>
        {error && <div className="form-error">{error}</div>}
        {loading ? (
          <Loader label="Loading bookings…" />
        ) : bookings.length ? (
          <div className="booking-list">
            {bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onCancel={cancel}
                now={now}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No bookings yet</h2>
            <p>Your next great memory is only a few clicks away.</p>
            <Link className="button" to="/events">
              Explore events
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
