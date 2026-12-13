// A horizontal bar from 0 to 100 percent
function ProgressBar({ percent, label }) {
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: percent + "%" }} />
    </div>
  );
}

export default ProgressBar;