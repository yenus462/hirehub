import { useId, useState } from "react";
import { cx } from "../utils/cx";

// A labelled text field with an error message. Password fields get a show/hide button.
// It accepts a ref, so react-hook-form's register() works on it directly.
function Input({ label, error, hint, type = "text", id, className, ref, ...rest }) {
  const autoId = useId();
  const inputId = id || autoId;
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  const describedBy = error ? inputId + "-error" : hint ? inputId + "-hint" : undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          ref={ref}
          type={isPassword && visible ? "text" : type}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={cx(
            "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 disabled:bg-slate-100 disabled:text-slate-500",
            error ? "border-red-400 focus:outline-red-500" : "border-slate-300 focus:outline-brand-600",
            isPassword && "pr-16"
          )}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-brand-600"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {error && (
        <p id={inputId + "-error"} role="alert" className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={inputId + "-hint"} className="mt-1.5 text-sm text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}

export default Input;