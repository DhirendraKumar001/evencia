import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { eventService } from "../services/event.service";
import { formatDate, formatPrice } from "../utils/formatDate";
import {
  getEventBannerStyle,
  getEventBannerVariant,
  normalizeEventCategory,
} from "../utils/constants";
import Loader from "../components/common/Loader";

export default function EventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [now, setNow] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    eventService
      .get(id)
      .then((result) => {
        if (active) {
          setEvent(result);
          setNow(Date.now());
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (error)
    return (
      <main className="main-content page-section">
        <div className="container">
          <div className="notice">{error}</div>
          <Link to="/events">← Back to events</Link>
        </div>
      </main>
    );
  if (!event)
    return (
      <main className="main-content">
        <Loader label="Loading event…" />
      </main>
    );
  const category = normalizeEventCategory(event.category || "Featured event");
  const bannerVariant = getEventBannerVariant(event);
  const bannerStyle = getEventBannerStyle(event);
  const canBook =
    now !== null &&
    event.availableSeats > 0 &&
    new Date(event.date).getTime() > now;
  return (
    <main className="main-content page-section">
      <div className="container">
        <Link to="/events" className="muted">
          ← All events
        </Link>
        <div className="detail-layout" style={{ marginTop: 22 }}>
          <div>
            <div
              className="detail-art"
              data-category={category}
              data-variant={bannerVariant}
              data-banner-style={bannerStyle}
              role="img"
              aria-label={`${category} event banner`}
            />
            <div className="eyebrow">{category}</div>
            <h1>{event.title}</h1>
            <p className="muted">
              ⌖ &nbsp;{event.location} &nbsp; · &nbsp; {formatDate(event.date)}
            </p>
            <h2 style={{ fontSize: "1.5rem", marginTop: 35 }}>
              About this event
            </h2>
            <p>
              {event.description ||
                "Come along and enjoy a memorable experience with your community."}
            </p>
            {event.organizer && (
              <p className="muted">Organized by {event.organizer.name}</p>
            )}
          </div>
          <aside className="detail-aside">
            <div className="eyebrow">Save your spot</div>
            <h3>
              {formatPrice(event.price, event.currency)}{" "}
              <span
                className="muted"
                style={{
                  fontSize: ".85rem",
                  fontFamily: "inherit",
                  letterSpacing: 0,
                }}
              >
                {" "}
                / ticket
              </span>
            </h3>
            <div className="detail-facts">
              <span>
                ◷ &nbsp;
                {formatDate(event.date, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <span>⌖ &nbsp;{event.location}</span>
              <span>♧ &nbsp;{event.availableSeats} spots available</span>
            </div>
            {canBook ? (
              <Link className="button" to={`/checkout/${event._id}`}>
                Get tickets&nbsp; ↗
              </Link>
            ) : (
              <button className="button" disabled>
                {event.availableSeats ? "Event has started" : "Sold out"}
              </button>
            )}
            <small
              className="muted"
              style={{ display: "block", marginTop: 13, textAlign: "center" }}
            >
              Secure your spot in just a few clicks.
            </small>
          </aside>
        </div>
      </div>
    </main>
  );
}
