import EventCard from "./EventCard";

export default function EventList({ events }) {
  if (!events.length)
    return (
      <div className="empty-state">
        <h2>No events found</h2>
        <p>Try a different search or category.</p>
      </div>
    );
  return (
    <div className="event-grid">
      {events.map((event) => (
        <EventCard key={event._id} event={event} />
      ))}
    </div>
  );
}
