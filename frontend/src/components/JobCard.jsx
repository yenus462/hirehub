import { Link } from "react-router-dom";
import Badge from "./Badge";
import CompanyLogo from "./CompanyLogo";
import CompanyName from "./CompanyName";
import SaveJobButton from "./SaveJobButton";
import { TYPE_LABEL, LEVEL_LABEL, WORK_MODE_LABEL } from "../utils/jobLabels";
import { formatSalary, timeAgo, deadlineText } from "../utils/format";

// One job in a list. onSaveChange(saved) is optional: it runs after the heart is toggled.
function JobCard({ job, onSaveChange }) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const shownSkills = job.skills.slice(0, 4);
  const moreSkills = job.skills.length - shownSkills.length;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-md">
      <div className="flex items-start gap-4">
        <CompanyLogo name={job.company.name} url={job.company.logoUrl} />

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold text-slate-900">
            <Link to={"/jobs/" + job.id} className="hover:text-brand-700 hover:underline">
              {job.title}
            </Link>
          </h3>
          <p className="text-sm text-slate-600">
            <CompanyName company={job.company} /> &middot; {job.location}
          </p>
        </div>

        {/* key makes the heart start from the server's answer whenever the list reloads */}
        <SaveJobButton key={String(job.saved)} jobId={job.id} initialSaved={job.saved} onChange={onSaveChange} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="brand">{TYPE_LABEL[job.type]}</Badge>
        <Badge>{LEVEL_LABEL[job.level]}</Badge>
        <Badge>{WORK_MODE_LABEL[job.workMode]}</Badge>
        <Badge>{job.category.name}</Badge>
      </div>

      {salary && <p className="mt-3 text-sm font-semibold text-slate-800">{salary}</p>}

      {job.skills.length > 0 && (
        <p className="mt-3 text-sm text-slate-600">
          {shownSkills.map((skill) => skill.name).join(" · ")}
          {moreSkills > 0 && " · +" + moreSkills + " more"}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>Posted {timeAgo(job.publishedAt)}</span>
        <span>{deadlineText(job.deadline)}</span>
      </div>
    </article>
  );
}

export default JobCard;