import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchApplicants, moveApplicant } from "../services/applicants";
import { APPLICATION_TABS } from "../utils/applicationStatus";
import { getErrorMessage } from "../utils/errors";
import { JOB_STATUS_LABEL, JOB_STATUS_TONE } from "../utils/jobStatus";
import { cx } from "../utils/cx";
import Alert from "../components/Alert";
import ApplicantCard from "../components/ApplicantCard";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import Select from "../components/Select";
import NotFound from "./NotFound";

const PAGE_SIZE = 10;

// Turns the address-bar values into the parameters the API expects. Empty values are left out.
function toApiParams(queryString) {
  const params = new URLSearchParams(queryString);
  const api = { pageSize: PAGE_SIZE };
  for (const key of ["status", "search", "sort", "page"]) {
    const value = params.get(key);
    if (value) api[key] = value;
  }
  return api;
}

function RecruiterApplicants() {
  const { id } = useParams();
  // An address such as /recruiter/jobs/abc/applicants is a 404 without asking the server
  const validId = /^[1-9]\d{0,8}$/.test(id);

  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();

  const request = useCallback(() => (validId ? fetchApplicants(id, toApiParams(queryString)) : Promise.resolve(null)), [id, validId, queryString]);
  const { data, loading, error, reload } = useFetch(request);

  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  usePageTitle(data ? "Applicants: " + data.job.title : "Applicants");

  if (!validId) return <NotFound />;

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

  const status = searchParams.get("status") || "";
  const search = searchParams.get("search") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const hasFilters = Boolean(status || search);
  const job = data ? data.job : null;
  const readOnly = Boolean(job && job.status === "REMOVED");

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearchParams(next);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("search") || "").trim();
    updateParams({ search: value, page: "" });
  };

  const goToPage = (nextPage) => {
    updateParams({ page: String(nextPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleShortlist = async (applicant) => {
    setBusyId(applicant.id);
    setNotice({ type: "success", text: "" });
    try {
      await moveApplicant(applicant.id, "SHORTLISTED");
      setNotice({ type: "success", text: applicant.candidate.name + " was shortlisted and has been notified." });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusyId(null);
      reload();
    }
  };

  const countFor = (value) => (data ? data.counts[value === "" ? "ALL" : value] : null);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link to="/recruiter/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; My jobs
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{job ? job.title : "Applicants"}</h1>
        {job && <Badge tone={JOB_STATUS_TONE[job.status]}>{JOB_STATUS_LABEL[job.status]}</Badge>}
      </div>
      <p className="mt-1 text-slate-600">Review the people who applied and move them through your hiring pipeline.</p>

      {readOnly && (
        <Alert tone="info" className="mt-4">
          An administrator removed this job, so its applications can only be read.
        </Alert>
      )}

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {APPLICATION_TABS.map((tab) => {
          const active = status === tab.value;
          const count = countFor(tab.value);
          return (
            <button
              key={tab.value || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => updateParams({ status: tab.value, page: "" })}
              className={cx(
                "rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                active ? "bg-brand-600 text-white" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
              )}
            >
              {tab.label}
              {count !== null && " (" + count + ")"}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-4">
        <form key={queryString} onSubmit={handleSearch} className="flex min-w-0 flex-1 items-end gap-3">
          <div className="min-w-0 flex-1">
            <label htmlFor="applicants-search" className="mb-1.5 block text-sm font-medium text-slate-700">
              Search by name, email or headline
            </label>
            <input
              id="applicants-search"
              name="search"
              type="search"
              maxLength={100}
              defaultValue={search}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm shadow-sm focus:outline-2 focus:outline-offset-0 focus:outline-brand-600"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <Select label="Sort by" value={sort} onChange={(event) => updateParams({ sort: event.target.value === "newest" ? "" : event.target.value, page: "" })} className="w-44">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </Select>
      </div>

      <div className="mt-6 space-y-6" aria-live="polite">
        <Alert tone={notice.type}>{notice.text}</Alert>

        {loading && <PageLoader text="Loading applicants..." />}

        {data && data.applicants.length === 0 && page > 1 && (
          <EmptyState title="No applicants on this page" action={<Button onClick={() => goToPage(1)}>Go to the first page</Button>} />
        )}

        {data && data.applicants.length === 0 && page === 1 && (
          <EmptyState
            title={hasFilters ? "No applicants match" : "Nobody has applied yet"}
            text={hasFilters ? "Try another status or search word." : "Share the job link, and applicants will show up here."}
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={() => setSearchParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              ) : (
                <ButtonLink to="/recruiter/jobs" variant="secondary">
                  Back to my jobs
                </ButtonLink>
              )
            }
          />
        )}

        {data && data.applicants.length > 0 && (
          <>
            <ul className="space-y-4">
              {data.applicants.map((applicant) => (
                <li key={applicant.id}>
                  <ApplicantCard
                    applicant={applicant}
                    busy={busyId === applicant.id}
                    onShortlist={readOnly ? undefined : () => handleShortlist(applicant)}
                  />
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
          </>
        )}
      </div>
    </div>
  );
}

export default RecruiterApplicants;