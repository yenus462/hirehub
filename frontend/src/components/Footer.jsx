import { Link } from "react-router-dom";
import Logo from "./Logo";

function Footer() {
  return (
    <footer className="mt-16 bg-brand-950 text-brand-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo light />
          <p className="mt-3 max-w-sm text-sm text-brand-200">
            Connecting job seekers with companies and recruiters, from first search to first day.
          </p>
        </div>
        <Link to="/" className="text-sm font-medium text-brand-100 hover:text-white hover:underline">
          Home
        </Link>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-brand-300">
        &copy; {new Date().getFullYear()} HireHub. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;