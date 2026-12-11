export default function Loader({ label = "Loading…" }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <div>
        <div className="spinner" />
        <p>{label}</p>
      </div>
    </div>
  );
}
