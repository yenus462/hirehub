import { Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import AuthLayout from "./layouts/AuthLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import Jobs from "./pages/Jobs";
import JobDetails from "./pages/JobDetails";
import Companies from "./pages/Companies";
import CompanyDetails from "./pages/CompanyDetails";
import Notifications from "./pages/Notifications";
import SeekerDashboard from "./pages/SeekerDashboard";
import SeekerProfile from "./pages/SeekerProfile";
import SeekerRecommendations from "./pages/SeekerRecommendations";
import SeekerApplications from "./pages/SeekerApplications";
import SeekerApplicationDetails from "./pages/SeekerApplicationDetails";
import SavedJobs from "./pages/SavedJobs";
import RecruiterDashboard from "./pages/RecruiterDashboard";
import RecruiterJobs from "./pages/RecruiterJobs";
import RecruiterJobNew from "./pages/RecruiterJobNew";
import RecruiterJobEdit from "./pages/RecruiterJobEdit";
import RecruiterApplicants from "./pages/RecruiterApplicants";
import RecruiterApplicantDetails from "./pages/RecruiterApplicantDetails";
import RecruiterCompany from "./pages/RecruiterCompany";
import AdminOverview from "./pages/AdminOverview";
import AdminUsers from "./pages/AdminUsers";
import AdminCompanies from "./pages/AdminCompanies";
import AdminJobs from "./pages/AdminJobs";
import AdminCategories from "./pages/AdminCategories";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import DesignPreview from "./pages/DesignPreview";

const SEEKER = ["SEEKER"];
const RECRUITER = ["RECRUITER"];
const ADMIN = ["ADMIN"];

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Route>

        {/* Every dashboard uses the sidebar layout */}
        <Route element={<ProtectedRoute roles={ADMIN} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin" element={<AdminOverview />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/companies" element={<AdminCompanies />} />
            <Route path="/admin/jobs" element={<AdminJobs />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={SEEKER} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/seeker" element={<SeekerDashboard />} />
            <Route path="/seeker/recommendations" element={<SeekerRecommendations />} />
            <Route path="/seeker/profile" element={<SeekerProfile />} />
            <Route path="/seeker/applications" element={<SeekerApplications />} />
            <Route path="/seeker/applications/:id" element={<SeekerApplicationDetails />} />
            <Route path="/seeker/saved" element={<SavedJobs />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={RECRUITER} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/recruiter" element={<RecruiterDashboard />} />
            <Route path="/recruiter/company" element={<RecruiterCompany />} />
            <Route path="/recruiter/jobs" element={<RecruiterJobs />} />
            <Route path="/recruiter/jobs/new" element={<RecruiterJobNew />} />
            <Route path="/recruiter/jobs/:id/edit" element={<RecruiterJobEdit />} />
            <Route path="/recruiter/jobs/:id/applicants" element={<RecruiterApplicants />} />
            <Route path="/recruiter/applications/:id" element={<RecruiterApplicantDetails />} />
          </Route>
        </Route>

        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetails />} />
          <Route path="/companies" element={<Companies />} />
          <Route path="/companies/:slug" element={<CompanyDetails />} />

          {import.meta.env.DEV && <Route path="/design" element={<DesignPreview />} />}

          <Route element={<ProtectedRoute />}>
            <Route path="/notifications" element={<Notifications />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;