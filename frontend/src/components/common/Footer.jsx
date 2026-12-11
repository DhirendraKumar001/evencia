import { Link } from "react-router-dom";

const COPYRIGHT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link className="brand" to="/">
              <span className="brand-mark">e</span> evencia
            </Link>
            <p style={{ maxWidth: 340, marginTop: 16 }}>
              Make room for the moments that bring us together. Find your next
              great experience.
            </p>
          </div>
          <div>
            <h3>Discover</h3>
            <div className="footer-links">
              <Link to="/events">All events</Link>
              <Link to="/events?category=Music">Music</Link>
              <Link to="/events?category=Art%20%26%20Culture">
                Arts &amp; culture
              </Link>
            </div>
          </div>
          <div>
            <h3>Your account</h3>
            <div className="footer-links">
              <Link to="/profile">Profile</Link>
              <Link to="/bookings">My bookings</Link>
              <Link to="/login">Log in</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          © {COPYRIGHT_YEAR} Evencia. Made for good times.
        </div>
      </div>
    </footer>
  );
}
