import { Link } from "react-router-dom";
import { cx } from "../utils/cx";

const TREND_CLASS = { up: "text-emerald-700", down: "text-red-700", same: "text-slate-500" };

// One number with a label. note is a small line under it. trend is { text, tone } from utils/stats.
// With "to", the whole tile is a link.
function StatTile({ label, value, note, trend, to }) {
  const content = (
    <>
      <p className="text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-slate-900">{value}</p>
      {trend && <p className={cx("mt-1 text-xs font-semibold", TREND_CLASS[trend.tone])}>{trend.text}</p>}
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </>
  );

  const base = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

  if (to) {
    return (
      <Link to={to} className={cx(base, "block transition hover:border-brand-200 hover:shadow-md")}>
        {content}
      </Link>
    );
  }
  return <div className={base}>{content}</div>;
}

export default StatTile;