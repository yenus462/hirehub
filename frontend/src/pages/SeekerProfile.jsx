import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchSeekerProfile } from "../services/seeker";
import Avatar from "../components/Avatar";
import CompletenessCard from "../components/CompletenessCard";
import CvUploader from "../components/CvUploader";
import EducationSection from "../components/EducationSection";
import ErrorState from "../components/ErrorState";
import ExperienceSection from "../components/ExperienceSection";
import PageLoader from "../components/PageLoader";
import PhotoUploader from "../components/PhotoUploader";
import ProfileBasicsForm from "../components/ProfileBasicsForm";
import ProfileSection from "../components/ProfileSection";
import SkillsSection from "../components/SkillsSection";

function SeekerProfile() {
  usePageTitle("My profile");

  const { data: profile, loading, error, reload } = useFetch(fetchSeekerProfile);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My profile</h1>
      <p className="mt-1 text-slate-600">Recruiters see this when you apply. A complete profile gets noticed.</p>

      <div className="mt-8">
        {loading && <PageLoader text="Loading your profile..." />}
        {error && <ErrorState message={error} onRetry={reload} />}

        {profile && (
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            {/* The main column. Each card saves on its own and then reloads the profile. */}
            <div className="order-2 space-y-6 lg:order-1">
              <ProfileSection id="details" title="Basic details">
                <ProfileBasicsForm profile={profile} onSaved={reload} />
              </ProfileSection>

              <ExperienceSection entries={profile.experiences} onChanged={reload} />
              <EducationSection entries={profile.education} onChanged={reload} />
              <SkillsSection skills={profile.skills} onSaved={reload} />
            </div>

            <aside className="order-1 space-y-6 lg:order-2 lg:sticky lg:top-24 lg:self-start">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-4">
                  <Avatar key={profile.photoUrl || "none"} name={profile.user.name} url={profile.photoUrl} className="h-14 w-14 text-lg" />
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{profile.user.name}</p>
                    <p className="truncate text-sm text-slate-600">{profile.headline || "Add a headline below"}</p>
                  </div>
                </div>
              </section>

              <CompletenessCard completeness={profile.completeness} />

              <ProfileSection id="photo" title="Profile photo">
                <PhotoUploader profile={profile} onChanged={reload} />
              </ProfileSection>

              <ProfileSection id="cv" title="CV">
                <CvUploader profile={profile} onChanged={reload} />
              </ProfileSection>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default SeekerProfile;