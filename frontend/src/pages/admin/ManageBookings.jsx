export default function ManageBookings() {
  return (
    <section className="empty-state">
      <h2>Booking management</h2>
      <p>
        The current API only exposes bookings to their owners. Admin-wide
        booking access needs a backend endpoint before this page can show all
        reservations.
      </p>
    </section>
  );
}
