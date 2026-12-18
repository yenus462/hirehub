import ErrorState from "./ErrorState";
import { SkeletonList } from "./Skeleton";

// Shows the loading skeletons, the error state, the empty state, or the content, in that order.
function AsyncList({ loading, error, onRetry, isEmpty, empty, children }) {
  if (loading) return <SkeletonList />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (isEmpty) return empty;
  return children;
}

export default AsyncList;