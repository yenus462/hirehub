import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useListParams } from "../hooks/useListParams";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchAdminJobs, removeAdminJob, restoreAdminJob } from "../services/admin";
import { getErrorMessage } from "../utils/errors";
import { timeAgo } from "../utils/format";
import { TYPE_LABEL } from "../utils/jobLabels";
import { JOB_STATUS_LABEL, JOB_STATUS_TONE } from "../utils/jobStatus";
import { paramsFromQuery } from "../utils/listParams";
import Alert from "../components/Alert";
import AsyncList from "../components/AsyncList";
import Badge from "../components/Badge";
import Button from "../components/Button";
import CompanyLogo from "../components/CompanyLogo";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import FilterTabs from "../components/FilterTabs";
import PageHeader from "../components/PageHeader";
import Pagination from "../components/Pagination";
import ReasonDialog from "../components/ReasonDialog";
import SearchBox from "../components/SearchBox";
import Select from "../components/Select";

const KEYS = ["status", "search", "sort", "page"];
const PAGE_SIZE = 10;

function JobRow({ job, busy, onRemove, onRestore }) {
  // Only OPEN and CLOSED jobs are public, so only they have a public page
  const isPublic = job.status === "OPEN" || job.status === "CLOSED";

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-wrap items-start gap-4">
        <CompanyLogo key={job.company.logoUrl || "none"} name={job.company.name} url={job.company.logoUrl} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold text-slate-900">
            {isPublic ? (
              <Link to={"/jobs/" + job.id} className="hover:text-brand-700 hover:underline">
                {job.title}
              </Link>
            ) : (
              job.title
            )}
          </h3>
          <p className="text-sm text-slate-600">
            {job.company.name} &middot; {job.location} &middot; {job.category.name}
          </p>
        </div>
        <Badge tone={JOB_STATUS_TONE[job.status]}>{JOB_STATUS_LABEL[job.status]}</Badge>
      </div>

      <p className="mt-3 text-sm text-slate-600">
        {TYPE_LABEL[job.type]} &middot; Posted by {job.postedBy.name} &middot; {job.applicationCount} {job.applicationCount === 1 ? "application" : "applications"} &middot; Created {timeAgo(job.createdAt)}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {(job.status === "OPEN" || job.status === "CLOSED") && (
          <Button size="sm" variant="danger" onClick={onRemove} disabled={busy}>
            Remove job
          </Button>
        )}
        {job.status === "REMOVED" && (
          <Button size="sm" onClick={onRestore} disabled={busy}>
            Restore job
          </Button>
        )}
        {job.status === "DRAFT" && <span className="text-sm text-slate-500">A draft is private, so there is nothing to moderate.</span>}
      </div>
    </li>
  );
}

function AdminJobs() {
  usePageTitle("Job moderation");

  const { queryString, page, get, update, clear, goToPage } = useListParams();
  const request = useCallback(() => fetchAdminJobs(paramsFromQuery(queryString, KEYS, PAGE_SIZE)), [queryString]);
  const { data, loading, error, reload } = useFetch(request);

  const [removing, setRemoving] = useState(null);
  const [restoring, setRestoring] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const counts = data ? data.counts : null;
  const hasFilters = Boolean(get("status") || get("search"));

  const tabs = [
    { value: "", label: "All", count: counts ? counts.ALL : undefined },
    { value: "OPEN", label: "Open", count: counts ? counts.OPEN : undefined },
    { value: "CLOSED", label: "Closed", count: counts ? counts.CLOSED : undefined },
    { value: "DRAFT", label: "Drafts", count: counts ? counts.DRAFT : undefined },
    { value: "REMOVED", label: "Removed", count: counts ? counts.REMOVED : undefined },
  ];

  // The window shows the server's message itself if this throws, so it does not catch here
  const handleRemove = async (reason) => {
    await removeAdminJob(removing.id, reason);
    setNotice({ type: "success", text: "\u201C" + removing.title + "\u201D was removed. Its recruiters were told why." });
    setRemoving(null);
    reload();
  };

  const handleRestore = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await restoreAdminJob(restoring.id);
      setNotice({ type: "success", text: "\u201C" + restoring.title + "\u201D was restored as a closed job. Its recruiters were told." });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(false);
      setRestoring(null);
      reload();
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader icon="briefcase" title="Job moderation" text="Remove jobs that break the rules. Recruiters always receive your reason." />

      <div className="mt-6 space-y-4">
        <FilterTabs label="Filter by status" tabs={tabs} value={get("status")} onChange={(value) => update({ status: value, page: "" })} />
        <div className="flex flex-wrap items-end gap-4">
          <SearchBox label="Search by job title or company" placeholder="For example Designer" defaultValue={get("search")} onSearch={(value) => update({ search: value, page: "" })} />
          <Select label="Sort by" value={get("sort") || "newest"} onChange={(event) => update({ sort: event.target.value === "newest" ? "" : event.target.value, page: "" })} className="w-52">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="applications">Most applications</option>
          </Select>
        </div>
      </div>

      <div className="mt-6 space-y-6" aria-live="polite">
        <Alert tone={notice.type}>{notice.text}</Alert>

        <AsyncList
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={Boolean(data) && data.jobs.length === 0}
          empty={
            <EmptyState
              title="No jobs match"
              text="Try another status or search word."
              action={hasFilters && <Button variant="secondary" onClick={clear}>Clear filters</Button>}
            />
          }
        >
          {data && (
            <>
              <ul className="space-y-4">
                {data.jobs.map((job) => (
                  <JobRow key={job.id} job={job} busy={busy} onRemove={() => setRemoving(job)} onRestore={() => setRestoring(job)} />
                ))}
              </ul>
              <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
            </>
          )}
        </AsyncList>
      </div>

      <ReasonDialog
        open={Boolean(removing)}
        title="Remove this job?"
        message={removing ? "\u201C" + removing.title + "\u201D disappears from search and from every page. Its recruiters are told your reason." : ""}
        label="Reason (the recruiters will read it)"
        confirmLabel="Remove job"
        onConfirm={handleRemove}
        onCancel={() => setRemoving(null)}
      />

      <ConfirmDialog
        open={Boolean(restoring)}
        title="Restore this job?"
        message={restoring ? "\u201C" + restoring.title + "\u201D comes back as a closed job. The recruiter reviews it and reopens it on purpose." : ""}
        confirmLabel="Restore job"
        loading={busy}
        onConfirm={handleRestore}
        onCancel={() => setRestoring(null)}
      />
    </div>
  );
}

export default AdminJobs;