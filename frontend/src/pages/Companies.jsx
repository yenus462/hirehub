import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchCompanies } from "../services/companies";
import Button from "../components/Button";
import CompanyCard from "../components/CompanyCard";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 12;

function Companies() {
  usePageTitle("Companies");

  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();

  // The request changes only when the address changes
  const request = useCallback(() => {
    const params = new URLSearchParams(queryString);
    const api = { pageSize: PAGE_SIZE };
    for (const key of ["search", "page"]) {
      const value = params.get(key);
      if (value) api[key] = value;
    }
    return fetchCompanies(api);
  }, [queryString]);
  const { data, loading, error, reload } = useFetch(request);

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const search = searchParams.get("search") || "";

  const handleSearch = (event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("search") || "").trim();
    setSearchParams(value ? { search: value } : {});
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div>
      <section className="bg-brand-950 py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="text-3xl font-extrabold text-white">Companies hiring on HireHub</h1>
          <p className="mt-2 text-brand-200">Learn about a company, then see its open jobs.</p>

          <form key={queryString} onSubmit={handleSearch} className="mt-6 flex max-w-2xl gap-3">
            <label htmlFor="company-search" className="sr-only">
              Search companies
            </label>
            <input
              id="company-search"
              name="search"
              type="search"
              maxLength={100}
              defaultValue={search}
              placeholder="Company name, industry or city"
              className="min-w-0 flex-1 rounded-lg border-0 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-2 focus:outline-white"
            />
            <Button type="submit" size="lg">
              Search
            </Button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-live="polite">
        {loading && <PageLoader text="Loading companies..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {data && data.companies.length === 0 && (
          <EmptyState
            title="No companies found"
            text="Try a different word."
            action={
              search && (
                <Button variant="secondary" onClick={() => setSearchParams({})}>
                  Clear search
                </Button>
              )
            }
          />
        )}

        {data && data.companies.length > 0 && (
          <>
            <p className="mb-5 text-sm font-medium text-slate-600">
              {data.pagination.total} {data.pagination.total === 1 ? "company" : "companies"}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.companies.map((company) => (
                <CompanyCard key={company.id} company={company} />
              ))}
            </div>
            <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
          </>
        )}
      </div>
    </div>
  );
}

export default Companies;