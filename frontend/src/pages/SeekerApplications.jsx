import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchMyApplications, withdrawApplication } from "../services/applications";
import { APPLICATION_TABS } from "../utils/applicationStatus";
import { getErrorMessage } from "../utils/errors";
import { cx } from "../utils/cx";
import Alert from "../components/Alert";
import ApplicationCard from "../components/ApplicationCard";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

function SeekerApplications() {
  usePageTitle("My applications");

  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();

  // The request changes only when the address changes
  const request = useCallback(() => {
    const params = new URLSearchParams(queryString);
    const api = { pageSize: PAGE_SIZE };
    for (const key of ["status", "search", "page"]) {
      const value = params.get(key);
      if (value) api[key] = value;
    }
    return fetchMyApplications(api);
  }, [queryString]);
  const { data, loading, error, reload } = useFetch(request);

  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const status = searchParams.get("status") || "";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const hasFilters = Boolean(status || search);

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

  const handleWithdraw = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await withdrawApplication(pending.id);
      setNotice({ type: "success", text: "Your application for \u201C" + pending.job.title + "\u201D was withdrawn." });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(false);
      setPending(null);
      reload();
    }
  };

  const countFor = (value) => (data ? data.counts[value === "" ? "ALL" : value] : null);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My applications</h1>
      <p className="mt-1 text-slate-600">Follow every application from the first click to the final answer.</p>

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

      <form key={queryString} onSubmit={handleSearch} className="mt-5 flex gap-3">
        <label htmlFor="applications-search" className="sr-only">
          Search applications
        </label>
        <input
          id="applications-search"
          name="search"
          type="search"
          maxLength={100}
          defaultValue={search}
          placeholder="Search by job title or company"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600"
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <div className="mt-6 space-y-6" aria-live="polite">
        <Alert tone={notice.type}>{notice.text}</Alert>

        {loading && <PageLoader text="Loading your applications..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {data && data.applications.length === 0 && page > 1 && (
          <EmptyState title="No applications on this page" action={<Button onClick={() => goToPage(1)}>Go to the first page</Button>} />
        )}

        {data && data.applications.length === 0 && page === 1 && (
          <EmptyState
            title={hasFilters ? "No applications match" : "You have not applied to any job yet"}
            text={hasFilters ? "Try another status or search word." : "Find a job you like and press Apply. Your applications will show up here."}
            action={
              hasFilters ? (
                <Button variant="secondary" onClick={() => setSearchParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              ) : (
                <ButtonLink to="/jobs">Browse jobs</ButtonLink>
              )
            }
          />
        )}

        {data && data.applications.length > 0 && (
          <>
            <ul className="space-y-4">
              {data.applications.map((application) => (
                <li key={application.id}>
                  <ApplicationCard application={application} onWithdraw={() => setPending(application)} />
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title="Withdraw this application?"
        message={pending ? "The recruiter will be told you withdrew from \u201C" + pending.job.title + "\u201D." : ""}
        confirmLabel="Withdraw"
        danger
        loading={busy}
        onConfirm={handleWithdraw}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export default SeekerApplications;