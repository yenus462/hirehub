import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

// A hidden message that screen readers read after every page change ("Jobs - HireHub"),
// because a single-page app does not reload the page the way a normal website does.
function RouteAnnouncer() {
  const { pathname } = useLocation();
  const [text, setText] = useState("");

  useEffect(() => {
    // Wait a moment, so the page has set its own title first
    const timer = setTimeout(() => setText(document.title), 150);
    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <div role="status" aria-live="polite" className="sr-only">
      {text}
    </div>
  );
}

export default RouteAnnouncer;