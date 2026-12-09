import { usePageTitle } from "../hooks/usePageTitle";
import ButtonLink from "../components/ButtonLink";

function NotFound() {
  usePageTitle("Page not found");

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">The page you are looking for does not exist or was moved.</p>
      <ButtonLink to="/" className="mt-8">
        Go to home
      </ButtonLink>
    </div>
  );
}

export default NotFound;