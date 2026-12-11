import { Link, useLocation } from "react-router-dom";
import TicketCard from "../components/booking/TicketCard";

export default function PaymentSuccess() {
  const { state } = useLocation();
  const booking = state?.booking;
  return (
    <main className="main-content page-section">
      <div className="form-card" style={{ textAlign: "center" }}>
        {booking ? (
          <>
            <div className="success-mark">✓</div>
            <div className="eyebrow">You’re on the list</div>
            <h1 style={{ fontSize: "2.6rem" }}>Your spot is saved.</h1>
            <p className="muted">
              Your reservation is confirmed. We can’t wait to see you there.
            </p>
          </>
        ) : (
          <>
            <div className="eyebrow">Booking status</div>
            <h1 style={{ fontSize: "2.6rem" }}>No confirmed booking found.</h1>
            <p className="muted">
              Complete checkout to receive a confirmed ticket.
            </p>
          </>
        )}
        {booking && (
          <div style={{ textAlign: "left", margin: "24px 0" }}>
            <TicketCard booking={{ ...booking, event: state.event }} />
          </div>
        )}
        <Link className="button" to="/bookings">
          View my bookings
        </Link>
      </div>
    </main>
  );
}
