import { usePageTitle } from "../hooks/usePageTitle";
import Badge from "../components/Badge";

// Temporary home page. The full version comes in a later task.
function Home() {
  usePageTitle("Find your next job");

  return (
    <section className="bg-gradient-to-b from-brand-50 to-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <Badge tone="brand">Recruitment, made simple</Badge>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Find the right job. Hire the right people.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          HireHub connects job seekers with companies and recruiters. The full job board arrives in the next stages.
        </p>
      </div>
    </section>
  );
}

export default Home;