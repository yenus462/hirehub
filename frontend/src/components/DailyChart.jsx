import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// "2026-05-17" becomes "17 May"
function shortDate(iso) {
  return new Date(iso + "T00:00:00.000Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// A bar chart of applications per day. data is [{ date: "2026-05-17", applications: 3 }, ...].
// This file is loaded only when the dashboard opens, because the chart library is large.
function DailyChart({ data }) {
  const total = data.reduce((sum, row) => sum + row.applications, 0);
  const busiest = data.reduce((best, row) => (row.applications > best.applications ? row : best), data[0]);

  const summary =
    "Applications per day. " + total + " in total. " +
    (busiest.applications > 0 ? "The busiest day was " + shortDate(busiest.date) + " with " + busiest.applications + "." : "");

  return (
    <div className="h-64 w-full" role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 12, fill: "#475569" }} interval="preserveStartEnd" minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} width={40} />
          <Tooltip labelFormatter={shortDate} formatter={(value) => [value, "Applications"]} />
          <Bar dataKey="applications" fill="#2a56cc" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default DailyChart;