import { useState } from "react";
import { initials } from "../utils/format";
import { cx } from "../utils/cx";

// A person's round photo, or their initials when there is no photo (or it fails to load)
function Avatar({ name, url, className = "h-24 w-24 text-3xl" }) {
  const [failed, setFailed] = useState(false);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={cx("shrink-0 rounded-full border border-slate-200 object-cover", className)}
      />
    );
  }

  return (
    <span aria-hidden="true" className={cx("flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800", className)}>
      {initials(name)}
    </span>
  );
}

export default Avatar;