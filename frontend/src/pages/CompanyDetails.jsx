import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchCompany } from "../services/companies";
import { fetchJobs } from "../services/jobs";
import Badge from "../components/Badge";
import ButtonLink from "../components/ButtonLink";
import CompanyLogo from "../components/CompanyLogo";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import JobCard from "../components/JobCard";
import PageLoader from "../components/PageLoader";
import NotFound from "./NotFound";

const JOBS_SHOWN = 20;

function CompanyDetails() {
  const { slug } = useParams();
  // An address such as /companies/Bad! is a 404 without asking the server
  const validSlug = /^[a-zA-Z0-9-]{1,120}$/.test(slug);

  const companyRequest = useCallback(() => (validSlug ? fetchCompany(slug) : Promise.resolve(null)), [slug, validSlug]);
  const jobsRequest = useCallback(() => (validSlug ? fetchJobs({ company: slug, pageSize: JOBS_SHOWN }) : Promise.resolve(null)), [slug, validSlug]);
  const companyState = useFetch(companyRequest);
  const jobsState = useFetch(jobsRequest);
  const company = companyState.data;

  usePageTitle(company ? company.name : "Company");

  if (!validSlug) return <NotFound />;
  if (companyState.loading) return <PageLoader text="Loading company..." />;

  if (companyState.error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          message={companyState.error}
          onRetry={companyState.reload}
          actions={
            <ButtonLink to="/companies" variant="secondary" size="sm">
              All companies
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const website = company.website && /^https?:\/\//i.test(company.website) ? company.website : null;
  const meta = [company.industry, company.location, company.size].filter(Boolean);
  const jobs = jobsState.data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link to="/companies" className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; All companies
      </Link>

      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start gap-5">
          <CompanyLogo name={company.name} url={company.logoUrl} className="h-20 w-20 text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{company.name}</h1>
            {meta.length > 0 && <p className="mt-1 text-slate-600">{meta.join(" · ")}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Badge tone="brand">
                {company.openJobsCount} open {company.openJobsCount === 1 ? "job" : "jobs"}
              </Badge>
              {website && (
                <a href={website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">
                  Visit website
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {company.description && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">About {company.name}</h2>
          <p className="mt-3 whitespace-pre-line text-slate-700">{company.description}</p>
        </section>
      )}

      <section className="mt-8" aria-labelledby="open-jobs-title">
        <h2 id="open-jobs-title" className="text-xl font-bold text-slate-900">
          Open positions
        </h2>

        <div className="mt-4">
          {jobsState.loading && <PageLoader text="Loading jobs..." />}
          {jobsState.error && <ErrorState message={jobsState.error} onRetry={jobsState.reload} />}
          {jobs && jobs.jobs.length === 0 && <EmptyState title="No open positions right now" text="Check back soon." />}
          {jobs && jobs.jobs.length > 0 && (
            <>
              <div className="space-y-4">
                {jobs.jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
              {jobs.pagination.total > JOBS_SHOWN && (
                <p className="mt-5 text-sm text-slate-600">
                  Showing {JOBS_SHOWN} of {jobs.pagination.total}.{" "}
                  <Link to={"/jobs?company=" + company.slug} className="font-semibold text-brand-700 hover:underline">
                    See all jobs from this company
                  </Link>
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default CompanyDetails;