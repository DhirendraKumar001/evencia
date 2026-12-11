export default function EventSearch({
  value,
  onChange,
  placeholder = "Search events or places",
}) {
  return (
    <label className="inline-search">
      <span aria-hidden="true">⌕</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
