// These two numbers are the same ones the server uses to decide what "needs attention"
export const WAITING_DAYS = 3;
export const CLOSING_SOON_DAYS = 7;

// 0.444 becomes "44.4%"
export function percentText(ratio) {
  return Math.round(ratio * 1000) / 10 + "%";
}

// Compares this period with the one before. Returns { text, tone } where tone is "up", "down" or "same".
export function changeText(current, previous) {
  if (current === previous) return { text: "Same as the period before", tone: "same" };
  if (previous === 0) return { text: "More than the period before (none then)", tone: "up" };

  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent > 0) return { text: "Up " + percent + "% from the period before", tone: "up" };
  return { text: "Down " + Math.abs(percent) + "% from the period before", tone: "down" };
}