import { useEffect, useState } from "react";

// A red bar at the top while the computer has no internet connection
function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (online) return null;

  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[90] bg-red-600 px-4 py-2 text-center text-sm font-semibold text-white">
      You are offline. Some things will not work until you are connected again.
    </div>
  );
}

export default OfflineBanner;