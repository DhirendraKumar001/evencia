import { useAuth } from "../hooks/useAuth";

export default function Profile() {
  const { user } = useAuth();
  return (
    <main className="main-content page-section">
      <div className="container">
        <div className="eyebrow">Your Evencia account</div>
        <h1 style={{ fontSize: "3.2rem" }}>A little about you.</h1>
        <section className="panel" style={{ maxWidth: 620 }}>
          <div className="form-field">
            <label>Name</label>
            <div>{user?.name}</div>
          </div>
          <div className="form-field">
            <label>Email</label>
            <div>{user?.email}</div>
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label>Account type</label>
            <div style={{ textTransform: "capitalize" }}>{user?.role}</div>
          </div>
          <p
            className="muted"
            style={{ margin: "22px 0 0", fontSize: ".86rem" }}
          >
            Profile editing will be available when profile updates are supported
            by the API.
          </p>
        </section>
      </div>
    </main>
  );
}
