const pad = (n) => String(n).padStart(2, "0");

// The server stores work experience dates as whole days at midnight UTC: "2024-06-01T00:00:00.000Z".
// A date box needs just "2024-06-01".
export function dateInputValue(iso) {
  return iso ? String(iso).slice(0, 10) : "";
}

// Shown in UTC, so the day never shifts for people in other time zones
export function formatDayUtc(iso) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// A moment in time, shown in the visitor's own time zone: "3 Jun 2026, 14:05"
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Today in the visitor's own time zone, as "2026-05-17"
export function todayLocal() {
  const now = new Date();
  return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
}