import { Link } from "react-router-dom";
import Badge from "./Badge";
import Button from "./Button";
import { safeInternalPath } from "../utils/links";
import { timeAgo } from "../utils/format";
import { cx } from "../utils/cx";

const TYPE_LABEL = {
  APPLICATION_RECEIVED: "New application",
  APPLICATION_STATUS: "Application",
  JOB_REMOVED: "Job",
  ACCOUNT: "Account",
  SYSTEM: "System",
};

const TYPE_TONE = {
  APPLICATION_RECEIVED: "brand",
  APPLICATION_STATUS: "brand",
  JOB_REMOVED: "warning",
  ACCOUNT: "neutral",
  SYSTEM: "neutral",
};

// One notification. onRead, onDelete and onOpen are called with the notification.
function NotificationItem({ item, busy, onRead, onDelete, onOpen }) {
  const path = safeInternalPath(item.link);

  return (
    <article className={cx("rounded-2xl border p-5 shadow-sm", item.read ? "border-slate-200 bg-white" : "border-brand-200 bg-brand-50/50")}>
      <div className="flex items-start gap-3">
        {!item.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className={cx("text-base text-slate-900", item.read ? "font-semibold" : "font-bold")}>
              {!item.read && <span className="sr-only">Unread: </span>}
              {item.title}
            </h3>
            <Badge tone={TYPE_TONE[item.type] || "neutral"}>{TYPE_LABEL[item.type] || item.type}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-700">{item.message}</p>
          <p className="mt-1 text-xs text-slate-500">{timeAgo(item.createdAt)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 pl-5">
        {path && (
          <Link
            to={path}
            onClick={() => onOpen(item)}
            className="inline-flex items-center rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            View
          </Link>
        )}
        {!item.read && (
          <Button size="sm" variant="secondary" onClick={() => onRead(item)} disabled={busy}>
            Mark as read
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => onDelete(item)} disabled={busy} aria-label={"Delete notification: " + item.title}>
          Delete
        </Button>
      </div>
    </article>
  );
}

export default NotificationItem;