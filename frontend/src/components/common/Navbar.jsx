import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const close = () => setOpen(false);
  const signOut = () => {
    logout();
    close();
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link className="brand" to="/" onClick={close}>
          <span className="brand-mark">e</span> evencia
        </Link>
        <nav className={`nav-links${open ? " open" : ""}`}>
          <NavLink to="/events" onClick={close}>
            Explore events
          </NavLink>
          {user && (
            <NavLink to="/bookings" onClick={close}>
              My bookings
            </NavLink>
          )}
          {(user?.role === "admin" || user?.role === "organizer") && (
            <NavLink to="/admin" onClick={close}>
              Dashboard
            </NavLink>
          )}
        </nav>
        <div className="nav-actions">
          {user ? (
            <>
              <Link to="/profile" className="muted">
                {user.name?.split(" ")[0] || "Account"}
              </Link>
              <button
                className="button button-small button-light"
                onClick={signOut}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link className="button button-small" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>
        <button
          className="mobile-menu"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
      </div>
    </header>
  );
}
