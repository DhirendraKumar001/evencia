import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="main-content page-section">
      <div className="container empty-state">
        <div className="eyebrow">404 · Lost in the crowd</div>
        <h1 style={{ fontSize: "3rem" }}>This page wandered off.</h1>
        <p>We couldn’t find the page you were looking for.</p>
        <Link className="button" to="/">
          Back to home
        </Link>
      </div>
    </main>
  );
}
