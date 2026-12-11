import { CATEGORIES } from "../../utils/constants";

export default function EventFilter({ category, onChange }) {
  return (
    <div className="category-row" aria-label="Filter by category">
      {CATEGORIES.map((item) => (
        <button
          key={item}
          className={`category-chip${category === item ? " selected" : ""}`}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
