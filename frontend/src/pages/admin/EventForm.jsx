import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { eventService } from "../../services/event.service";
import { useAuth } from "../../hooks/useAuth";
import {
  EVENT_CATEGORIES,
  normalizeEventCategory,
} from "../../utils/constants";

const emptyForm = {
  eventCode: "",
  title: "",
  description: "",
  location: "",
  date: "",
  capacity: 1,
  price: 0,
  currency: "INR",
  category: "Music",
};

export default function EventForm({ editing = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(editing);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!editing) return;
    eventService
      .get(id)
      .then((event) =>
        setForm({
          eventCode: event.eventCode || "",
          title: event.title || "",
          description: event.description || "",
          location: event.location || "",
          date: event.date
            ? new Date(event.date).toISOString().slice(0, 16)
            : "",
          capacity: event.capacity || 1,
          price: event.price || 0,
          currency: event.currency || "INR",
          category: normalizeEventCategory(event.category || "Music"),
        }),
      )
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [editing, id]);
  const change = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const payload = {
      ...form,
      capacity: Number(form.capacity),
      price: Number(form.price),
      date: new Date(form.date).toISOString(),
    };
    try {
      if (editing) await eventService.update(id, payload, token);
      else await eventService.create(payload, token);
      navigate("/admin/events");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <p className="muted">Loading event…</p>;
  return (
    <form className="panel" style={{ maxWidth: 700 }} onSubmit={submit}>
      <h2 style={{ fontSize: "1.65rem" }}>
        {editing ? "Edit event" : "Create an event"}
      </h2>
      {error && <div className="form-error">{error}</div>}
      <div className="form-field">
        <label htmlFor="eventCode">Event code</label>
        <input
          id="eventCode"
          name="eventCode"
          required
          maxLength="50"
          pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
          value={form.eventCode}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="title">Event name</label>
        <input
          id="title"
          name="title"
          required
          value={form.title}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          rows="4"
          value={form.description}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="location">Location</label>
        <input
          id="location"
          name="location"
          required
          value={form.location}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="date">Date and time</label>
        <input
          id="date"
          name="date"
          type="datetime-local"
          required
          value={form.date}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="capacity">Capacity</label>
        <input
          id="capacity"
          name="capacity"
          type="number"
          min="1"
          required
          value={form.capacity}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="price">Price ({form.currency})</label>
        <input
          id="price"
          name="price"
          type="number"
          min="0"
          step="0.01"
          value={form.price}
          onChange={change}
        />
      </div>
      <div className="form-field">
        <label htmlFor="currency">Currency</label>
        <select
          id="currency"
          name="currency"
          value={form.currency}
          onChange={change}
        >
          <option value="INR">Indian Rupee (INR)</option>
          <option value="USD">US Dollar (USD)</option>
        </select>
        <small className="muted">
          Existing event prices have been set to INR. USD payments require
          international payments to be enabled in Razorpay.
        </small>
      </div>
      <div className="form-field">
        <label htmlFor="category">Category</label>
        <select
          id="category"
          name="category"
          value={form.category}
          onChange={change}
        >
          {EVENT_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button className="button" disabled={submitting}>
          {submitting ? "Saving…" : editing ? "Save changes" : "Create event"}
        </button>
        <Link className="button button-light" to="/admin/events">
          Cancel
        </Link>
      </div>
    </form>
  );
}
