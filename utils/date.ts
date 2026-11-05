/** Storefront dates are shown in Nepal time so the server and browser always render the same text. */
const TIME_ZONE = "Asia/Kathmandu";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

/**
 * "2026-10-21T07:32:28.098Z" → "21 Oct 2026" (or "21 Oct 2026, 1:17 pm" with `withTime`).
 * Returns an empty string for missing or unparsable input, so callers can render it directly.
 */
export function formatDate(value: string | number | Date | null | undefined, { withTime = false } = {}): string {
  if (value === null || value === undefined || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const day = dateFormat.format(date);
  return withTime ? `${day}, ${timeFormat.format(date).toLowerCase()}` : day;
}
