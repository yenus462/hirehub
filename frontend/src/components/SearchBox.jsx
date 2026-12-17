import { useId } from "react";
import Button from "./Button";
import Icon from "./Icon";

// A search field with a button. onSearch(text) is called with the trimmed text.
// The form restarts when defaultValue changes, so it always shows what the address says.
function SearchBox({ label, placeholder, defaultValue = "", onSearch, className }) {
  const id = useId();

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(String(new FormData(event.currentTarget).get("search") || "").trim());
  };

  return (
    <form key={defaultValue} onSubmit={handleSubmit} role="search" className={"flex min-w-0 flex-1 items-end gap-3 " + (className || "")}>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
            <Icon name="search" size={16} />
          </span>
          <input
            id={id}
            name="search"
            type="search"
            maxLength={100}
            defaultValue={defaultValue}
            placeholder={placeholder}
            className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600"
          />
        </div>
      </div>
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  );
}

export default SearchBox;