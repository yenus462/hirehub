import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useListParams } from "../hooks/useListParams";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchAdminCompanies, removeAdminCompanyLogo } from "../services/admin";
import { getErrorMessage } from "../utils/errors";
import { paramsFromQuery } from "../utils/listParams";
import Alert from "../components/Alert";
import AsyncList from "../components/AsyncList";
import Badge from "../components/Badge";
import Button from "../components/Button";
import CompanyLogo from "../components/CompanyLogo";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import Pagination from "../components/Pagination";
import SearchBox from "../components/SearchBox";
import Select from "../components/Select";

const KEYS = ["search", "sort", "page"];
const PAGE_SIZE = 10;

function CompanyRow({ company, busy, onRemoveLogo }) {
  const meta = [company.industry, company.location, company.size].filter(Boolean).join(" · ");

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-wrap items-center gap-4">
        <CompanyLogo key={company.logoUrl || "none"} name={company.name} url={company.logoUrl} className="h-14 w-14 text-lg" />
        <div className="min-w-0 flex-1">
          <Link to={"/companies/" + company.slug} className="truncate text-lg font-bold text-slate-900 hover:text-brand-700 hover:underline">
            {company.name}
          </Link>
          <p className="truncate text-sm text-slate-600">{meta || "No details added"}</p>
        </div>
        {company.logoUrl && (
          <Button size="sm" variant="secondary" onClick={onRemoveLogo} disabled={busy}>
            Remove logo
          </Button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <Badge tone="success">{company.jobs.OPEN} open</Badge>
        <Badge>{company.jobs.total} jobs in total</Badge>
        {company.jobs.REMOVED > 0 && <Badge tone="danger">{company.jobs.REMOVED} removed</Badge>}
        <Badge tone="brand">{company.recruiterCount} {company.recruiterCount === 1 ? "recruiter" : "recruiters"}</Badge>
      </div>
    </li>
  );
}

function AdminCompanies() {
  usePageTitle("Companies");

  const { queryString, page, get, update, clear, goToPage } = useListParams();
  const request = useCallback(() => fetchAdminCompanies(paramsFromQuery(queryString, KEYS, PAGE_SIZE)), [queryString]);
  const { data, loading, error, reload } = useFetch(request);

  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  const handleRemoveLogo = async () => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      const result = await removeAdminCompanyLogo(pending.id);
      setNotice({
        type: "success",
        text: result.removed ? "The logo of " + pending.name + " was removed and its recruiters were told." : pending.name + " had no logo any more.",
      });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(false);
      setPending(null);
      reload();
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader icon="building" title="Companies" text="Every company on the platform. Remove a logo that breaks the rules." />

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <SearchBox label="Search by name, industry or city" placeholder="For example Nile" defaultValue={get("search")} onSearch={(value) => update({ search: value, page: "" })} />
        <Select label="Sort by" value={get("sort") || "name"} onChange={(event) => update({ sort: event.target.value === "name" ? "" : event.target.value, page: "" })} className="w-48">
          <option value="name">Name A to Z</option>
          <option value="newest">Newest first</option>
          <option value="jobs">Most jobs</option>
        </Select>
      </div>

      <div className="mt-6 space-y-6" aria-live="polite">
        <Alert tone={notice.type}>{notice.text}</Alert>

        <AsyncList
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={Boolean(data) && data.companies.length === 0}
          empty={
            <EmptyState
              title="No companies match"
              text="Try a different word."
              action={get("search") && <Button variant="secondary" onClick={clear}>Clear search</Button>}
            />
          }
        >
          {data && (
            <>
              <p className="text-sm font-medium text-slate-600">
                {data.pagination.total} {data.pagination.total === 1 ? "company" : "companies"}
              </p>
              <ul className="mt-4 space-y-4">
                {data.companies.map((company) => (
                  <CompanyRow key={company.id} company={company} busy={busy} onRemoveLogo={() => setPending(company)} />
                ))}
              </ul>
              <Pagination page={page} totalPages={data.pagination.totalPages} onChange={goToPage} />
            </>
          )}
        </AsyncList>
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title="Remove this logo?"
        message={pending ? "The logo of " + pending.name + " is deleted and its recruiters are told. They can upload a new one." : ""}
        confirmLabel="Remove logo"
        danger
        loading={busy}
        onConfirm={handleRemoveLogo}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

export default AdminCompanies;