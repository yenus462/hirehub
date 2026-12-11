// "ETB 25,000 - 40,000 / month", or null when the job shows no salary
export function formatSalary(min, max, currency = "ETB") {
  const number = (value) => Number(value).toLocaleString("en-US");

  if (min != null && max != null) return currency + " " + number(min) + " - " + number(max) + " / month";
  if (min != null) return "From " + currency + " " + number(min) + " / month";
  if (max != null) return "Up to " + currency + " " + number(max) + " / month";
  return null;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// "3 days ago"
export function timeAgo(iso) {
  if (!iso) return "recently";

  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + (minutes === 1 ? " minute ago" : " minutes ago");

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");

  const days = Math.floor(hours / 24);
  if (days < 30) return days + (days === 1 ? " day ago" : " days ago");

  const months = Math.floor(days / 30);
  return months + (months === 1 ? " month ago" : " months ago");
}

// "Closes in 5 days", or "No deadline"
export function deadlineText(iso) {
  if (!iso) return "No deadline";

  const msLeft = new Date(iso).getTime() - Date.now();
  if (msLeft <= 0) return "Closed";

  const days = Math.ceil(msLeft / 86400000);
  if (days > 30) return "Closes " + formatDate(iso);
  return "Closes in " + days + (days === 1 ? " day" : " days");
}

// "Nile Tech Solutions" becomes "NT"
export function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}