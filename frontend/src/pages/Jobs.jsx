import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchJobs, fetchCategories } from "../services/jobs";
import { SORT_OPTIONS } from "../utils/jobLabels";
import { cx } from "../utils/cx";
import JobCard from "../components/JobCard";
import JobFilters from "../components/JobFilters";
import Pagination from "../components/Pagination";
import PageLoader from "../components/PageLoader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import Button from "../components/Button";
import Select from "../components/Select";

const PAGE_SIZE = 10;
const API_KEYS = ["search", "categoryId", "type", "level", "workMode", "location", "salaryMin", "postedWithin", "company", "sort", "page", "pageSize"];

// Turns the address-bar values into the parameters the API expects. Empty values are left out.
function toApiParams(params) {
  const api = { pageSize: PAGE_SIZE };
  for (const key of API_KEYS) {
    const value = params.get(key);
    if (value) api[key] = value;
  }
  return api;
}

function Jobs() {
  usePageTitle("Browse jobs");

  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const [showFilters, setShowFilters] = useState(false);

  // The request changes only when the address changes
  const request = useCallback(() => fetchJobs(toApiParams(new URLSearchParams(queryString))), [queryString]);
  const jobs = useFetch(request);
  const categories = useFetch(fetchCategories);

  const page = Number(searchParams.get("page")) || 1;
  const hasFilters = Array.from(searchParams.keys()).some((key) => key !== "page");
  const clearAll = () => setSearchParams(new URLSearchParams());

  // New filters replace the old ones, but the search words and the sort order stay
  const applyFilters = (filters) => {
    const next = new URLSearchParams(filters);
    for (const key of ["search", "sort"]) {
      const value = searchParams.get(key);
      if (value) next.set(key, value);
    }
    setSearchParams(next);
    setShowFilters(false);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("search") || "").trim();
    const next = new URLSearchParams(searchParams);
    if (value) next.set("search", value);
    else next.delete("search");
    next.delete("page");
    setSearchParams(next);
  };

  const handleSort = (event) => {
    const next = new URLSearchParams(searchParams);
    next.set("sort", event.target.value);
    next.delete("page");
    setSearchParams(next);
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const data = jobs.data;

  return (
    <div>
      <section className="bg-brand-950 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="text-3xl font-extrabold text-white">Find your next job</h1>
          <p className="mt-2 text-brand-200">Search by title, company, skill or city, then narrow it down.</p>

          <form key={queryString} onSubmit={handleSearch} className="mt-6 flex max-w-2xl gap-3">
            <label htmlFor="job-search" className="sr-only">
              Search jobs
            </label>
            <input
              id="job-search"
              name="search"
              type="search"
              maxLength={100}
              defaultValue={searchParams.get("search") || ""}
              placeholder="Job title, company, skill or city"
              className="min-w-0 flex-1 rounded-lg border-0 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-2 focus:outline-white"
            />
            <Button type="submit" size="lg">
              Search
            </Button>
          </form>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[18rem_1fr]">
        <aside>
          <div className="lg:hidden">
            <Button variant="secondary" fullWidth onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}>
              {showFilters ? "Hide filters" : "Show filters"}
            </Button>
          </div>

          <div className={cx("mt-4 lg:sticky lg:top-24 lg:mt-0 lg:block", showFilters ? "block" : "hidden")}>
            <JobFilters key={queryString} params={searchParams} categories={categories.data || []} onApply={applyFilters} onClear={clearAll} />
          </div>
        </aside>

        <section aria-live="polite">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <p className="text-sm font-medium text-slate-600">
              {data ? data.pagination.total + (data.pagination.total === 1 ? " job found" : " jobs found") : "Searching..."}
            </p>
            <Select label="Sort by" value={searchParams.get("sort") || "newest"} onChange={handleSort} className="w-48">
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          {jobs.loading && <PageLoader text="Loading jobs..." />}

          {jobs.error && (
            <ErrorState
              message={jobs.error}
              onRetry={jobs.reload}
              actions={
                hasFilters && (
                  <Button variant="secondary" size="sm" onClick={clearAll}>
                    Clear filters
                  </Button>
                )
              }
            />
          )}

          {data && data.jobs.length === 0 && (
            <EmptyState
              title="No jobs match your search"
              text="Try fewer filters, a different word, or a wider location."
              action={
                hasFilters && (
                  <Button onClick={clearAll} variant="secondary">
                    Clear all filters
                  </Button>
                )
              }
            />
          )}

          {data && data.jobs.length > 0 && (
            <>
              <div className="space-y-4">
                {data.jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
              <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default Jobs;