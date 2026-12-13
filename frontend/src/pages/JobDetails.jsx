import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchJob, fetchRelatedJobs } from "../services/jobs";
import { TYPE_LABEL, LEVEL_LABEL, WORK_MODE_LABEL } from "../utils/jobLabels";
import { formatSalary, formatDate, timeAgo, deadlineText } from "../utils/format";
import Alert from "../components/Alert";
import ApplyButton from "../components/ApplyButton";
import Badge from "../components/Badge";
import ButtonLink from "../components/ButtonLink";
import CompanyLogo from "../components/CompanyLogo";
import CompanyName from "../components/CompanyName";
import CopyLinkButton from "../components/CopyLinkButton";
import ErrorState from "../components/ErrorState";
import JobCard from "../components/JobCard";
import PageLoader from "../components/PageLoader";
import SaveJobButton from "../components/SaveJobButton";
import NotFound from "./NotFound";

// One labelled fact in the overview box
function Fact({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}

// A heading with a long text. Line breaks typed by the recruiter are kept.
function TextSection({ title, text }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-3 whitespace-pre-line text-slate-700">{text}</p>
    </section>
  );
}

function JobDetails() {
  const { id } = useParams();
  // An address such as /jobs/abc is a 404 without asking the server
  const validId = /^[1-9]\d{0,8}$/.test(id);

  const jobRequest = useCallback(() => (validId ? fetchJob(id) : Promise.resolve(null)), [id, validId]);
  const relatedRequest = useCallback(() => (validId ? fetchRelatedJobs(id) : Promise.resolve([])), [id, validId]);
  const jobState = useFetch(jobRequest);
  const related = useFetch(relatedRequest);
  const job = jobState.data;

  usePageTitle(job ? job.title : "Job details");

  if (!validId) return <NotFound />;
  if (jobState.loading) return <PageLoader text="Loading job..." />;

  if (jobState.error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          message={jobState.error}
          onRetry={jobState.reload}
          actions={
            <ButtonLink to="/jobs" variant="secondary" size="sm">
              Back to jobs
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const website = job.company.website && /^https?:\/\//i.test(job.company.website) ? job.company.website : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; Back to jobs
      </Link>

      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <CompanyLogo name={job.company.name} url={job.company.logoUrl} className="h-16 w-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{job.title}</h1>
            <p className="mt-1 text-slate-600">
              <CompanyName company={job.company} className="font-semibold text-slate-800" /> &middot; {job.location}
            </p>
          </div>
          <SaveJobButton key={String(job.saved)} jobId={job.id} initialSaved={job.saved} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone="brand">{TYPE_LABEL[job.type]}</Badge>
          <Badge>{LEVEL_LABEL[job.level]}</Badge>
          <Badge>{WORK_MODE_LABEL[job.workMode]}</Badge>
          <Badge>{job.category.name}</Badge>
        </div>

        <div className="mt-5 flex flex-wrap items-start gap-3">
          <ApplyButton key={job.id} job={job} />
          <CopyLinkButton />
        </div>
      </header>

      {!job.acceptingApplications && (
        <Alert tone="info" className="mt-6">
          This job is no longer accepting applications.
          {job.status === "CLOSED" ? " The recruiter has closed it." : " The deadline has passed."}
        </Alert>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <TextSection title="About the role" text={job.description} />
          <TextSection title="Responsibilities" text={job.responsibilities} />
          <TextSection title="Requirements" text={job.requirements} />

          {job.skills.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Skills</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <li key={skill.id}>
                    <Badge tone="brand">{skill.name}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Job overview</h2>
            <dl className="mt-4 space-y-4">
              {salary && <Fact label="Salary">{salary}</Fact>}
              <Fact label="Job type">{TYPE_LABEL[job.type]}</Fact>
              <Fact label="Experience">{LEVEL_LABEL[job.level]}</Fact>
              <Fact label="Work mode">{WORK_MODE_LABEL[job.workMode]}</Fact>
              <Fact label="Location">{job.location}</Fact>
              <Fact label="Category">{job.category.name}</Fact>
              <Fact label="Posted">{timeAgo(job.publishedAt)}</Fact>
              <Fact label="Deadline">
                {job.deadline ? formatDate(job.deadline) + " (" + deadlineText(job.deadline) + ")" : "No deadline"}
              </Fact>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">About the company</h2>
            <div className="mt-4 flex items-center gap-3">
              <CompanyLogo name={job.company.name} url={job.company.logoUrl} />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  <CompanyName company={job.company} />
                </p>
                <p className="text-sm text-slate-600">{[job.company.industry, job.company.size].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            {job.company.description && <p className="mt-3 line-clamp-5 text-sm text-slate-600">{job.company.description}</p>}
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">
                Visit website
              </a>
            )}
          </section>
        </aside>
      </div>

      {related.data && related.data.length > 0 && (
        <section className="mt-10" aria-labelledby="related-title">
          <h2 id="related-title" className="text-xl font-bold text-slate-900">
            Similar jobs
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {related.data.map((item) => (
              <JobCard key={item.id} job={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default JobDetails;