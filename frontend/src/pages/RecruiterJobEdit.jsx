import { useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchMyJob, updateJob } from "../services/recruiter";
import { fetchCategories } from "../services/jobs";
import { JOB_STATUS_LABEL, JOB_STATUS_TONE } from "../utils/jobStatus";
import Alert from "../components/Alert";
import Badge from "../components/Badge";
import ButtonLink from "../components/ButtonLink";
import ErrorState from "../components/ErrorState";
import JobForm from "../components/JobForm";
import PageLoader from "../components/PageLoader";
import NotFound from "./NotFound";

function RecruiterJobEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  // An address such as /recruiter/jobs/abc/edit is a 404 without asking the server
  const validId = /^[1-9]\d{0,8}$/.test(id);

  const jobRequest = useCallback(() => (validId ? fetchMyJob(id) : Promise.resolve(null)), [id, validId]);
  const jobState = useFetch(jobRequest);
  const categories = useFetch(fetchCategories);
  const job = jobState.data;

  usePageTitle(job ? "Edit: " + job.title : "Edit job");

  if (!validId) return <NotFound />;

  const loading = jobState.loading || categories.loading;
  const error = jobState.error || categories.error;

  const handleSubmit = async (payload) => {
    await updateJob(id, payload);
    navigate("/recruiter/jobs", { replace: true, state: { notice: "Changes to \u201C" + payload.title + "\u201D were saved." } });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link to="/recruiter/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; My jobs
      </Link>

      {loading && <PageLoader />}

      {error && (
        <div className="mt-6">
          <ErrorState
            message={error}
            onRetry={() => {
              jobState.reload();
              categories.reload();
            }}
            actions={
              <ButtonLink to="/recruiter/jobs" variant="secondary" size="sm">
                Back to my jobs
              </ButtonLink>
            }
          />
        </div>
      )}

      {job && categories.data && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Edit job</h1>
            <Badge tone={JOB_STATUS_TONE[job.status]}>{JOB_STATUS_LABEL[job.status]}</Badge>
          </div>

          {job.status === "REMOVED" ? (
            <Alert tone="error" className="mt-6">
              An administrator removed this job, so it cannot be edited or published.
            </Alert>
          ) : (
            <div className="mt-8">
              {job.status === "OPEN" && (
                <Alert tone="info" className="mb-6">
                  This job is open and visible to everyone. Your changes are public as soon as you save.
                </Alert>
              )}
              <JobForm key={job.id} job={job} categories={categories.data} onSubmit={handleSubmit} submitLabel="Save changes" cancelTo="/recruiter/jobs" />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default RecruiterJobEdit;