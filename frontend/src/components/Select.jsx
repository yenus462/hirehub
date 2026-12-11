import { useId } from "react";

// A labelled dropdown. Give it <option> elements as children.
function Select({ label, id, className, ref, children, ...rest }) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <select
        id={selectId}
        ref={ref}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-2 focus:outline-offset-0 focus:outline-brand-600"
        {...rest}
      >
        {children}
      </select>
    </div>
  );
}

export default Select;