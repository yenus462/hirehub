import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchApplication, withdrawApplication } from "../services/applications";
import { APPLICATION_STATUS_HELP } from "../utils/applicationStatus";
import { getErrorMessage } from "../utils/errors";
import { formatDateTime } from "../utils/dates";
import Alert from "../components/Alert";
import ApplicationStatusBadge from "../components/ApplicationStatusBadge";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import CompanyLogo from "../components/CompanyLogo";
import CompanyName from "../components/CompanyName";
import ConfirmDialog from "../components/ConfirmDialog";
import ErrorState from "../components/ErrorState";
import PageLoader from "../components/PageLoader";
import NotFound from "./NotFound";

function SeekerApplicationDetails() {
  const { id } = useParams();
  // An address such as /seeker/applications/abc is a 404 without asking the server
  const validId = /^[1-9]\d{0,8}$/.test(id);

  const request = useCallback(() => (validId ? fetchApplication(id) : Promise.resolve(null)), [id, validId]);
  const { data: application, loading, error, reload } = useFetch(request);

  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  usePageTitle(application ? "Application: " + application.job.title : "Application");

  if (!validId) return <NotFound />;
  if (loading) return <PageLoader text="Loading your application..." />;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          message={error}
          onRetry={reload}
          actions={
            <ButtonLink to="/seeker/applications" variant="secondary" size="sm">
              My applications
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const { job } = application;

  const handleWithdraw = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await withdrawApplication(application.id);
      setNotice({ type: "success", text: "Your application was withdrawn." });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(false);
      setConfirm(false);
      reload();
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link to="/seeker/applications" className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; My applications
      </Link>

      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <CompanyLogo name={job.company.name} url={job.company.logoUrl} className="h-16 w-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              <Link to={"/jobs/" + job.id} className="hover:text-brand-700 hover:underline">
                {job.title}
              </Link>
            </h1>
            <p className="mt-1 text-slate-600">
              <CompanyName company={job.company} className="font-semibold text-slate-800" /> &middot; {job.location}
            </p>
          </div>
          <ApplicationStatusBadge status={application.status} />
        </div>

        <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">{APPLICATION_STATUS_HELP[application.status]}</p>
        {!job.acceptingApplications && <p className="mt-3 text-sm text-slate-500">This job is no longer accepting applications.</p>}
      </header>

      <Alert tone={notice.type} className="mt-6">
        {notice.text}
      </Alert>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Timeline</h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Applied on</dt>
            <dd className="font-medium text-slate-900">{formatDateTime(application.appliedAt)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Last update</dt>
            <dd className="font-medium text-slate-900">{formatDateTime(application.updatedAt)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Your cover letter</h2>
        {application.coverLetter ? (
          <p className="mt-3 whitespace-pre-line text-slate-700">{application.coverLetter}</p>
        ) : (
          <p className="mt-3 text-sm text-slate-600">You did not write a cover letter.</p>
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink to={"/jobs/" + job.id} variant="secondary">
          View the job
        </ButtonLink>
        {application.canWithdraw && (
          <Button variant="danger" onClick={() => setConfirm(true)}>
            Withdraw application
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirm}
        title="Withdraw this application?"
        message={"The recruiter will be told you withdrew from \u201C" + job.title + "\u201D."}
        confirmLabel="Withdraw"
        danger
        loading={busy}
        onConfirm={handleWithdraw}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}

export default SeekerApplicationDetails;