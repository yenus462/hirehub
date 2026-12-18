import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchMyApplications } from "../services/applications";
import { fetchSavedJobs } from "../services/jobs";
import { fetchRecommendations } from "../services/recommendations";
import { fetchSeekerProfile } from "../services/seeker";
import { MIN_PROFILE_PERCENT } from "../utils/profileRules";
import Alert from "../components/Alert";
import ApplicationCard from "../components/ApplicationCard";
import Avatar from "../components/Avatar";
import ButtonLink from "../components/ButtonLink";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { SkeletonList } from "../components/Skeleton";
import ProgressBar from "../components/ProgressBar";
import RecommendationCard from "../components/RecommendationCard";

// Defined outside the component so the data loads once, not on every render
const loadRecent = () => fetchMyApplications({ pageSize: 3 });
const loadSavedCount = () => fetchSavedJobs({ pageSize: 1 });
const loadTop = () => fetchRecommendations(3);

// One number in the row of tiles. to makes the whole tile a link.
function Tile({ to, label, value, note }) {
  return (
    <Link to={to} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      <p className="text-3xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{label}</p>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
    </Link>
  );
}

function SeekerDashboard() {
  usePageTitle("My dashboard");

  const { user } = useAuth();
  const applications = useFetch(loadRecent);
  const profile = useFetch(fetchSeekerProfile);
  const saved = useFetch(loadSavedCount);
  const top = useFetch(loadTop);

  const counts = applications.data && applications.data.counts;
  const active = counts ? counts.APPLIED + counts.SHORTLISTED + counts.INTERVIEW : null;
  const completeness = profile.data && profile.data.completeness;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar key={(profile.data && profile.data.photoUrl) || "none"} name={user.name} url={profile.data && profile.data.photoUrl} className="h-16 w-16 text-xl" />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Welcome, {user.name}</h1>
          <p className="text-slate-600">Here is where your job search stands.</p>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile to="/seeker/applications" label="Applications" value={counts ? counts.ALL : "-"} note={active === null ? "" : active + " in progress"} />
        <Tile to="/seeker/applications?status=INTERVIEW" label="Interviews" value={counts ? counts.INTERVIEW : "-"} />
        <Tile to="/seeker/saved" label="Saved jobs" value={saved.data ? saved.data.pagination.total : "-"} />
        <Tile to="/seeker/profile" label="Profile strength" value={completeness ? completeness.percent + "%" : "-"} />
      </div>

      {completeness && completeness.percent < 100 && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Complete your profile</h2>
            <ButtonLink to="/seeker/profile" size="sm">
              {completeness.percent < MIN_PROFILE_PERCENT ? "Finish your profile" : "Improve your profile"}
            </ButtonLink>
          </div>
          <div className="mt-3">
            <ProgressBar percent={completeness.percent} label="Profile strength" />
          </div>
          <p className="mt-3 text-sm text-slate-600">
            {completeness.percent < MIN_PROFILE_PERCENT ? "You need at least " + MIN_PROFILE_PERCENT + "% to apply for jobs. " : "Recruiters trust complete profiles. "}
            Still missing: {completeness.missing.join(", ")}.
          </p>
        </section>
      )}

      {profile.error && (
        <div className="mt-6">
          <ErrorState message={profile.error} onRetry={profile.reload} />
        </div>
      )}

      <section className="mt-10" aria-labelledby="top-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="top-title" className="text-xl font-bold text-slate-900">
            Recommended for you
          </h2>
          <Link to="/seeker/recommendations" className="text-sm font-semibold text-brand-700 hover:underline">
            See more &rarr;
          </Link>
        </div>
        <div className="mt-4 space-y-4">
          {top.loading && <SkeletonList count={2} />}
          {top.error && <ErrorState message={top.error} onRetry={top.reload} />}
          {top.data && !top.data.personalised && <Alert tone="info">{top.data.hint}</Alert>}
          {top.data && top.data.recommendations.length === 0 && (
            <EmptyState title="No matching jobs right now" text="Add skills and preferences to your profile." action={<ButtonLink to="/seeker/profile">Edit my profile</ButtonLink>} />
          )}
          {top.data && top.data.recommendations.map((item) => <RecommendationCard key={item.job.id} item={item} />)}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="recent-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="recent-title" className="text-xl font-bold text-slate-900">
            Recent applications
          </h2>
          <Link to="/seeker/applications" className="text-sm font-semibold text-brand-700 hover:underline">
            View all &rarr;
          </Link>
        </div>

        <div className="mt-4">
          {applications.loading && <SkeletonList count={2} />}
          {applications.error && <ErrorState message={applications.error} onRetry={applications.reload} />}
          {applications.data && applications.data.applications.length === 0 && (
            <EmptyState title="You have not applied to any job yet" text="Find a job you like and press Apply." action={<ButtonLink to="/jobs">Browse jobs</ButtonLink>} />
          )}
          {applications.data && applications.data.applications.length > 0 && (
            <ul className="space-y-4">
              {applications.data.applications.map((application) => (
                <li key={application.id}>
                  <ApplicationCard application={application} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

export default SeekerDashboard;