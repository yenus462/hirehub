import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchJobs, fetchCategories } from "../services/jobs";
import JobCard from "../components/JobCard";
import PageLoader from "../components/PageLoader";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ButtonLink from "../components/ButtonLink";

// Defined outside the component so the data loads once, not on every render
const loadLatest = () => fetchJobs({ pageSize: 6 });

function Home() {
  usePageTitle("Find your next job");

  const { user } = useAuth();
  const navigate = useNavigate();
  const latest = useFetch(loadLatest);
  const categories = useFetch(fetchCategories);

  const handleSearch = (event) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("search") || "").trim();
    navigate(value ? "/jobs?search=" + encodeURIComponent(value) : "/jobs");
  };

  return (
    <div>
      <section className="bg-gradient-to-b from-brand-50 to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <Badge tone="brand">Recruitment, made simple</Badge>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Find the right job. Hire the right people.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Search open jobs, save the ones you like, and apply in a few clicks. Recruiters publish jobs and
            manage candidates in one place.
          </p>

          <form onSubmit={handleSearch} className="mx-auto mt-8 flex max-w-xl gap-3">
            <label htmlFor="home-search" className="sr-only">
              Search jobs
            </label>
            <input
              id="home-search"
              name="search"
              type="search"
              maxLength={100}
              placeholder="Job title, company, skill or city"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600"
            />
            <Button type="submit" size="lg">
              Search
            </Button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6" aria-labelledby="categories-title">
        <h2 id="categories-title" className="text-2xl font-bold text-slate-900">
          Browse by category
        </h2>
        {categories.error && <p className="mt-3 text-sm text-red-700">{categories.error}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          {(categories.data || []).map((category) => (
            <Link
              key={category.id}
              to={"/jobs?categoryId=" + category.id}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6" aria-labelledby="latest-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="latest-title" className="text-2xl font-bold text-slate-900">
              Latest jobs
            </h2>
            <p className="mt-1 text-slate-600">Fresh openings from companies on HireHub.</p>
          </div>
          <Link to="/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
            View all jobs &rarr;
          </Link>
        </div>

        <div className="mt-6">
          {latest.loading && <PageLoader text="Loading jobs..." />}
          {latest.error && <ErrorState message={latest.error} onRetry={latest.reload} />}
          {latest.data && latest.data.jobs.length === 0 && (
            <EmptyState title="No open jobs yet" text="Check back soon, or post the first job if you are a recruiter." />
          )}
          {latest.data && latest.data.jobs.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {latest.data.jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </div>
      </section>

      {(!user || user.role === "RECRUITER") && (
        <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6">
          <div className="rounded-3xl bg-brand-950 px-6 py-12 text-center">
            <h2 className="text-2xl font-extrabold text-white">Hiring? Reach the right candidates.</h2>
            <p className="mx-auto mt-3 max-w-xl text-brand-200">
              Create your company page, publish jobs, and move applicants through your hiring pipeline.
            </p>
            <ButtonLink to={user ? "/recruiter" : "/register"} variant="secondary" size="lg" className="mt-6">
              {user ? "Open your dashboard" : "Start hiring"}
            </ButtonLink>
          </div>
        </section>
      )}
    </div>
  );
}

export default Home;