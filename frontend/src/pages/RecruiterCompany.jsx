import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchRecruiterProfile } from "../services/recruiter";
import Alert from "../components/Alert";
import ButtonLink from "../components/ButtonLink";
import CompanyForm from "../components/CompanyForm";
import ErrorState from "../components/ErrorState";
import LogoUploader from "../components/LogoUploader";
import PageLoader from "../components/PageLoader";
import RecruiterProfileForm from "../components/RecruiterProfileForm";

// A card with a heading, used to group parts of the page
function Section({ title, text, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {text && <p className="mt-1 text-sm text-slate-600">{text}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function RecruiterCompany() {
  usePageTitle("Company profile");

  const { data: profile, loading, error, reload } = useFetch(fetchRecruiterProfile);
  const company = profile && profile.company;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Company profile</h1>
      <p className="mt-1 text-slate-600">What candidates see about your company, and your own contact details.</p>

      <div className="mt-8 space-y-6">
        {loading && <PageLoader />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {profile && !company && <Alert tone="info">You have no company yet. Create it below to start posting jobs.</Alert>}

        {profile && (
          <>
            <Section title={company ? "Your company" : "Create your company"}>
              {/* The form keeps what you typed after saving, so it needs no new key when the company is created */}
              <CompanyForm key="company-form" company={company} onSaved={reload} />
            </Section>

            {company && (
              <>
                <Section title="Logo">
                  <LogoUploader company={company} onChanged={reload} />
                </Section>

                <Section title="Next steps">
                  <div className="flex flex-wrap gap-3">
                    <ButtonLink to={"/companies/" + company.slug} variant="secondary">
                      View public company page
                    </ButtonLink>
                    <ButtonLink to="/recruiter/jobs/new">Post a job</ButtonLink>
                  </div>
                </Section>
              </>
            )}

            <Section title="Your recruiter profile" text="Only you can see this.">
              <RecruiterProfileForm key="profile-form" profile={profile} />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

export default RecruiterCompany;