import { Suspense, lazy, useCallback, useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchAdminStats } from "../services/admin";
import { JOB_STATUS_LABEL } from "../utils/jobStatus";
import { ROLE_LABEL } from "../utils/roles";
import { changeText } from "../utils/stats";
import BarList from "../components/BarList";
import ButtonLink from "../components/ButtonLink";
import ErrorState from "../components/ErrorState";
import PageHeader from "../components/PageHeader";
import PageLoader from "../components/PageLoader";
import Panel from "../components/Panel";
import PipelineBars from "../components/PipelineBars";
import Select from "../components/Select";
import StatTile from "../components/StatTile";

// The chart library is large, so it loads only when this page is opened
const PlatformChart = lazy(() => import("../components/PlatformChart"));

function AdminOverview() {
  usePageTitle("Platform overview");

  const [days, setDays] = useState(30);
  const request = useCallback(() => fetchAdminStats(days), [days]);
  const { data: s, loading, error, reload } = useFetch(request);

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        icon="chart"
        title="Platform overview"
        text="How HireHub is doing, from real data."
        actions={
          <Select label="Period" value={days} onChange={(event) => setDays(Number(event.target.value))} className="w-44">
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </Select>
        }
      />

      <div className="mt-8" aria-live="polite">
        {loading && <PageLoader text="Loading statistics..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {s && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatTile
                label="Users"
                value={s.users.total}
                note={s.users.SUSPENDED + " suspended"}
                trend={changeText(s.users.inRange, s.users.previousPeriod)}
                to="/admin/users"
              />
              <StatTile label="Companies" value={s.companies.total} note="Registered on the platform" to="/admin/companies" />
              <StatTile
                label="Open jobs"
                value={s.jobs.OPEN}
                note={s.jobs.total + " jobs in total · " + s.jobs.REMOVED + " removed"}
                to="/admin/jobs"
              />
              <StatTile
                label="Applications"
                value={s.applications.total}
                note={s.applications.inRange + " in the last " + days + " days"}
                trend={changeText(s.applications.inRange, s.applications.previousPeriod)}
              />
            </div>

            <Panel title="Activity" text={"New users and applications per day, last " + days + " days."}>
              {s.users.inRange === 0 && s.applications.inRange === 0 ? (
                <p className="text-sm text-slate-600">No activity in this period yet.</p>
              ) : (
                <Suspense fallback={<PageLoader text="Loading chart..." />}>
                  <PlatformChart data={s.perDay} />
                </Suspense>
              )}
            </Panel>

            <div className="grid gap-6 lg:grid-cols-3">
              <Panel title="People" text="Accounts by role.">
                <BarList
                  items={["SEEKER", "RECRUITER", "ADMIN"].map((role) => ({ key: role, label: ROLE_LABEL[role], value: s.users[role] }))}
                  colorClass="bg-emerald-500"
                />
              </Panel>

              <Panel title="Jobs" text="Every job by its status.">
                <BarList
                  items={["OPEN", "CLOSED", "DRAFT", "REMOVED"].map((status) => ({ key: status, label: JOB_STATUS_LABEL[status], value: s.jobs[status] }))}
                />
              </Panel>

              <Panel title="Hiring pipeline" text="All applications by stage.">
                {s.applications.total === 0 ? (
                  <p className="text-sm text-slate-600">No applications yet.</p>
                ) : (
                  <PipelineBars byStatus={s.applications.byStatus} total={s.applications.total} />
                )}
              </Panel>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title="Top categories" text="Most open jobs.">
                <BarList
                  items={s.topCategories.map((item) => ({ key: item.id, label: item.name, value: item.openJobs, note: item.openJobs === 1 ? "job" : "jobs" }))}
                  empty="No open jobs yet."
                />
              </Panel>
              <Panel title="Top companies" text="Most open jobs.">
                <BarList
                  items={s.topCompanies.map((item) => ({
                    key: item.id,
                    label: item.name,
                    value: item.openJobs,
                    note: item.openJobs === 1 ? "job" : "jobs",
                    to: item.slug ? "/companies/" + item.slug : undefined,
                  }))}
                  colorClass="bg-amber-500"
                  empty="No open jobs yet."
                />
              </Panel>
            </div>

            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/admin/jobs?status=OPEN" variant="secondary">
                Moderate open jobs
              </ButtonLink>
              <ButtonLink to="/admin/users?status=SUSPENDED" variant="secondary">
                See suspended users
              </ButtonLink>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminOverview;