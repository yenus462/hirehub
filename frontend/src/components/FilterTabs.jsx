import { cx } from "../utils/cx";

// A row of pill buttons. tabs is [{ value, label, count? }]. onChange(value) is called with the chosen value.
function FilterTabs({ label, tabs, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {tabs.map((tab) => {
        const active = value === tab.value;
        return (
          <button
            key={tab.value || "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.value)}
            className={cx(
              "rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
              active ? "bg-brand-600 text-white shadow-sm" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            )}
          >
            {tab.label}
            {typeof tab.count === "number" && <span className={cx("ml-1.5 text-xs", active ? "text-brand-100" : "text-slate-500")}>{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default FilterTabs;