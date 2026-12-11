export function formatDate(
  date,
  options = { month: "short", day: "numeric", year: "numeric" },
) {
  if (!date) return "Date to be announced";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? "Date to be announced"
    : parsed.toLocaleDateString(undefined, options);
}

export function formatPrice(price, currency = "INR") {
  const amount = Number(price || 0);
  return amount === 0
    ? "Free"
    : new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
}
