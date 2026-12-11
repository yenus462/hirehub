import { cx } from "../utils/cx";

// Page numbers to show: the first, the last, and the pages around the current one, with gaps
function pageItems(page, totalPages) {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const items = [];
  let previous = 0;
  for (const p of pages) {
    if (p - previous > 1) items.push("gap-" + p);
    items.push(p);
    previous = p;
  }
  return items;
}

const buttonBase =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

// Previous, page numbers and Next. Shows nothing when there is only one page.
function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={cx(buttonBase, "text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50")}
      >
        Previous
      </button>

      {pageItems(page, totalPages).map((item) =>
        typeof item === "number" ? (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={"Page " + item}
            className={cx(buttonBase, item === page ? "bg-brand-600 text-white" : "text-slate-700 hover:bg-slate-100")}
          >
            {item}
          </button>
        ) : (
          <span key={item} className="px-1 text-slate-400" aria-hidden="true">
            &hellip;
          </span>
        )
      )}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={cx(buttonBase, "text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50")}
      >
        Next
      </button>
    </nav>
  );
}

export default Pagination;