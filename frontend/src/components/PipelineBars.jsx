import { APPLICATION_STATUS_LABEL } from "../utils/applicationStatus";

const ORDER = ["APPLIED", "SHORTLISTED", "INTERVIEW", "SELECTED", "HIRED", "REJECTED", "WITHDRAWN"];

const BAR_CLASS = {
  APPLIED: "bg-brand-400",
  SHORTLISTED: "bg-brand-600",
  INTERVIEW: "bg-amber-500",
  SELECTED: "bg-emerald-500",
  HIRED: "bg-emerald-700",
  REJECTED: "bg-red-500",
  WITHDRAWN: "bg-slate-400",
};

// One bar per status, as a share of all applications. byStatus is { APPLIED: 3, ... }.
// The counts are written as text next to every bar, so the colours are never the only information.
function PipelineBars({ byStatus, total }) {
  return (
    <ul className="space-y-3">
      {ORDER.map((status) => {
        const count = byStatus[status] || 0;
        const width = total > 0 ? (count / total) * 100 : 0;

        return (
          <li key={status}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium text-slate-700">{APPLICATION_STATUS_LABEL[status]}</span>
              <span className="font-semibold text-slate-900">{count}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              <div className={"h-full rounded-full " + BAR_CLASS[status]} style={{ width: width + "%" }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default PipelineBars;