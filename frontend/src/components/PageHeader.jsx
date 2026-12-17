import Icon from "./Icon";

// The heading of a dashboard page: a coloured icon, the title, a sentence, and buttons on the right
function PageHeader({ icon, title, text, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        {icon && (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
            <Icon name={icon} size={24} />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          {text && <p className="mt-1 text-slate-600">{text}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export default PageHeader;