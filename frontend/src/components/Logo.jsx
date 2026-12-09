import { cx } from "../utils/cx";

// The HireHub mark and name. light = white text, for dark backgrounds.
function Logo({ light = false, className }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <rect width="40" height="40" rx="10" fill="#2a56cc" />
        <path d="M12 28V12M28 28V12M12 20h16" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
        <circle cx="31" cy="9" r="3" fill="#fbbf24" />
      </svg>
      <span className={cx("text-xl font-extrabold tracking-tight", light ? "text-white" : "text-slate-900")}>
        Hire<span className={light ? "text-brand-200" : "text-brand-600"}>Hub</span>
      </span>
    </span>
  );
}

export default Logo;