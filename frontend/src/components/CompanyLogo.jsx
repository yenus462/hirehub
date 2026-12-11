import { useState } from "react";
import { initials } from "../utils/format";
import { cx } from "../utils/cx";

// The company's logo, or its initials on a coloured square when there is none (or it fails to load)
function CompanyLogo({ name, url, className = "h-12 w-12 text-base" }) {
  const [failed, setFailed] = useState(false);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={cx("shrink-0 rounded-xl border border-slate-200 bg-white object-contain", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cx("flex shrink-0 items-center justify-center rounded-xl bg-brand-100 font-bold text-brand-800", className)}
    >
      {initials(name)}
    </span>
  );
}

export default CompanyLogo;