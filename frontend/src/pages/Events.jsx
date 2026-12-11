import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import EventFilter from "../components/events/EventFilter";
import EventList from "../components/events/EventList";
import EventSearch from "../components/events/EventSearch";
import Loader from "../components/common/Loader";
import { eventService } from "../services/event.service";
import { normalizeEventCategory } from "../utils/constants";

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const category = normalizeEventCategory(params.get("category")) || "All";
  useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => {
      setLoading(true);
      setError("");
      eventService
        .search({
          search: search.trim(),
          category: category === "All" ? "" : category,
          startDate,
          endDate,
          minPrice,
          maxPrice,
        })
        .then((result) => {
          if (active) setEvents(result);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [search, category, startDate, endDate, minPrice, maxPrice]);
  const changeCategory = (value) => {
    const next = new URLSearchParams(params);
    if (value === "All") next.delete("category");
    else next.set("category", value);
    setParams(next);
  };
  return (
    <main className="main-content">
      <section className="page-section">
        <div className="container">
          <div className="eyebrow">Explore the good stuff</div>
          <h1 style={{ maxWidth: 650 }}>A world of plans, waiting for you.</h1>
          <div className="section-heading" style={{ marginTop: 30 }}>
            <p>
              Find something worth sharing, right around the corner or across
              town.
            </p>
            <EventSearch value={search} onChange={setSearch} />
          </div>
          <div
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            style={{ margin: "18px 0" }}
          >
            <label className="form-field">
              From
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </label>
            <label className="form-field">
              To
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </label>
            <label className="form-field">
              Minimum price
              <input
                type="number"
                min="0"
                step="0.01"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
              />
            </label>
            <label className="form-field">
              Maximum price
              <input
                type="number"
                min="0"
                step="0.01"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              />
            </label>
          </div>
          <EventFilter category={category} onChange={changeCategory} />
          {loading ? (
            <Loader label="Loading events…" />
          ) : error ? (
            <div className="notice">Couldn’t load events: {error}</div>
          ) : (
            <EventList events={events} />
          )}
        </div>
      </section>
    </main>
  );
}
