import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import Button from "./Button";
import ButtonLink from "./ButtonLink";
import Badge from "./Badge";
import NotificationBell from "./NotificationBell";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "../hooks/useAuth";
import { homeFor, ROLE_LABEL } from "../utils/roles";
import { navLinksFor } from "../utils/navLinks";
import { cx } from "../utils/cx";

const linkClass = ({ isActive }) =>
  cx("rounded-lg px-3 py-2 text-sm font-medium transition", isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900");

function Navbar() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const closeMenu = () => setOpen(false);

  // Escape closes the mobile menu
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between px-4 py-3 sm:px-6" aria-label="Main">
        <Link to="/" aria-label="HireHub home" onClick={closeMenu}>
          <Logo />
        </Link>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            aria-expanded={open}
            aria-controls="main-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>

        <div id="main-menu" className={cx("w-full flex-col gap-1 pt-3 md:flex md:w-auto md:flex-row md:items-center md:gap-2 md:pt-0", open ? "flex" : "hidden")}>
          {navLinksFor(user ? user.role : null).map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass} onClick={closeMenu}>
              {link.label}
            </NavLink>
          ))}

          {user && (
            <NavLink to={homeFor(user.role)} end className={linkClass} onClick={closeMenu}>
              Dashboard
            </NavLink>
          )}

          <div className="hidden md:block">
            <ThemeToggle />
          </div>

          {!loading && !user && (
            <>
              <NavLink to="/login" className={linkClass} onClick={closeMenu}>
                Log in
              </NavLink>
              <ButtonLink to="/register" size="sm" onClick={closeMenu}>
                Sign up
              </ButtonLink>
            </>
          )}

          {user && (
            <div className="flex items-center gap-3 md:ml-2 md:border-l md:border-slate-200 md:pl-4">
              <NotificationBell onNavigate={closeMenu} />
              <div className="min-w-0">
                <p className="max-w-40 truncate text-sm font-semibold text-slate-900">{user.name}</p>
                <Badge tone="brand">{ROLE_LABEL[user.role]}</Badge>
              </div>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;