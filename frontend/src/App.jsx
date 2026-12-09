import { Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import DesignPreview from "./pages/DesignPreview";

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        {/* Only exists when running "npm run dev" */}
        {import.meta.env.DEV && <Route path="/design" element={<DesignPreview />} />}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;