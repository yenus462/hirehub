import { cx } from "../utils/cx";

const tones = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-brand-200 bg-brand-50 text-brand-900",
};

// A coloured message box. An empty message shows nothing.
function Alert({ tone = "info", children, className }) {
  if (!children) return null;

  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-lg border px-4 py-3 text-sm font-medium", tones[tone], className)}>
      {children}
    </div>
  );
}

export default Alert;