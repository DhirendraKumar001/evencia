import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventService } from "../../services/event.service";
import { useAuth } from "../../hooks/useAuth";
import { formatDate } from "../../utils/formatDate";

export default function ManageEvents() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [seatCounts, setSeatCounts] = useState({});
  const load = useCallback(
    () =>
      eventService
        .listAdmin(token)
        .then(setEvents)
        .catch((err) => setError(err.message)),
    [token],
  );
  useEffect(() => {
    load();
  }, [load]);
  const addSeats = async (id, event) => {
    event.preventDefault();
    setError("");
    try {
      const updated = await eventService.addSeats(
        id,
        Number(seatCounts[id]),
        token,
      );
      setEvents((current) =>
        current.map((item) => (item._id === id ? updated : item)),
      );
      setSeatCounts((current) => ({ ...current, [id]: "" }));
    } catch (err) {
      setError(err.message);
    }
  };
  const remove = async (id) => {
    if (!window.confirm("Delete this event? This action cannot be undone."))
      return;
    try {
      await eventService.remove(id, token);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <section>
      {error && <div className="form-error">{error}</div>}
      <div className="section-heading">
        <div>
          <h2 style={{ fontSize: "1.6rem" }}>All events</h2>
          <p>Create, update, and remove listed events.</p>
        </div>
        <Link className="button button-small" to="/admin/events/new">
          + Create event
        </Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Event</th>
              <th>Date</th>
              <th>Location</th>
              <th>Seats available</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event._id}>
                <td>
                  {event.title}
                  <br />
                  <small className="muted">{event.eventCode}</small>
                </td>
                <td>{formatDate(event.date)}</td>
                <td>{event.location}</td>
                <td>
                  {event.availableSeats} / {event.capacity}
                </td>
                <td>
                  <Link to={`/admin/events/${event._id}/edit`}>Edit</Link>{" "}
                  &nbsp;·&nbsp;{" "}
                  <button
                    className="button-text"
                    onClick={() => remove(event._id)}
                  >
                    Delete
                  </button>
                  <form
                    onSubmit={(formEvent) => addSeats(event._id, formEvent)}
                    style={{ display: "flex", gap: 6, marginTop: 8 }}
                  >
                    <input
                      aria-label={`Seats to add for ${event.title}`}
                      type="number"
                      min="1"
                      required
                      value={seatCounts[event._id] || ""}
                      onChange={(inputEvent) =>
                        setSeatCounts((current) => ({
                          ...current,
                          [event._id]: inputEvent.target.value,
                        }))
                      }
                    />
                    <button className="button button-small">Add seats</button>
                  </form>
                </td>
              </tr>
            ))}
            {!events.length && (
              <tr>
                <td colSpan="5">No events to manage yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
