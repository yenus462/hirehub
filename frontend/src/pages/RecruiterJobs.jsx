import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { changeJobStatus, deleteJob, fetchMyJobs, fetchRecruiterProfile } from "../services/recruiter";
import { getErrorMessage } from "../utils/errors";
import { deadlineText, formatDate } from "../utils/format";
import { TYPE_LABEL } from "../utils/jobLabels";
import { JOB_STATUS_LABEL, JOB_STATUS_OPTIONS, JOB_STATUS_TONE } from "../utils/jobStatus";
import Alert from "../components/Alert";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import Select from "../components/Select";

const PAGE_SIZE = 10;

// Turns the address-bar values into the parameters the API expects. Empty values are left out.
function toApiParams(params) {
  const api = { pageSize: PAGE_SIZE };
  for (const key of ["status", "search", "page"]) {
    const value = params.get(key);
    if (value) api[key] = value;
  }
  return api;
}

// One job with its action buttons
function JobRow({ job, busy, onPublish, onClose, onDelete }) {
  const hasApplications = job.applicationCount > 0;
  const isPublic = job.status === "OPEN" || job.status === "CLOSED";

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900">
            <Link to={"/recruiter/jobs/" + job.id + "/edit"} className="hover:text-brand-700 hover:underline">
              {job.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            {TYPE_LABEL[job.type]} &middot; {job.location} &middot; {job.category.name}
          </p>
        </div>
        <Badge tone={JOB_STATUS_TONE[job.status]}>{JOB_STATUS_LABEL[job.status]}</Badge>
      </div>

      <p className="mt-3 text-sm text-slate-600">
        {job.applicationCount} {job.applicationCount === 1 ? "application" : "applications"} &middot; Created {formatDate(job.createdAt)} &middot;{" "}
        {deadlineText(job.deadline)}
      </p>

      {job.status === "REMOVED" && (
        <p className="mt-2 text-sm text-red-700">An administrator removed this job. You cannot edit or publish it.</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {job.status !== "DRAFT" && (
          <ButtonLink to={"/recruiter/jobs/" + job.id + "/applicants"} size="sm">
            Applicants ({job.applicationCount})
          </ButtonLink>
        )}
        {job.status !== "REMOVED" && (
          <ButtonLink to={"/recruiter/jobs/" + job.id + "/edit"} size="sm" variant="secondary">
            Edit
          </ButtonLink>
        )}
        {(job.status === "DRAFT" || job.status === "CLOSED") && (
          <Button size="sm" onClick={onPublish} disabled={busy}>
            {job.status === "DRAFT" ? "Publish" : "Reopen"}
          </Button>
        )}
        {job.status === "OPEN" && (
          <Button size="sm" variant="secondary" onClick={onClose} disabled={busy}>
            Close
          </Button>
        )}
        {isPublic && (
          <ButtonLink to={"/jobs/" + job.id} size="sm" variant="ghost">
            View public page
          </ButtonLink>
        )}
        <Button size="sm" variant="ghost" onClick={onDelete} disabled={busy || hasApplications}>
          Delete
        </Button>
      </div>

      {hasApplications && <p className="mt-2 text-xs text-slate-500">This job has applications, so it cannot be deleted. Close it instead.</p>}
    </li>
  );
}

function dialogTexts(pending) {
  const title = "\u201C" + pending.job.title + "\u201D";
  if (pending.action === "close") {
    return {
      title: "Close this job?",
      message: title + " will disappear from public search and people will not be able to apply. You can reopen it later.",
      confirmLabel: "Close job",
      danger: false,
    };
  }
  return {
    title: "Delete this job?",
    message: title + " will be permanently deleted. This cannot be undone.",
    confirmLabel: "Delete job",
    danger: true,
  };
}

function RecruiterJobs() {
  usePageTitle("My jobs");

  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();

  const profile = useFetch(fetchRecruiterProfile);
  const request = useCallback(() => fetchMyJobs(toApiParams(new URLSearchParams(queryString))), [queryString]);
  const jobs = useFetch(request);

  // A message that came with the page change (for example "saved as a draft")
  const [notice, setNotice] = useState(() => ({ type: "success", text: (location.state && location.state.notice) || "" }));
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);

  // Remove the message from the history, so a refresh does not show it again
  const hasFlash = Boolean(location.state && location.state.notice);
  useEffect(() => {
    if (hasFlash) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [hasFlash, navigate, location.pathname, location.search]);

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const status = searchParams.get("status") || "";

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  };

  const handleStatus = (event) => updateParams({ status: event.target.value, page: "" });

  const handleSearch = (event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("search") || "").trim();
    updateParams({ search: value, page: "" });
  };

  const goToPage = (nextPage) => {
    updateParams({ page: String(nextPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Runs one action, shows the result, and loads the list again. The server enforces every rule.
  const run = async (job, action) => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    const name = "\u201C" + job.title + "\u201D";

    try {
      if (action === "delete") {
        await deleteJob(job.id);
        setNotice({ type: "success", text: name + " was deleted." });
      } else {
        await changeJobStatus(job.id, action);
        setNotice({
          type: "success",
          text: action === "publish" ? name + " is now open and visible to everyone." : name + " was closed.",
        });
      }
    } catch (error) {
      setNotice({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBusy(false);
      setPending(null);
      jobs.reload();
    }
  };

  const data = jobs.data;
  const hasNoCompany = profile.data && !profile.data.company;
  const texts = pending ? dialogTexts(pending) : {};

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My jobs</h1>
          <p className="mt-1 text-slate-600">Create, publish and manage your company's job postings.</p>
        </div>
        {profile.data && profile.data.company && <ButtonLink to="/recruiter/jobs/new">Post a job</ButtonLink>}
      </div>

      <div className="mt-6 space-y-6">
        <Alert tone={notice.type}>{notice.text}</Alert>

        {profile.loading && <PageLoader text="Loading..." />}
        {profile.error && <ErrorState message={profile.error} onRetry={profile.reload} />}

        {hasNoCompany && (
          <EmptyState
            title="Create your company profile first"
            text="Jobs belong to a company. Add your company details, then you can post jobs."
            action={<ButtonLink to="/recruiter/company">Create company profile</ButtonLink>}
          />
        )}

        {profile.data && profile.data.company && (
          <>
            <div className="flex flex-wrap items-end gap-4">
              <Select label="Status" value={status} onChange={handleStatus} className="w-48">
                {JOB_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>

              <form key={queryString} onSubmit={handleSearch} className="flex flex-1 items-end gap-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor="my-jobs-search" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Search by title
                  </label>
                  <input
                    id="my-jobs-search"
                    name="search"
                    type="search"
                    maxLength={100}
                    defaultValue={searchParams.get("search") || ""}
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm focus:outline-2 focus:outline-offset-0 focus:outline-brand-600"
                  />
                </div>
                <Button type="submit" variant="secondary">
                  Search
                </Button>
              </form>
            </div>

            {jobs.loading && <PageLoader text="Loading your jobs..." />}
            {jobs.error && <ErrorState message={jobs.error} onRetry={jobs.reload} />}

            {data && data.jobs.length === 0 && page > 1 && (
              <EmptyState title="No jobs on this page" action={<Button onClick={() => goToPage(1)}>Go to the first page</Button>} />
            )}

            {data && data.jobs.length === 0 && page === 1 && (
              <EmptyState
                title={status || searchParams.get("search") ? "No jobs match these filters" : "You have not posted any jobs yet"}
                text={status || searchParams.get("search") ? "Try another status or search word." : "Post your first job. It is saved as a draft until you publish it."}
                action={
                  status || searchParams.get("search") ? (
                    <Button variant="secondary" onClick={() => setSearchParams(new URLSearchParams())}>
                      Clear filters
                    </Button>
                  ) : (
                    <ButtonLink to="/recruiter/jobs/new">Post a job</ButtonLink>
                  )
                }
              />
            )}

            {data && data.jobs.length > 0 && (
              <>
                <ul className="space-y-4">
                  {data.jobs.map((job) => (
                    <JobRow
                      key={job.id}
                      job={job}
                      busy={busy}
                      onPublish={() => run(job, "publish")}
                      onClose={() => setPending({ job, action: "close" })}
                      onDelete={() => setPending({ job, action: "delete" })}
                    />
                  ))}
                </ul>
                <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
              </>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title={texts.title}
        message={texts.message}
        confirmLabel={texts.confirmLabel}
        danger={texts.danger}
        loading={busy}
        onConfirm={() => run(pending.job, pending.action)}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export default RecruiterJobs;