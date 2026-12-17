import { Link } from "react-router-dom";

// A list where every row has a bar. items is [{ key, label, value, note?, to? }].
// The numbers are always written as text, so the bars are never the only information.
function BarList({ items, colorClass = "bg-brand-600", empty = "Nothing to show yet." }) {
  const max = Math.max(1, ...items.map((item) => item.value));

  if (items.length === 0 || items.every((item) => item.value === 0)) {
    return <p className="text-sm text-slate-600">{empty}</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            {item.to ? (
              <Link to={item.to} className="truncate font-medium text-slate-700 hover:text-brand-700 hover:underline">
                {item.label}
              </Link>
            ) : (
              <span className="truncate font-medium text-slate-700">{item.label}</span>
            )}
            <span className="shrink-0 font-semibold text-slate-900">
              {item.value}
              {item.note && <span className="ml-1 text-xs font-normal text-slate-500">{item.note}</span>}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className={"h-full rounded-full " + colorClass} style={{ width: (item.value / max) * 100 + "%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default BarList;