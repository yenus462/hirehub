import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Logo from "./Logo";
import { cx } from "../utils/cx";

const linkClass = ({ isActive }) =>
  cx("rounded-lg px-3 py-2 text-sm font-medium transition", isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900");

// Temporary version: Task 11 replaces it with one that knows who is logged in
function Navbar() {
  const [open, setOpen] = useState(false);

  // Escape closes the mobile menu
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between px-4 py-3 sm:px-6" aria-label="Main">
        <Link to="/" aria-label="HireHub home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <button
          type="button"
          className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 md:hidden"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>

        <div id="main-menu" className={cx("w-full flex-col gap-1 pt-3 md:flex md:w-auto md:flex-row md:items-center md:gap-2 md:pt-0", open ? "flex" : "hidden")}>
          <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
            Home
          </NavLink>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;