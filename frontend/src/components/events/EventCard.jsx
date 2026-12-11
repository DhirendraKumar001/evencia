import { Link } from "react-router-dom";
import { formatDate, formatPrice } from "../../utils/formatDate";
import {
  getEventBannerStyle,
  getEventBannerVariant,
  normalizeEventCategory,
} from "../../utils/constants";

export default function EventCard({ event }) {
  const category = normalizeEventCategory(event.category || "Gathering");
  const bannerVariant = getEventBannerVariant(event);
  const bannerStyle = getEventBannerStyle(event);
  return (
    <article className="event-card">
      <Link to={`/events/${event._id}`}>
        <div
          className="event-art"
          data-category={category}
          data-variant={bannerVariant}
          data-banner-style={bannerStyle}
        >
          <span className="event-art-label">{category}</span>
        </div>
        <div className="event-card-body">
          <div className="event-meta">
            <span>{formatDate(event.date)}</span>
            <span>{category}</span>
          </div>
          <h3>{event.title}</h3>
          <p className="event-location">⌖ &nbsp;{event.location}</p>
          <div className="event-card-foot">
            <strong>{formatPrice(event.price, event.currency)}</strong>
            <span>
              {event.availableSeats > 0
                ? `${event.availableSeats} seats left`
                : "Sold out"}
            </span>
          </div>
        </div>
      </Link>
      <div className="event-card-actions">
        {event.availableSeats > 0 ? (
          <Link className="button button-small" to={`/checkout/${event._id}`}>
            Book tickets
          </Link>
        ) : (
          <button className="button button-small" disabled>
            Sold out
          </button>
        )}
      </div>
    </article>
  );
}
