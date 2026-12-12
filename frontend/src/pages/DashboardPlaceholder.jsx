import { usePageTitle } from "../hooks/usePageTitle";
import { useAuth } from "../hooks/useAuth";
import { ROLE_LABEL } from "../utils/roles";
import Badge from "../components/Badge";
import ButtonLink from "../components/ButtonLink";

// A stand-in for the real dashboards, built in later stages.
// links: [{ to, label }] shows quick buttons to pages that already exist.
function DashboardPlaceholder({ title, links = [] }) {
  usePageTitle(title);
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Badge tone="brand">{ROLE_LABEL[user.role]}</Badge>
      <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
      <p className="mt-2 text-slate-600">
        Welcome, <strong>{user.name}</strong> ({user.email}). The full dashboard is being built in a later task.
      </p>

      {links.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-3">
          {links.map((link, index) => (
            <ButtonLink key={link.to} to={link.to} variant={index === 0 ? "primary" : "secondary"}>
              {link.label}
            </ButtonLink>
          ))}
        </div>
      )}
    </div>
  );
}

export default DashboardPlaceholder;