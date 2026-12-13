import { Suspense, lazy, useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchRecruiterAnalytics } from "../services/analytics";
import { JOB_STATUS_LABEL, JOB_STATUS_TONE } from "../utils/jobStatus";
import { CLOSING_SOON_DAYS, WAITING_DAYS, changeText, percentText } from "../utils/stats";
import Badge from "../components/Badge";
import ButtonLink from "../components/ButtonLink";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import PageLoader from "../components/PageLoader";
import PipelineBars from "../components/PipelineBars";
import Select from "../components/Select";
import StatTile from "../components/StatTile";

// The chart library is large, so it loads only when this page is opened
const DailyChart = lazy(() => import("../components/DailyChart"));

// A white card with a heading
function Card({ title, text, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {text && <p className="mt-1 text-sm text-slate-600">{text}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function RecruiterDashboard() {
  usePageTitle("Recruiter dashboard");

  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const request = useCallback(() => fetchRecruiterAnalytics(days), [days]);
  const { data: a, loading, error, reload } = useFetch(request);

  // The things that need the recruiter's attention
  const attention = [];
  if (a && a.attention.waitingForReview > 0) {
    const n = a.attention.waitingForReview;
    attention.push({
      key: "waiting",
      text: n + (n === 1 ? " application has" : " applications have") + " waited more than " + WAITING_DAYS + " days for a review.",
      to: "/recruiter/jobs",
      label: "Open my jobs",
    });
  }
  if (a && a.attention.jobsClosingSoon > 0) {
    const n = a.attention.jobsClosingSoon;
    attention.push({
      key: "closing",
      text: n + (n === 1 ? " open job closes" : " open jobs close") + " within " + CLOSING_SOON_DAYS + " days.",
      to: "/recruiter/jobs?status=OPEN",
      label: "See open jobs",
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Welcome, {user.name}</h1>
          <p className="mt-1 text-slate-600">Your hiring at a glance.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Period" value={days} onChange={(event) => setDays(Number(event.target.value))} className="w-44">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </Select>
          <ButtonLink to="/recruiter/jobs/new">Post a job</ButtonLink>
        </div>
      </div>

      <div className="mt-8" aria-live="polite">
        {loading && <PageLoader text="Loading your dashboard..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {a && !a.hasCompany && (
          <EmptyState
            title="Create your company profile first"
            text="Jobs and applicants belong to a company. Add your company details to start hiring."
            action={<ButtonLink to="/recruiter/company">Create company profile</ButtonLink>}
          />
        )}

        {a && a.hasCompany && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile
                label="Open jobs"
                value={a.jobs.OPEN}
                note={a.jobs.total + " jobs · " + a.jobs.DRAFT + " drafts · " + a.jobs.CLOSED + " closed"}
                to="/recruiter/jobs"
              />
              <StatTile
                label={"New applications (" + days + " days)"}
                value={a.applications.inRange}
                trend={changeText(a.applications.inRange, a.applications.previousPeriod)}
              />
              <StatTile label="In progress" value={a.applications.active} note={a.applications.total + " received in total"} />
              <StatTile
                label="Hire rate"
                value={percentText(a.applications.hireRate)}
                note={a.applications.byStatus.HIRED + " hired · " + percentText(a.applications.progressRate) + " reached the shortlist or further"}
              />
            </div>

            <Card title="Needs your attention">
              {attention.length === 0 ? (
                <p className="text-sm font-medium text-emerald-700">You are all caught up. Nothing is waiting.</p>
              ) : (
                <ul className="space-y-3">
                  {attention.map((item) => (
                    <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3">
                      <span className="text-sm font-medium text-amber-900">{item.text}</span>
                      <Link to={item.to} className="text-sm font-semibold text-brand-700 hover:underline">
                        {item.label} &rarr;
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Applications per day" text={a.applications.inRange + " received in the last " + days + " days."}>
              {a.applications.inRange === 0 ? (
                <p className="text-sm text-slate-600">No applications in this period yet. Publish a job and share its link.</p>
              ) : (
                <Suspense fallback={<PageLoader text="Loading chart..." />}>
                  <DailyChart data={a.perDay} />
                </Suspense>
              )}
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Where your candidates are" text="All applications by their current stage.">
                {a.applications.total === 0 ? (
                  <p className="text-sm text-slate-600">No applications yet.</p>
                ) : (
                  <PipelineBars byStatus={a.applications.byStatus} total={a.applications.total} />
                )}
              </Card>

              <Card title="Top jobs" text="The jobs with the most applications.">
                {a.topJobs.length === 0 ? (
                  <p className="text-sm text-slate-600">No job has received an application yet.</p>
                ) : (
                  <ul className="space-y-4">
                    {a.topJobs.map((job) => (
                      <li key={job.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={"/recruiter/jobs/" + job.id + "/applicants"} className="font-semibold text-slate-900 hover:text-brand-700 hover:underline">
                            {job.title}
                          </Link>
                          <Badge tone={JOB_STATUS_TONE[job.status]}>{JOB_STATUS_LABEL[job.status]}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
                          {job.applications} {job.applications === 1 ? "application" : "applications"} · {job.waiting} waiting · {job.progressed} shortlisted or further · {job.hired} hired
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/recruiter/jobs" variant="secondary">
                Manage my jobs
              </ButtonLink>
              <ButtonLink to="/recruiter/company" variant="secondary">
                Company profile
              </ButtonLink>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default RecruiterDashboard;