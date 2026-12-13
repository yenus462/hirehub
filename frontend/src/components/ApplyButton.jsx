import { useCallback, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFetch } from "../hooks/useFetch";
import { fetchApplicationForJob, withdrawApplication } from "../services/applications";
import { getErrorMessage } from "../utils/errors";
import { timeAgo } from "../utils/format";
import Alert from "./Alert";
import ApplicationStatusBadge from "./ApplicationStatusBadge";
import ApplyDialog from "./ApplyDialog";
import Button from "./Button";
import ButtonLink from "./ButtonLink";
import ConfirmDialog from "./ConfirmDialog";

// The apply area of a job page. What it shows depends on who is looking (see the table in Task 27).
// The server still enforces every rule: this only guides the person.
function ApplyButton({ job }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isSeeker = Boolean(user && user.role === "SEEKER");

  // Only seekers have an application to look up
  const request = useCallback(() => (isSeeker ? fetchApplicationForJob(job.id) : Promise.resolve(null)), [isSeeker, job.id]);
  const mine = useFetch(request);

  const [applyOpen, setApplyOpen] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  if (loading) return null;

  // A visitor is sent to log in, and comes back to this job afterwards
  if (!user) {
    return job.acceptingApplications ? (
      <ButtonLink to="/login" state={{ from: location }} size="lg">
        Log in to apply
      </ButtonLink>
    ) : null;
  }

  // Recruiters and admins cannot apply
  if (!isSeeker) return null;

  if (mine.loading) {
    return (
      <Button size="lg" disabled>
        Checking...
      </Button>
    );
  }

  if (mine.error) {
    return (
      <div className="space-y-2">
        <Alert tone="error">{mine.error}</Alert>
        <Button variant="secondary" size="sm" onClick={mine.reload}>
          Try again
        </Button>
      </div>
    );
  }

  const application = mine.data;
  const canApply = job.acceptingApplications && (!application || application.status === "WITHDRAWN");

  const handleApplied = () => {
    setApplyOpen(false);
    setNotice({ type: "success", text: "Your application was sent. Good luck!" });
    mine.reload();
  };

  const handleWithdraw = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await withdrawApplication(application.id);
      setNotice({ type: "success", text: "Your application was withdrawn." });
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
      setConfirmWithdraw(false);
      mine.reload();
    }
  };

  return (
    <div className="space-y-3">
      {application && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <ApplicationStatusBadge status={application.status} />
          <span className="text-sm text-slate-600">
            {application.status === "WITHDRAWN" ? "You withdrew your application." : "Applied " + timeAgo(application.appliedAt)}
          </span>
          <ButtonLink to={"/seeker/applications/" + application.id} size="sm" variant="secondary">
            View application
          </ButtonLink>
          {application.canWithdraw && (
            <Button size="sm" variant="ghost" onClick={() => setConfirmWithdraw(true)}>
              Withdraw
            </Button>
          )}
        </div>
      )}

      {canApply && (
        <Button size="lg" onClick={() => setApplyOpen(true)}>
          {application ? "Apply again" : "Apply now"}
        </Button>
      )}

      {!canApply && !application && <p className="text-sm font-medium text-slate-600">Applications are closed for this job.</p>}

      <Alert tone={notice.type}>{notice.text}</Alert>

      <ApplyDialog open={applyOpen} job={job} onApplied={handleApplied} onCancel={() => setApplyOpen(false)} />

      <ConfirmDialog
        open={confirmWithdraw}
        title="Withdraw your application?"
        message={"The recruiter will be told you withdrew from \u201C" + job.title + "\u201D. You can apply again while the job is open."}
        confirmLabel="Withdraw"
        danger
        loading={busy}
        onConfirm={handleWithdraw}
        onCancel={() => setConfirmWithdraw(false)}
      />
    </div>
  );
}

export default ApplyButton;