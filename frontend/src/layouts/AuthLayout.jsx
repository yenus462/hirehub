import { Link, Outlet } from "react-router-dom";
import Logo from "../components/Logo";

// Split screen for login and register: brand panel on the left (large screens only), form on the right
function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-12 text-white lg:flex">
        <Link to="/" aria-label="HireHub home">
          <Logo light />
        </Link>

        <div>
          <h2 className="text-4xl font-extrabold leading-tight">Find the right people. Find the right job.</h2>
          <p className="mt-4 max-w-md text-brand-200">
            One place to build your profile, apply in a click, and track every step of the hiring process.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-brand-100">
            <li>Search and filter open jobs</li>
            <li>Track every application's status</li>
            <li>Manage candidates through a hiring pipeline</li>
          </ul>
        </div>

        <p className="text-xs text-brand-300">&copy; {new Date().getFullYear()} HireHub</p>
      </aside>

      <main id="main-content" className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-block lg:hidden" aria-label="HireHub home">
            <Logo />
          </Link>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;