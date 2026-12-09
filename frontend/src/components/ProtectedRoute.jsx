import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { homeFor } from "../utils/roles";
import PageLoader from "./PageLoader";

// Locks pages. Use it as a layout route:
//   <Route element={<ProtectedRoute roles={["SEEKER"]} />}> ...pages... </Route>
// - Not logged in: sent to /login, and brought back afterwards
// - Wrong role: sent to that person's own home page
// This only improves the experience. The backend is what really enforces access.
function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;

  return <Outlet />;
}

export default ProtectedRoute;