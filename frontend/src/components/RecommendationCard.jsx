import Badge from "./Badge";
import Icon from "./Icon";
import JobCard from "./JobCard";
import ProgressBar from "./ProgressBar";

// A job with the reasons it fits the seeker. item is { job, score, reasons, matchedSkills }.
// When the list is not personal, score is null and only the job is shown.
function RecommendationCard({ item }) {
  if (item.score === null) return <JobCard job={item.job} />;

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-brand-50/50 px-5 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-brand-700">
            <Icon name="sparkles" size={16} />
            {item.score}% match
          </span>
          <div className="w-32">
            <ProgressBar percent={item.score} label={"Match score " + item.score + " percent"} />
          </div>
        </div>
        <ul className="mt-2 space-y-1 text-sm text-slate-700">
          {item.reasons.map((reason) => (
            <li key={reason} className="flex items-start gap-2">
              <Icon name="check" size={14} className="mt-1 shrink-0 text-emerald-600" />
              {reason}
            </li>
          ))}
        </ul>
        {item.matchedSkills.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Matching skills">
            {item.matchedSkills.map((name) => (
              <li key={name}>
                <Badge tone="success">{name}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      <JobCard job={item.job} />
    </div>
  );
}

export default RecommendationCard;