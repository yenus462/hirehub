import { APPLICATION_STATUS_LABEL } from "../utils/applicationStatus";
import { PIPELINE_STAGES } from "../utils/pipeline";
import { cx } from "../utils/cx";

// The hiring pipeline as a row of stages, with the current one highlighted.
// Rejected and withdrawn applications show a short message instead.
function PipelineTrack({ status }) {
  if (status === "REJECTED") {
    return <p className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">Marked as not selected. You can reconsider this candidate.</p>;
  }
  if (status === "WITHDRAWN") {
    return <p className="rounded-lg bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">The candidate withdrew this application.</p>;
  }

  const current = PIPELINE_STAGES.indexOf(status);

  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Hiring pipeline">
      {PIPELINE_STAGES.map((stage, index) => {
        const done = index < current;
        const isCurrent = index === current;

        return (
          <li
            key={stage}
            aria-current={isCurrent ? "step" : undefined}
            className={cx(
              "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold",
              isCurrent ? "bg-brand-600 text-white" : done ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-500"
            )}
          >
            <span aria-hidden="true">{done ? "\u2713" : index + 1}</span>
            {APPLICATION_STATUS_LABEL[stage]}
          </li>
        );
      })}
    </ol>
  );
}

export default PipelineTrack;