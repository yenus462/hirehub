// A white card with a heading, used to group parts of the profile page.
// action is an optional button shown at the right of the heading.
function ProfileSection({ id, title, text, action, children }) {
  return (
    <section id={id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          {text && <p className="mt-1 text-sm text-slate-600">{text}</p>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default ProfileSection;