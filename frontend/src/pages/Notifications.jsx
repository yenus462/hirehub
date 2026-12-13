import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useNotifications } from "../hooks/useNotifications";
import { usePageTitle } from "../hooks/usePageTitle";
import { deleteNotification, fetchNotifications, markAllNotificationsRead, markNotificationRead } from "../services/notifications";
import { getErrorMessage } from "../utils/errors";
import { cx } from "../utils/cx";
import Alert from "../components/Alert";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import NotificationItem from "../components/NotificationItem";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 10;

function Notifications() {
  usePageTitle("Notifications");

  const [searchParams, setSearchParams] = useSearchParams();
  const unreadOnly = searchParams.get("unread") === "true";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const { setUnreadCount } = useNotifications();

  // Loading the list also tells the bell the true number
  const request = useCallback(async () => {
    const params = { pageSize: PAGE_SIZE, page };
    if (unreadOnly) params.unread = "true";
    const result = await fetchNotifications(params);
    setUnreadCount(result.unreadCount);
    return result;
  }, [page, unreadOnly, setUnreadCount]);
  const { data, loading, error, reload } = useFetch(request);

  const [busyId, setBusyId] = useState(null);
  const [busyAll, setBusyAll] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const showTab = (unread) => setSearchParams(unread ? { unread: "true" } : {});

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Runs one change, shows a problem if there is one, and loads the list again
  const run = async (id, action, successText) => {
    setBusyId(id);
    setNotice({ type: "success", text: "" });
    try {
      const result = await action();
      setUnreadCount(result.unreadCount);
      if (successText) setNotice({ type: "success", text: successText });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusyId(null);
      reload();
    }
  };

  const handleRead = (item) => run(item.id, () => markNotificationRead(item.id), "");
  const handleDelete = (item) => run(item.id, () => deleteNotification(item.id), "Notification deleted.");

  // Clicking "View" marks the notification read while the page changes. A failure is not shown,
  // because the person has already moved on; the next count refresh corrects the bell.
  const handleOpen = (item) => {
    if (item.read) return;
    markNotificationRead(item.id)
      .then((result) => setUnreadCount(result.unreadCount))
      .catch(() => {
        // Nothing to do: the bell refreshes itself within a minute
      });
  };

  const handleReadAll = async () => {
    setBusyAll(true);
    setNotice({ type: "success", text: "" });
    try {
      const result = await markAllNotificationsRead();
      setUnreadCount(result.unreadCount);
      setNotice({ type: "success", text: result.updated === 1 ? "1 notification marked as read." : result.updated + " notifications marked as read." });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusyAll(false);
      reload();
    }
  };

  const unreadTotal = data ? data.unreadCount : 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-slate-600">Updates about your applications, jobs and account.</p>
        </div>
        {unreadTotal > 0 && (
          <Button variant="secondary" onClick={handleReadAll} loading={busyAll}>
            Mark all as read ({unreadTotal})
          </Button>
        )}
      </div>

      <div className="mt-6 flex gap-2" role="group" aria-label="Show notifications">
        {[
          { label: "All", unread: false },
          { label: "Unread" + (data ? " (" + unreadTotal + ")" : ""), unread: true },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            aria-pressed={unreadOnly === tab.unread}
            onClick={() => showTab(tab.unread)}
            className={cx(
              "rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
              unreadOnly === tab.unread ? "bg-brand-600 text-white" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4" aria-live="polite">
        <Alert tone={notice.type}>{notice.text}</Alert>

        {loading && <PageLoader text="Loading notifications..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {data && data.notifications.length === 0 && page > 1 && (
          <EmptyState title="No notifications on this page" action={<Button onClick={() => goToPage(1)}>Go to the first page</Button>} />
        )}

        {data && data.notifications.length === 0 && page === 1 && (
          <EmptyState
            title={unreadOnly ? "You have no unread notifications" : "You have no notifications yet"}
            text={unreadOnly ? "Everything is read. Nice." : "When something happens to your applications or jobs, it shows up here."}
            action={
              unreadOnly && (
                <Button variant="secondary" onClick={() => showTab(false)}>
                  Show all notifications
                </Button>
              )
            }
          />
        )}

        {data && data.notifications.length > 0 && (
          <>
            <ul className="space-y-4">
              {data.notifications.map((item) => (
                <li key={item.id}>
                  <NotificationItem item={item} busy={busyId === item.id} onRead={handleRead} onDelete={handleDelete} onOpen={handleOpen} />
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
          </>
        )}
      </div>
    </div>
  );
}

export default Notifications;