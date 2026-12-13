import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchApplicant, moveApplicant, saveApplicantNote } from "../services/applicants";
import { APPLICATION_STATUS_LABEL } from "../utils/applicationStatus";
import { formatDateTime, formatDayUtc } from "../utils/dates";
import { getErrorMessage } from "../utils/errors";
import { TYPE_LABEL } from "../utils/jobLabels";
import { confirmFor, moveLabel } from "../utils/pipeline";
import Alert from "../components/Alert";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge";
import Avatar from "../components/Avatar";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import ConfirmDialog from "../components/ConfirmDialog";
import ErrorState from "../components/ErrorState";
import NoteEditor from "../components/NoteEditor";
import PageLoader from "../components/PageLoader";
import PipelineTrack from "../components/PipelineTrack";
import NotFound from "./NotFound";

// A white card with a heading
function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

// Why there are no status buttons
function noMovesText(application) {
  if (application.job.status === "REMOVED") return "An administrator removed this job, so its applications can only be read.";
  if (application.status === "WITHDRAWN") return "The candidate withdrew this application, so it cannot be changed.";
  if (application.status === "HIRED") return "This candidate is hired. There is nothing more to do.";
  return "No moves are available right now.";
}

function RecruiterApplicantDetails() {
  const { id } = useParams();
  // An address such as /recruiter/applications/abc is a 404 without asking the server
  const validId = /^[1-9]\d{0,8}$/.test(id);

  const request = useCallback(() => (validId ? fetchApplicant(id) : Promise.resolve(null)), [id, validId]);
  const { data: application, loading, error, reload } = useFetch(request);

  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  usePageTitle(application ? "Candidate: " + application.candidate.name : "Candidate");

  if (!validId) return <NotFound />;
  if (loading) return <PageLoader text="Loading candidate..." />;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          message={error}
          onRetry={reload}
          actions={
            <ButtonLink to="/recruiter/jobs" variant="secondary" size="sm">
              My jobs
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const { candidate, job } = application;
  const readOnly = job.status === "REMOVED";
  const dialog = pending ? confirmFor(pending, candidate.name) : null;
  const cvLink = candidate.cvUrl && /^https:\/\//i.test(candidate.cvUrl) ? candidate.cvUrl : null;
  const hasPreferences = candidate.desiredJobType || candidate.desiredLocation || candidate.expectedSalary != null;

  const run = async (to) => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await moveApplicant(application.id, to);
      setNotice({ type: "success", text: "Moved to \u201C" + APPLICATION_STATUS_LABEL[to] + "\u201D. " + candidate.name + " has been notified." });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(false);
      setPending(null);
      reload();
    }
  };

  const handleMove = (to) => {
    if (confirmFor(to, candidate.name)) setPending(to);
    else run(to);
  };

  const handleSaveNote = async (note) => {
    await saveApplicantNote(application.id, note);
    reload();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link to={"/recruiter/jobs/" + job.id + "/applicants"} className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; Applicants for {job.title}
      </Link>

      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start gap-5">
          <Avatar key={candidate.photoUrl || "none"} name={candidate.name} url={candidate.photoUrl} className="h-20 w-20 text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{candidate.name}</h1>
            <p className="mt-1 text-slate-600">{[candidate.headline, candidate.location].filter(Boolean).join(" · ") || "No headline yet"}</p>
            <p className="mt-2 text-sm text-slate-600">
              Applied for <span className="font-semibold text-slate-800">{job.title}</span> on {formatDateTime(application.appliedAt)}
            </p>
          </div>
          <ApplicationStatusBadge status={application.status} />
        </div>

        <div className="mt-5">
          <PipelineTrack status={application.status} />
        </div>

        <p className="mt-4 text-sm text-slate-600">
          {application.skillMatch.total > 0
            ? application.skillMatch.matched + " of " + application.skillMatch.total + " of the job's skills match this candidate."
            : "This job lists no skills to match."}
        </p>
      </header>

      <Alert tone={notice.type} className="mt-6">
        {notice.text}
      </Alert>

      <div className="mt-6 space-y-6">
        <Section title="Move this candidate">
          {application.allowedNext.length > 0 ? (
            <>
              <div className="flex flex-wrap gap-3">
                {application.allowedNext.map((to) => (
                  <Button key={to} variant={to === "REJECTED" ? "danger" : "primary"} onClick={() => handleMove(to)} disabled={busy}>
                    {moveLabel(application.status, to)}
                  </Button>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-500">The candidate gets a notification every time you move them.</p>
            </>
          ) : (
            <p className="text-sm text-slate-600">{noMovesText(application)}</p>
          )}
        </Section>

        <Section title="Contact and CV">
          {candidate.contactHidden ? (
            <p className="text-sm text-slate-600">This candidate withdrew their application, so their contact details and CV are hidden.</p>
          ) : (
            <dl className="space-y-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-slate-600">Email</dt>
                <dd className="font-medium text-slate-900">
                  <a href={"mailto:" + candidate.email} className="text-brand-700 hover:underline">
                    {candidate.email}
                  </a>
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-slate-600">Phone</dt>
                <dd className="font-medium text-slate-900">
                  {candidate.phone ? (
                    <a href={"tel:" + candidate.phone.replace(/\s/g, "")} className="text-brand-700 hover:underline">
                      {candidate.phone}
                    </a>
                  ) : (
                    "Not provided"
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-slate-600">CV</dt>
                <dd className="font-medium text-slate-900">
                  {cvLink ? (
                    <a href={cvLink} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
                      {candidate.cvFileName || "View CV"}
                    </a>
                  ) : (
                    "Not uploaded"
                  )}
                </dd>
              </div>
            </dl>
          )}
        </Section>

        <Section title="Cover letter">
          {application.coverLetter ? (
            <p className="whitespace-pre-line text-slate-700">{application.coverLetter}</p>
          ) : (
            <p className="text-sm text-slate-600">The candidate did not write a cover letter.</p>
          )}
        </Section>

        {candidate.bio && (
          <Section title="About the candidate">
            <p className="whitespace-pre-line text-slate-700">{candidate.bio}</p>
          </Section>
        )}

        <Section title="Skills">
          {candidate.skills.length === 0 ? (
            <p className="text-sm text-slate-600">No skills added yet.</p>
          ) : (
            <>
              <ul className="flex flex-wrap gap-2">
                {candidate.skills.map((skill) => (
                  <li key={skill.id}>
                    <Badge tone={skill.matched ? "success" : "neutral"}>
                      {skill.name}
                      {skill.matched && " \u2713"}
                    </Badge>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-slate-500">Skills with a tick match the job.</p>
            </>
          )}
        </Section>

        <Section title="Work experience">
          {candidate.experiences.length === 0 ? (
            <p className="text-sm text-slate-600">No work experience added.</p>
          ) : (
            <ul className="space-y-4">
              {candidate.experiences.map((entry) => (
                <li key={entry.id}>
                  <h3 className="font-bold text-slate-900">{entry.title}</h3>
                  <p className="text-sm text-slate-700">
                    {entry.company}
                    {entry.location && " · " + entry.location}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formatDayUtc(entry.startDate)} &ndash; {entry.isCurrent || !entry.endDate ? "Present" : formatDayUtc(entry.endDate)}
                  </p>
                  {entry.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{entry.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Education">
          {candidate.education.length === 0 ? (
            <p className="text-sm text-slate-600">No education added.</p>
          ) : (
            <ul className="space-y-4">
              {candidate.education.map((entry) => (
                <li key={entry.id}>
                  <h3 className="font-bold text-slate-900">
                    {entry.degree}
                    {entry.fieldOfStudy && " in " + entry.fieldOfStudy}
                  </h3>
                  <p className="text-sm text-slate-700">{entry.school}</p>
                  <p className="text-sm text-slate-500">
                    {entry.startYear} &ndash; {entry.endYear == null ? "present" : entry.endYear}
                  </p>
                  {entry.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{entry.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        {hasPreferences && (
          <Section title="Job preferences">
            <dl className="space-y-2 text-sm">
              {candidate.desiredJobType && (
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-600">Preferred job type</dt>
                  <dd className="font-medium text-slate-900">{TYPE_LABEL[candidate.desiredJobType]}</dd>
                </div>
              )}
              {candidate.desiredLocation && (
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-600">Preferred location</dt>
                  <dd className="font-medium text-slate-900">{candidate.desiredLocation}</dd>
                </div>
              )}
              {candidate.expectedSalary != null && (
                <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-slate-600">Expected salary</dt>
                  <dd className="font-medium text-slate-900">{Number(candidate.expectedSalary).toLocaleString("en-US")} per month</dd>
                </div>
              )}
            </dl>
          </Section>
        )}

        <Section title="Private note">
          {/* key: a new application starts with its own note, never with the previous one's text */}
          <NoteEditor key={application.id} initial={application.recruiterNote} disabled={readOnly} onSave={handleSaveNote} />
        </Section>
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title={dialog ? dialog.title : ""}
        message={dialog ? dialog.message : ""}
        confirmLabel={dialog ? dialog.confirmLabel : "Confirm"}
        danger={dialog ? dialog.danger : false}
        loading={busy}
        onConfirm={() => run(pending)}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export default RecruiterApplicantDetails;