import { Link } from "react-router-dom";
import ApplicationStatusBadge from "./ApplicationStatusBadge";
import Avatar from "./Avatar";
import Button from "./Button";
import ButtonLink from "./ButtonLink";
import { timeAgo } from "../utils/format";

// One applicant in a list. onShortlist is optional: without it, no Shortlist button is shown.
function ApplicantCard({ applicant, onShortlist, busy }) {
  const { candidate, skillMatch } = applicant;
  const place = [candidate.headline || "No headline", candidate.location].filter(Boolean).join(" · ");

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <Avatar key={candidate.photoUrl || "none"} name={candidate.name} url={candidate.photoUrl} className="h-12 w-12 text-base" />

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold text-slate-900">
            <Link to={"/recruiter/applications/" + applicant.id} className="hover:text-brand-700 hover:underline">
              {candidate.name}
            </Link>
          </h3>
          <p className="truncate text-sm text-slate-600">{place}</p>
        </div>

        <ApplicationStatusBadge status={applicant.status} />
      </div>

      <p className="mt-3 text-sm text-slate-600">
        Applied {timeAgo(applicant.appliedAt)}
        {" · "}
        {skillMatch.total > 0 ? skillMatch.matched + " of " + skillMatch.total + " skills match" : "No skills listed on the job"}
        {" · "}
        {candidate.hasCv ? "CV attached" : "No CV"}
        {applicant.hasNote && " · You wrote a note"}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink to={"/recruiter/applications/" + applicant.id} size="sm">
          Review candidate
        </ButtonLink>
        {onShortlist && applicant.status === "APPLIED" && (
          <Button size="sm" variant="secondary" onClick={onShortlist} disabled={busy}>
            {busy ? "Saving..." : "Shortlist"}
          </Button>
        )}
      </div>
    </article>
  );
}

export default ApplicantCard;