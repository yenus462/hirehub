const DAY_MS = 24 * 60 * 60 * 1000;

// Midnight (UTC) at the start of the day this moment falls in
function startOfUtcDay(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

// "2026-05-17" for a moment in time (UTC)
function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

// A window of N days that ends today (UTC).
// from = midnight at the start of the first day. previousFrom = the start of the equally long window before it.
function rangeFor(days, now = new Date()) {
  const from = new Date(startOfUtcDay(now).getTime() - (days - 1) * DAY_MS);
  const previousFrom = new Date(from.getTime() - days * DAY_MS);
  return { from, previousFrom };
}

// One row per day, oldest first, with zeros for quiet days: [{ date: "2026-05-17", applications: 3 }, ...]
function buildDailySeries(dates, from, days) {
  const series = [];
  const byDay = new Map();

  for (let i = 0; i < days; i++) {
    const row = { date: dayKey(new Date(from.getTime() + i * DAY_MS)), applications: 0 };
    series.push(row);
    byDay.set(row.date, row);
  }

  for (const date of dates) {
    const row = byDay.get(dayKey(date));
    if (row) row.applications += 1;
  }

  return series;
}

// The same, for any kind of event: [{ date: "2026-05-17", count: 3 }, ...]
function buildCountSeries(dates, from, days) {
  return buildDailySeries(dates, from, days).map((row) => ({ date: row.date, count: row.applications }));
}

// part / whole rounded to 3 decimals, and 0 when the whole is 0
function ratio(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 1000) / 1000 : 0;
}

module.exports = { DAY_MS, startOfUtcDay, dayKey, rangeFor, buildDailySeries, buildCountSeries, ratio };