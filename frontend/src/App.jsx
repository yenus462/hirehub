import { Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import AuthLayout from "./layouts/AuthLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import Jobs from "./pages/Jobs";
import JobDetails from "./pages/JobDetails";
import Companies from "./pages/Companies";
import CompanyDetails from "./pages/CompanyDetails";
import SeekerDashboard from "./pages/SeekerDashboard";
import SeekerProfile from "./pages/SeekerProfile";
import SeekerApplications from "./pages/SeekerApplications";
import SeekerApplicationDetails from "./pages/SeekerApplicationDetails";
import SavedJobs from "./pages/SavedJobs";
import RecruiterJobs from "./pages/RecruiterJobs";
import RecruiterJobNew from "./pages/RecruiterJobNew";
import RecruiterJobEdit from "./pages/RecruiterJobEdit";
import RecruiterCompany from "./pages/RecruiterCompany";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import DashboardPlaceholder from "./pages/DashboardPlaceholder";
import DesignPreview from "./pages/DesignPreview";

const SEEKER = ["SEEKER"];
const RECRUITER = ["RECRUITER"];
const ADMIN = ["ADMIN"];

const RECRUITER_LINKS = [
  { to: "/recruiter/jobs", label: "Manage my jobs" },
  { to: "/recruiter/jobs/new", label: "Post a new job" },
  { to: "/recruiter/company", label: "Company profile" },
];

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Login and register: logged-out visitors only, in the split-screen layout */}
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Route>

        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetails />} />
          <Route path="/companies" element={<Companies />} />
          <Route path="/companies/:slug" element={<CompanyDetails />} />

          {/* Development-only page. It does not exist in a production build. */}
          {import.meta.env.DEV && <Route path="/design" element={<DesignPreview />} />}

          <Route element={<ProtectedRoute roles={SEEKER} />}>
            <Route path="/seeker" element={<SeekerDashboard />} />
            <Route path="/seeker/profile" element={<SeekerProfile />} />
            <Route path="/seeker/applications" element={<SeekerApplications />} />
            <Route path="/seeker/applications/:id" element={<SeekerApplicationDetails />} />
            <Route path="/seeker/saved" element={<SavedJobs />} />
          </Route>

          <Route element={<ProtectedRoute roles={RECRUITER} />}>
            <Route path="/recruiter" element={<DashboardPlaceholder title="Recruiter dashboard" links={RECRUITER_LINKS} />} />
            <Route path="/recruiter/company" element={<RecruiterCompany />} />
            <Route path="/recruiter/jobs" element={<RecruiterJobs />} />
            <Route path="/recruiter/jobs/new" element={<RecruiterJobNew />} />
            <Route path="/recruiter/jobs/:id/edit" element={<RecruiterJobEdit />} />
          </Route>

          <Route element={<ProtectedRoute roles={ADMIN} />}>
            <Route path="/admin" element={<DashboardPlaceholder title="Admin dashboard" />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;