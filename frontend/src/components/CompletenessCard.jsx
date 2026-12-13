import ProgressBar from "./ProgressBar";
import { MIN_PROFILE_PERCENT } from "../utils/profileRules";

// The profile strength: a bar, and the list of what is still missing.
// completeness is { percent, missing } from the server.
function CompletenessCard({ completeness }) {
  const complete = completeness.percent === 100;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold text-slate-900">Profile strength</h2>
        <span className="text-2xl font-extrabold text-brand-700">{completeness.percent}%</span>
      </div>

      <div className="mt-3">
        <ProgressBar percent={completeness.percent} label="Profile strength" />
      </div>

      {complete ? (
        <p className="mt-3 text-sm font-medium text-emerald-700">Your profile is complete. Recruiters see your best side.</p>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-600">Still missing:</p>
          <ul className="mt-1 list-inside list-disc text-sm text-slate-700">
            {completeness.missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-3 text-xs text-slate-500">
        {completeness.percent >= MIN_PROFILE_PERCENT
          ? "You can apply for jobs."
          : "You need at least " + MIN_PROFILE_PERCENT + "% to apply for jobs."}
      </p>
    </section>
  );
}

export default CompletenessCard;