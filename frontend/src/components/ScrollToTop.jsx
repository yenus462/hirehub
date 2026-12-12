import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Scrolls to the top when the visitor opens another page. Only the path counts,
// so changing a filter or a page number on the same page does not make it jump.
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default ScrollToTop;