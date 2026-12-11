export const EVENT_CATEGORIES = [
  "Technology",
  "Music",
  "Business",
  "Education",
  "Sports",
  "Entertainment",
  "Art & Culture",
  "Food & Drink",
  "Health & Fitness",
  "Travel & Adventure",
  "Fashion & Beauty",
  "Gaming & Esports",
  "Photography",
  "Literature",
  "Science",
  "Film & Theatre",
  "Charity & Social Causes",
  "Religion & Spirituality",
  "Environment",
  "Career & Jobs",
  "Automobile",
  "Kids & Family",
  "Wedding & Lifestyle",
  "Politics & Public Affairs",
  "Community & Meetup",
];

const LEGACY_CATEGORY_MAP = {
  Arts: "Art & Culture",
  Food: "Food & Drink",
  Outdoors: "Travel & Adventure",
  Wellness: "Health & Fitness",
};

export const normalizeEventCategory = (category) =>
  LEGACY_CATEGORY_MAP[category] || category;

export const getEventBannerVariant = (event) => {
  const key = String(event?._id || event?.title || "event");
  const hash = [...key].reduce(
    (value, character) => (value * 31 + character.charCodeAt(0)) >>> 0,
    0,
  );
  return hash % 5;
};

const CATEGORY_BANNER_CATEGORIES = new Set([
  "Technology",
  "Music",
  "Business",
  "Art & Culture",
  "Food & Drink",
]);

export const getEventBannerStyle = (event) => {
  const category = normalizeEventCategory(event?.category || "");
  return CATEGORY_BANNER_CATEGORIES.has(category)
    ? "category"
    : `abstract-${getEventBannerVariant(event)}`;
};

export const CATEGORIES = ["All", ...EVENT_CATEGORIES];
export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
