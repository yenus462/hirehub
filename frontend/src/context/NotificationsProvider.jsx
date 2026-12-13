import { useCallback, useEffect, useMemo, useState } from "react";
import { NotificationsContext } from "./notificationsContext";
import { useAuth } from "../hooks/useAuth";
import { fetchUnreadCount } from "../services/notifications";

// How often the browser asks the server for the unread count
const POLL_MS = 60 * 1000;

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const userId = user ? user.id : null;

  // The count is stored together with the user it belongs to,
  // so a number from one account is never shown to another account.
  const [stored, setStored] = useState({ userId: null, value: 0 });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return undefined;

    let cancelled = false;

    const load = () => {
      fetchUnreadCount()
        .then((data) => {
          if (!cancelled) setStored({ userId, value: data.unreadCount });
        })
        .catch(() => {
          // The bell is a convenience. If the server is unreachable, the next try may work.
        });
    };

    load();
    const timer = setInterval(load, POLL_MS);

    // Ask again as soon as the person comes back to this tab
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, reloadKey]);

  const unreadCount = userId && stored.userId === userId ? stored.value : 0;

  const setUnreadCount = useCallback((value) => setStored({ userId, value }), [userId]);
  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const value = useMemo(() => ({ unreadCount, setUnreadCount, refresh }), [unreadCount, setUnreadCount, refresh]);

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}