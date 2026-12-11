import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import EventList from "../components/events/EventList";
import Loader from "../components/common/Loader";
import { eventService } from "../services/event.service";
import { useAuth } from "../hooks/useAuth";

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const { user } = useAuth();
  useEffect(() => {
    eventService
      .list()
      .then(setEvents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  const featured = events
    .slice(0, 3)
    .filter((event) =>
      `${event.title} ${event.location}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    );

  return (
    <>
      <div className="container">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">Good things happen together</div>
            <h1>Find your next moment.</h1>
            <p>
              From live music to little-known local gems, discover experiences
              worth leaving home for.
            </p>
            <div className="hero-cta">
              <Link className="button" to="/events">
                Explore events <span>↗</span>
              </Link>
              <span>Curated for your kind of curious.</span>
            </div>
            <div className="hero-note">
              <div className="avatar-stack">
                <span />
                <span />
                <span />
              </div>{" "}
              Join a community making memories
            </div>
          </div>
        </section>
        <div className="search-panel">
          <div className="search-field">
            <label htmlFor="event-search">What are you into?</label>
            <input
              id="event-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Concerts, food, art..."
            />
          </div>
          <div className="search-field">
            <label>When</label>
            <span className="muted">Any date</span>
          </div>
          <div className="search-field">
            <label>Where</label>
            <span className="muted">Anywhere</span>
          </div>
          <Link
            className="button"
            to={`/events${search ? `?search=${encodeURIComponent(search)}` : ""}`}
          >
            Search events&nbsp; ↗
          </Link>
        </div>
      </div>
      <section className="page-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Made for your calendar</div>
              <h2>Events to look forward to</h2>
              <p>A few good reasons to get out and explore.</p>
            </div>
            <Link className="button button-light button-small" to="/events">
              See all events&nbsp; ↗
            </Link>
          </div>
          {loading ? (
            <Loader label="Finding events…" />
          ) : error ? (
            <div className="notice">
              Couldn’t load events: {error}. Make sure the API is running.
            </div>
          ) : (
            <EventList events={featured} />
          )}
          {!user && (
            <p className="muted" style={{ marginTop: 24 }}>
              New here?{" "}
              <Link
                to="/register"
                style={{ color: "var(--green)", fontWeight: 700 }}
              >
                Create an account
              </Link>{" "}
              to save your tickets.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
