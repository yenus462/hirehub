import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchRecommendations } from "../services/recommendations";
import AsyncList from "../components/AsyncList";
import ButtonLink from "../components/ButtonLink";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import RecommendationCard from "../components/RecommendationCard";
import Alert from "../components/Alert";

const load = () => fetchRecommendations(12);

function SeekerRecommendations() {
  usePageTitle("Recommended jobs");
  const { data, loading, error, reload } = useFetch(load);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageHeader
        icon="sparkles"
        title="Recommended for you"
        text="Open jobs ranked by your skills, preferences and location."
        actions={
          <ButtonLink to="/seeker/profile" variant="secondary">
            Improve my matches
          </ButtonLink>
        }
      />

      <div className="mt-6 space-y-6">
        {data && !data.personalised && <Alert tone="info">{data.hint}</Alert>}

        <AsyncList
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={Boolean(data) && data.recommendations.length === 0}
          empty={
            <EmptyState
              title="No matching jobs right now"
              text="Add more skills or widen your preferred location, or browse every open job."
              action={<ButtonLink to="/jobs">Browse jobs</ButtonLink>}
            />
          }
        >
          {data && (
            <ul className="space-y-5">
              {data.recommendations.map((item) => (
                <li key={item.job.id}>
                  <RecommendationCard item={item} />
                </li>
              ))}
            </ul>
          )}
        </AsyncList>
      </div>
    </div>
  );
}

export default SeekerRecommendations;