import { NavLink, Outlet } from "react-router-dom";

export default function AdminLayout() {
  return (
    <main className="main-content page-section">
      <div className="container">
        <div className="eyebrow">Workspace</div>
        <h1 style={{ fontSize: "3.2rem" }}>Event management</h1>
        <nav className="admin-nav">
          <NavLink end to="/admin">
            Overview
          </NavLink>
          <NavLink to="/admin/events">Events</NavLink>
          <NavLink to="/admin/bookings">Bookings</NavLink>
        </nav>
        <Outlet />
      </div>
    </main>
  );
}
