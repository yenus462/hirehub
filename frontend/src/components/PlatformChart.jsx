import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// "2026-05-17" becomes "17 May"
function shortDate(iso) {
  return new Date(iso + "T00:00:00.000Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// New users and applications per day. data is [{ date, users, applications }, ...].
// This file is loaded only when the admin overview opens, because the chart library is large.
// The axis colours use "currentColor", so they follow the light and dark theme.
function PlatformChart({ data }) {
  const users = data.reduce((sum, row) => sum + row.users, 0);
  const applications = data.reduce((sum, row) => sum + row.applications, 0);

  return (
    <div className="h-72 w-full text-slate-500" role="img" aria-label={"New users and applications per day. " + users + " new users and " + applications + " applications in this period."}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" strokeOpacity={0.2} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 12, fill: "currentColor" }} stroke="currentColor" strokeOpacity={0.3} interval="preserveStartEnd" minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "currentColor" }} stroke="currentColor" strokeOpacity={0.3} width={40} />
          <Tooltip labelFormatter={shortDate} contentStyle={{ borderRadius: 12 }} />
          <Legend />
          <Bar dataKey="applications" name="Applications" fill="#2a56cc" radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="users" name="New users" fill="#10b981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default PlatformChart;