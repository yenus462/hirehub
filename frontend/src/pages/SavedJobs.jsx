import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchSavedJobs } from "../services/jobs";
import { timeAgo } from "../utils/format";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import JobCard from "../components/JobCard";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

function SavedJobs() {
  usePageTitle("Saved jobs");

  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const request = useCallback(() => fetchSavedJobs({ page, pageSize: PAGE_SIZE }), [page]);
  const { data, loading, error, reload } = useFetch(request);

  // Jobs the seeker just removed. They disappear at once, before the list is loaded again.
  const [removed, setRemoved] = useState(() => new Set());

  const handleSaveChange = (jobId, saved) => {
    if (saved) return;
    setRemoved((previous) => new Set(previous).add(jobId));
    reload();
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const visible = data ? data.savedJobs.filter((item) => !removed.has(item.job.id)) : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Saved jobs</h1>
      <p className="mt-2 text-slate-600">Jobs you saved to look at again. Click the heart to remove one.</p>

      <div className="mt-8">
        {loading && <PageLoader text="Loading your saved jobs..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {data && visible.length === 0 && page > 1 && data.pagination.total > 0 && (
          <EmptyState
            title="No jobs on this page"
            text="Your saved jobs fit on fewer pages now."
            action={<Button onClick={() => goToPage(1)}>Go to the first page</Button>}
          />
        )}

        {data && visible.length === 0 && !(page > 1 && data.pagination.total > 0) && (
          <EmptyState
            title="You have no saved jobs"
            text="Click the heart on any job to keep it here."
            action={<ButtonLink to="/jobs">Browse jobs</ButtonLink>}
          />
        )}

        {data && visible.length > 0 && (
          <>
            <ul className="space-y-4">
              {visible.map((item) => (
                <li key={item.job.id}>
                  <JobCard job={item.job} onSaveChange={(saved) => handleSaveChange(item.job.id, saved)} />
                  <p className="mt-1 px-1 text-xs text-slate-500">
                    Saved {timeAgo(item.savedAt)}
                    {!item.job.acceptingApplications && " · No longer accepting applications"}
                  </p>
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

export default SavedJobs;