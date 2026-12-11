import { formatDate, formatPrice } from "../../utils/formatDate";

export default function BookingCard({ booking, onCancel, now }) {
  const event = booking.event || {};
  const canCancel =
    now !== null &&
    ["confirmed", "pending"].includes(booking.status) &&
    new Date(event.date).getTime() > now;
  return (
    <article className="booking-card">
      <div>
        <span className="badge">{booking.status}</span>
        <h3 style={{ marginTop: 9 }}>{event.title || "Event booking"}</h3>
        <p className="muted" style={{ marginBottom: 0 }}>
          {formatDate(event.date)} · {event.location || "Location unavailable"}
        </p>
      </div>
      <div>
        <strong>
          {booking.quantity} {booking.quantity === 1 ? "ticket" : "tickets"}
        </strong>
        <p className="muted" style={{ margin: "5px 0 0" }}>
          {formatPrice(
            booking.amount ?? (event.price || 0) * booking.quantity,
            booking.currency || event.currency,
          )}
        </p>
      </div>
      {canCancel && (
        <button
          className="button button-small button-light"
          onClick={() => onCancel(booking._id)}
        >
          Cancel booking
        </button>
      )}
    </article>
  );
}
