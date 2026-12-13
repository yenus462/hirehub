import { Link } from "react-router-dom";
import ApplicationStatusBadge from "./ApplicationStatusBadge";
import Button from "./Button";
import ButtonLink from "./ButtonLink";
import CompanyLogo from "./CompanyLogo";
import CompanyName from "./CompanyName";
import { timeAgo } from "../utils/format";

// One application in a list. onWithdraw is optional: without it, no Withdraw button is shown.
function ApplicationCard({ application, onWithdraw }) {
  const { job } = application;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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

        <ApplicationStatusBadge status={application.status} />
      </div>

      <p className="mt-3 text-sm text-slate-600">
        Applied {timeAgo(application.appliedAt)}
        {application.updatedAt !== application.appliedAt && " · Updated " + timeAgo(application.updatedAt)}
      </p>
      {!job.acceptingApplications && <p className="mt-1 text-xs text-slate-500">This job is no longer accepting applications.</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink to={"/seeker/applications/" + application.id} size="sm" variant="secondary">
          View details
        </ButtonLink>
        {onWithdraw && application.canWithdraw && (
          <Button size="sm" variant="ghost" onClick={onWithdraw}>
            Withdraw
          </Button>
        )}
      </div>
    </article>
  );
}

export default ApplicationCard;