import { useId } from "react";
import { cx } from "../utils/cx";

// A labelled multi-line text box with an error message. It accepts a ref for react-hook-form.
function Textarea({ label, error, hint, id, rows = 5, className, ref, ...rest }) {
  const autoId = useId();
  const textareaId = id || autoId;
  const describedBy = error ? textareaId + "-error" : hint ? textareaId + "-hint" : undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        ref={ref}
        rows={rows}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={cx(
          "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0",
          error ? "border-red-400 focus:outline-red-500" : "border-slate-300 focus:outline-brand-600"
        )}
        {...rest}
      />
      {error && (
        <p id={textareaId + "-error"} role="alert" className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={textareaId + "-hint"} className="mt-1.5 text-sm text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}

export default Textarea;