import { formatDate } from "../../utils/formatDate";

export default function TicketCard({ booking }) {
  const event = booking.event || {};
  return (
    <div className="ticket">
      <div className="eyebrow">Evencia admission</div>
      <h2>{event.title || "Your event"}</h2>
      <p className="muted">
        {formatDate(event.date)} · {event.location}
      </p>
      <p>
        <strong>
          {booking.quantity} {booking.quantity === 1 ? "ticket" : "tickets"}
        </strong>
      </p>
      <small className="muted">Booking reference: {booking._id}</small>
    </div>
  );
}
