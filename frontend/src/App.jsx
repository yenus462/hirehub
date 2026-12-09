import { Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import DashboardPlaceholder from "./pages/DashboardPlaceholder";
import DesignPreview from "./pages/DesignPreview";
import DevAuth from "./pages/DevAuth";

const SEEKER = ["SEEKER"];
const RECRUITER = ["RECRUITER"];
const ADMIN = ["ADMIN"];

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />

        {/* Development-only pages. They do not exist in a production build. */}
        {import.meta.env.DEV && <Route path="/design" element={<DesignPreview />} />}
        {import.meta.env.DEV && <Route path="/dev/auth" element={<DevAuth />} />}

        <Route element={<ProtectedRoute roles={SEEKER} />}>
          <Route path="/seeker" element={<DashboardPlaceholder title="Job seeker dashboard" />} />
        </Route>
        <Route element={<ProtectedRoute roles={RECRUITER} />}>
          <Route path="/recruiter" element={<DashboardPlaceholder title="Recruiter dashboard" />} />
        </Route>
        <Route element={<ProtectedRoute roles={ADMIN} />}>
          <Route path="/admin" element={<DashboardPlaceholder title="Admin dashboard" />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;