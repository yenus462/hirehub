import { useCallback, useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { useListParams } from "../hooks/useListParams";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchAdminUsers, setAdminUserStatus } from "../services/admin";
import { getErrorMessage } from "../utils/errors";
import { formatDate } from "../utils/format";
import { paramsFromQuery } from "../utils/listParams";
import { ROLE_LABEL } from "../utils/roles";
import Alert from "../components/Alert";
import AsyncList from "../components/AsyncList";
import Avatar from "../components/Avatar";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import FilterTabs from "../components/FilterTabs";
import PageHeader from "../components/PageHeader";
import Pagination from "../components/Pagination";
import SearchBox from "../components/SearchBox";
import Select from "../components/Select";

const KEYS = ["role", "status", "search", "sort", "page"];
const PAGE_SIZE = 10;
const ROLE_TONE = { SEEKER: "neutral", RECRUITER: "brand", ADMIN: "warning" };

// One user with the button that suspends or reactivates them
function UserRow({ user, busy, onSuspend, onReactivate }) {
  const suspended = user.status === "SUSPENDED";

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} className="h-12 w-12 text-base" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-900">{user.name}</p>
          <p className="truncate text-sm text-slate-600">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role]}</Badge>
          <Badge tone={suspended ? "danger" : "success"}>{suspended ? "Suspended" : "Active"}</Badge>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Joined {formatDate(user.createdAt)}
          {user.role === "SEEKER" && " · " + user.applicationCount + (user.applicationCount === 1 ? " application" : " applications")}
          {user.role === "RECRUITER" && " · " + (user.company ? user.company.name : "No company yet") + " · " + user.jobCount + (user.jobCount === 1 ? " job posted" : " jobs posted")}
        </p>

        {user.role !== "ADMIN" &&
          (suspended ? (
            <Button size="sm" onClick={onReactivate} disabled={busy}>
              Reactivate
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={onSuspend} disabled={busy}>
              Suspend
            </Button>
          ))}
      </div>
    </li>
  );
}

function AdminUsers() {
  usePageTitle("Users");

  const { queryString, page, get, update, clear, goToPage } = useListParams();
  const request = useCallback(() => fetchAdminUsers(paramsFromQuery(queryString, KEYS, PAGE_SIZE)), [queryString]);
  const { data, loading, error, reload } = useFetch(request);

  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const hasFilters = Boolean(get("role") || get("status") || get("search"));
  const counts = data ? data.counts : null;

  const changeStatus = async (user, status) => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await setAdminUserStatus(user.id, status);
      setNotice({
        type: "success",
        text: user.name + (status === "SUSPENDED" ? " was suspended and told by notification." : " was reactivated and told by notification."),
      });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(false);
      setPending(null);
      reload();
    }
  };

  const roleTabs = [
    { value: "", label: "All", count: counts ? counts.ALL : undefined },
    { value: "SEEKER", label: "Job seekers", count: counts ? counts.SEEKER : undefined },
    { value: "RECRUITER", label: "Recruiters", count: counts ? counts.RECRUITER : undefined },
    { value: "ADMIN", label: "Admins", count: counts ? counts.ADMIN : undefined },
  ];

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader icon="users" title="Users" text="Everyone on the platform. Suspend accounts that break the rules." />

      <div className="mt-6 space-y-4">
        <FilterTabs label="Filter by role" tabs={roleTabs} value={get("role")} onChange={(value) => update({ role: value, page: "" })} />

        <div className="flex flex-wrap items-end gap-4">
          <SearchBox label="Search by name or email" placeholder="For example Abel" defaultValue={get("search")} onSearch={(value) => update({ search: value, page: "" })} />
          <Select label="Status" value={get("status")} onChange={(event) => update({ status: event.target.value, page: "" })} className="w-40">
            <option value="">All</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended{counts ? " (" + counts.SUSPENDED + ")" : ""}</option>
          </Select>
          <Select label="Sort by" value={get("sort") || "newest"} onChange={(event) => update({ sort: event.target.value === "newest" ? "" : event.target.value, page: "" })} className="w-44">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A to Z</option>
          </Select>
        </div>
      </div>

      <div className="mt-6 space-y-6" aria-live="polite">
        <Alert tone={notice.type}>{notice.text}</Alert>

        <AsyncList
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={Boolean(data) && data.users.length === 0}
          empty={
            <EmptyState
              title="No users match"
              text="Try another role, status or search word."
              action={hasFilters && <Button variant="secondary" onClick={clear}>Clear filters</Button>}
            />
          }
        >
          {data && (
            <>
              <p className="text-sm font-medium text-slate-600">
                {data.pagination.total} {data.pagination.total === 1 ? "user" : "users"}
              </p>
              <ul className="mt-4 space-y-4">
                {data.users.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    busy={busy}
                    onSuspend={() => setPending(user)}
                    onReactivate={() => changeStatus(user, "ACTIVE")}
                  />
                ))}
              </ul>
              <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
            </>
          )}
        </AsyncList>
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title="Suspend this account?"
        message={pending ? pending.name + " will not be able to log in, and their current session stops working. They are told by notification. You can reactivate them at any time." : ""}
        confirmLabel="Suspend"
        danger
        loading={busy}
        onConfirm={() => changeStatus(pending, "SUSPENDED")}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export default AdminUsers;