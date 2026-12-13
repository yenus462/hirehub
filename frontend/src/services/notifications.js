import api from "./api";

// params: unread ("true" for unread only), page, pageSize.
// Returns { notifications, unreadCount, pagination }
export async function fetchNotifications(params = {}) {
  const response = await api.get("/notifications", { params });
  return response.data;
}

// Returns { unreadCount }. This is the cheap call the bell makes.
export async function fetchUnreadCount() {
  const response = await api.get("/notifications/unread-count");
  return response.data;
}

// Returns { notification, unreadCount }
export async function markNotificationRead(id) {
  const response = await api.patch("/notifications/" + id + "/read");
  return response.data;
}

// Returns { updated, unreadCount }
export async function markAllNotificationsRead() {
  const response = await api.post("/notifications/read-all");
  return response.data;
}

// Returns { unreadCount }
export async function deleteNotification(id) {
  const response = await api.delete("/notifications/" + id);
  return response.data;
}