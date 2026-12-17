import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Icon from "../components/Icon";
import { useAuth } from "../hooks/useAuth";
import { SIDEBAR } from "../utils/sidebarLinks";
import { cx } from "../utils/cx";

// The links of the sidebar. onNavigate closes the phone drawer.
function SidebarNav({ config, onNavigate }) {
  return (
    <nav aria-label={config.title + " menu"} className="p-4">
      <p className="px-3 pb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{config.title}</p>
      <ul className="space-y-1">
        {config.links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cx(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                  isActive ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )
              }
            >
              <Icon name={link.icon} size={18} />
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// The frame of every dashboard: the top bar, a sidebar (a drawer on phones), and the page.
function DashboardLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const config = SIDEBAR[user.role] || SIDEBAR.SEEKER;

  // The drawer is open only on the page where it was opened, so moving to another page closes it by itself
  const [openPath, setOpenPath] = useState(null);
  const open = openPath === pathname;

  // Escape closes the drawer
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpenPath(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-brand-700"
      >
        Skip to main content
      </a>
      <Navbar />

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
          <div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto">
            <SidebarNav config={config} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenPath(pathname)}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <Icon name="menu" size={18} />
              Menu
            </button>
            <span className="text-sm font-semibold text-slate-500">{config.title}</span>
          </div>

          <main id="main-content">
            <Outlet />
          </main>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={() => setOpenPath(null)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <span className="font-bold text-slate-900">HireHub</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpenPath(null)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <SidebarNav config={config} onNavigate={() => setOpenPath(null)} />
          </aside>
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;