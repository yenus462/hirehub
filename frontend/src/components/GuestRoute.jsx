import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { homeFor } from "../utils/roles";
import PageLoader from "./PageLoader";

// For pages only logged-out visitors need (login, register).
// A logged-in person is sent to their own home page instead.
function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  return <Outlet />;
}

export default GuestRoute;