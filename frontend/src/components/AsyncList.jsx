import PageLoader from "./PageLoader";
import ErrorState from "./ErrorState";

// Shows the loading state, the error state, the empty state, or the content, in that order.
// Usage: <AsyncList loading error onRetry isEmpty empty={<EmptyState ... />}>{data && (...)}</AsyncList>
function AsyncList({ loading, error, onRetry, isEmpty, empty, children }) {
  if (loading) return <PageLoader text="Loading..." />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (isEmpty) return empty;
  return children;
}

export default AsyncList;