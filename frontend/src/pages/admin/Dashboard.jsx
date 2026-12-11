import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventService } from "../../services/event.service";
import { useAuth } from "../../hooks/useAuth";
import { formatDate } from "../../utils/formatDate";

export default function Dashboard() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    eventService
      .listAdmin(token)
      .then(setEvents)
      .catch((err) => setError(err.message));
  }, [token]);
  return (
    <section>
      {error && <div className="form-error">{error}</div>}
      <div className="dashboard-grid">
        <div className="stat-card">
          <span className="muted">Total events</span>
          <strong>{events.length}</strong>
        </div>
        <div className="stat-card">
          <span className="muted">Upcoming events</span>
          <strong>
            {
              events.filter((event) => new Date(event.date) >= new Date())
                .length
            }
          </strong>
        </div>
        <div className="stat-card">
          <span className="muted">Quick action</span>
          <p style={{ margin: "12px 0 0" }}>
            <Link to="/admin/events/new">Create an event ↗</Link>
          </p>
        </div>
      </div>
      <div className="section-heading">
        <div>
          <h2 style={{ fontSize: "1.6rem" }}>Recent events</h2>
          <p>Events currently listed in your workspace.</p>
        </div>
        <Link className="button button-small" to="/admin/events">
          Manage events
        </Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Location</th>
              <th>Available seats</th>
            </tr>
          </thead>
          <tbody>
            {events.slice(0, 6).map((event) => (
              <tr key={event._id}>
                <td>{event.title}</td>
                <td>{formatDate(event.date)}</td>
                <td>{event.location}</td>
                <td>
                  {event.availableSeats} / {event.capacity}
                </td>
              </tr>
            ))}
            {!events.length && (
              <tr>
                <td colSpan="4">No events have been added yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
