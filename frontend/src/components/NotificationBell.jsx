import { Link } from "react-router-dom";
import { useNotifications } from "../hooks/useNotifications";

// The bell in the navbar, with the number of unread notifications. onNavigate closes the mobile menu.
function NotificationBell({ onNavigate }) {
  const { unreadCount } = useNotifications();
  const label = unreadCount > 0 ? "Notifications, " + unreadCount + " unread" : "Notifications";

  return (
    <Link
      to="/notifications"
      onClick={onNavigate}
      aria-label={label}
      title="Notifications"
      className="relative inline-flex rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-red-600 px-1.5 text-center text-xs font-bold leading-5 text-white"
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}

export default NotificationBell;