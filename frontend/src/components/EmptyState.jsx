// Shown when a list has nothing in it. action is an optional button or link.
function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {text && <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export default EmptyState;