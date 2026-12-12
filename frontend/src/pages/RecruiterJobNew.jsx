import { Link, useNavigate } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { createJob, fetchRecruiterProfile } from "../services/recruiter";
import { fetchCategories } from "../services/jobs";
import ButtonLink from "../components/ButtonLink";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import JobForm from "../components/JobForm";
import PageLoader from "../components/PageLoader";

function RecruiterJobNew() {
  usePageTitle("Post a job");

  const navigate = useNavigate();
  const profile = useFetch(fetchRecruiterProfile);
  const categories = useFetch(fetchCategories);

  const handleSubmit = async (payload) => {
    const job = await createJob(payload);
    navigate("/recruiter/jobs", {
      replace: true,
      state: { notice: "\u201C" + job.title + "\u201D was saved as a draft. Publish it when you are ready." },
    });
  };

  const loading = profile.loading || categories.loading;
  const error = profile.error || categories.error;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link to="/recruiter/jobs" className="text-sm font-semibold text-brand-700 hover:underline">
        &larr; My jobs
      </Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">Post a job</h1>
      <p className="mt-1 text-slate-600">Your job is saved as a draft. It becomes public when you publish it.</p>

      <div className="mt-8">
        {loading && <PageLoader />}
        {error && (
          <ErrorState
            message={error}
            onRetry={() => {
              profile.reload();
              categories.reload();
            }}
          />
        )}

        {profile.data && !profile.data.company && (
          <EmptyState
            title="Create your company profile first"
            text="Jobs belong to a company. Add your company details, then you can post jobs."
            action={<ButtonLink to="/recruiter/company">Create company profile</ButtonLink>}
          />
        )}

        {profile.data && profile.data.company && categories.data && (
          <JobForm categories={categories.data} onSubmit={handleSubmit} submitLabel="Save as draft" cancelTo="/recruiter/jobs" />
        )}
      </div>
    </div>
  );
}

export default RecruiterJobNew;