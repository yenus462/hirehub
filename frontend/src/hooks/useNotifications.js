import { useContext } from "react";
import { NotificationsContext } from "../context/notificationsContext";

// Usage in any component:  const { unreadCount, setUnreadCount, refresh } = useNotifications();
export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error("useNotifications must be used inside <NotificationsProvider>.");
  return context;
}