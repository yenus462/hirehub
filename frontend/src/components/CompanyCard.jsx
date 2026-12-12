import { Link } from "react-router-dom";
import CompanyLogo from "./CompanyLogo";

// One company in a list. The whole card is a link to its page.
function CompanyCard({ company }) {
  const meta = [company.industry, company.location].filter(Boolean).join(" · ");

  return (
    <Link
      to={"/companies/" + company.slug}
      className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200 hover:shadow-md"
    >
      <CompanyLogo name={company.name} url={company.logoUrl} className="h-14 w-14 text-lg" />
      <div className="min-w-0">
        <h3 className="truncate text-lg font-bold text-slate-900">{company.name}</h3>
        {meta && <p className="truncate text-sm text-slate-600">{meta}</p>}
        <p className="mt-2 text-sm font-semibold text-brand-700">
          {company.openJobsCount} open {company.openJobsCount === 1 ? "job" : "jobs"}
        </p>
      </div>
    </Link>
  );
}

export default CompanyCard;