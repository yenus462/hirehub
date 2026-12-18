import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { getHomeUrl } from "../utils/roles";
import ButtonLink from "../components/ButtonLink";
import CompanyLogo from "../components/CompanyLogo";
import Icon from "../components/Icon";
import { Skeleton } from "../components/Skeleton";

// Everything the page needs, from endpoints that already exist. A failure of any part simply hides that part.
async function loadHome() {
  const [jobs, companies, categories] = await Promise.all([
    api.get("/jobs", { params: { pageSize: 1 } }).then((r) => r.data.pagination.total).catch(() => null),
    api.get("/companies", { params: { pageSize: 6 } }).then((r) => r.data).catch(() => null),
    api.get("/categories").then((r) => r.data.categories).catch(() => null),
  ]);
  return { jobs, companies, categories };
}

// A friendly illustration made of simple shapes (no image file needed)
function HeroArt() {
  return (
    <svg viewBox="0 0 400 320" className="h-auto w-full max-w-md" role="img" aria-label="A job card, a profile and a checkmark">
      <rect x="40" y="40" width="240" height="150" rx="20" fill="white" opacity="0.95" />
      <rect x="62" y="64" width="44" height="44" rx="12" fill="#2a56cc" />
      <rect x="120" y="66" width="120" height="10" rx="5" fill="#cbd5e1" />
      <rect x="120" y="86" width="80" height="8" rx="4" fill="#e2e8f0" />
      <rect x="62" y="128" width="190" height="8" rx="4" fill="#e2e8f0" />
      <rect x="62" y="146" width="150" height="8" rx="4" fill="#e2e8f0" />
      <rect x="62" y="164" width="64" height="14" rx="7" fill="#dbe5ff" />
      <rect x="140" y="164" width="64" height="14" rx="7" fill="#d1fae5" />
      <rect x="170" y="150" width="190" height="130" rx="20" fill="#1e3a8a" opacity="0.92" />
      <circle cx="215" cy="190" r="22" fill="#93b4ff" />
      <rect x="248" y="178" width="90" height="10" rx="5" fill="#93b4ff" />
      <rect x="248" y="198" width="60" height="8" rx="4" fill="#5b82e6" />
      <rect x="192" y="232" width="146" height="10" rx="5" fill="#2a56cc" />
      <rect x="192" y="232" width="104" height="10" rx="5" fill="#34d399" />
      <circle cx="318" cy="62" r="26" fill="#34d399" />
      <path d="M306 62l8 8 14-16" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Stat({ icon, value, label }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
        <Icon name={icon} size={24} />
      </span>
      <div>
        <p className="text-2xl font-extrabold text-slate-900">{value === null ? <Skeleton className="h-7 w-12" /> : value}</p>
        <p className="text-sm text-slate-600">{label}</p>
      </div>
    </div>
  );
}

function Home() {
  usePageTitle("Find your next job");

  const navigate = useNavigate();
  const { user } = useAuth();
  const { data } = useFetch(loadHome);

  const handleSearch = (event) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("search") || "").trim();
    navigate(text ? "/jobs?search=" + encodeURIComponent(text) : "/jobs");
  };

  const companies = data && data.companies ? data.companies.companies : [];
  const companyTotal = data && data.companies ? data.companies.pagination.total : null;
  const categories = data && data.categories ? data.categories : [];

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold">
              <Icon name="sparkles" size={16} /> Hiring made simple
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">Find the job that fits you. Hire the people who fit you.</h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">Search real openings, apply in a minute, and follow every step of your application.</p>

            <form onSubmit={handleSearch} role="search" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
              <label htmlFor="home-search" className="sr-only">
                Search jobs
              </label>
              <input
                id="home-search"
                name="search"
                type="search"
                maxLength={100}
                placeholder="Job title, skill or company"
                className="min-w-0 flex-1 rounded-xl border-0 bg-white px-4 py-3.5 text-base text-slate-900 shadow-lg placeholder:text-slate-500 focus:outline-2 focus:outline-offset-2 focus:outline-white"
              />
              <button type="submit" className="rounded-xl bg-amber-400 px-6 py-3.5 text-base font-bold text-slate-900 shadow-lg transition hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                Search jobs
              </button>
            </form>
          </div>
          <div className="hidden justify-center lg:flex">
            <HeroArt />
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-8 max-w-6xl px-4 sm:px-6" aria-label="HireHub in numbers">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat icon="briefcase" value={data ? data.jobs : null} label="Open jobs" />
          <Stat icon="building" value={data ? companyTotal : null} label="Companies hiring" />
          <Stat icon="tag" value={data ? categories.length : null} label="Job categories" />
        </div>
      </section>

      {categories.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6" aria-labelledby="cat-title">
          <h2 id="cat-title" className="text-2xl font-extrabold text-slate-900">Browse by category</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  to={"/jobs?categoryId=" + category.id}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3.5 font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  {category.name}
                  <Icon name="arrow" size={16} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {companies.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl px-4 sm:px-6" aria-labelledby="co-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="co-title" className="text-2xl font-extrabold text-slate-900">Companies hiring now</h2>
            <Link to="/companies" className="text-sm font-semibold text-brand-700 hover:underline">All companies &rarr;</Link>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => (
              <li key={company.id}>
                <Link
                  to={"/companies/" + company.slug}
                  className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <CompanyLogo name={company.name} url={company.logoUrl} />
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{company.name}</p>
                    <p className="truncate text-sm text-slate-600">
                      {company.openJobsCount} open {company.openJobsCount === 1 ? "job" : "jobs"}
                      {company.location ? " · " + company.location : ""}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto my-16 max-w-6xl px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-500 px-6 py-12 text-center text-white sm:px-12">
          {user ? (
            <>
              <h2 className="text-2xl font-extrabold sm:text-3xl">Welcome back, {user.name}</h2>
              <p className="mx-auto mt-2 max-w-xl text-white/85">Pick up where you left off.</p>
              <div className="mt-6">
                <ButtonLink to={getHomeUrl(user.role)} variant="secondary" size="lg">Go to my dashboard</ButtonLink>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-extrabold sm:text-3xl">Ready to start?</h2>
              <p className="mx-auto mt-2 max-w-xl text-white/85">Create a free account to apply for jobs, or to post your own and manage every applicant.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <ButtonLink to="/register" variant="secondary" size="lg">Create an account</ButtonLink>
                <ButtonLink to="/jobs" variant="ghost" size="lg" className="text-white hover:bg-white/15">Browse jobs</ButtonLink>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default Home;