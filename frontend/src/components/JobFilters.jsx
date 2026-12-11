import Button from "./Button";
import Input from "./Input";
import Select from "./Select";
import { TYPE_LABEL, LEVEL_LABEL, WORK_MODE_LABEL, POSTED_WITHIN_OPTIONS } from "../utils/jobLabels";

// A group of checkboxes sharing one name. selected is the list of ticked values.
function CheckGroup({ legend, name, labels, selected }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-slate-900">{legend}</legend>
      <div className="space-y-2">
        {Object.entries(labels).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name={name} value={value} defaultChecked={selected.includes(value)} className="h-4 w-4 accent-brand-600" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// The filter form. The page gives it a new "key" whenever the address changes,
// so its fields always start from what the address says.
function JobFilters({ params, categories, onApply, onClear }) {
  const listOf = (key) => (params.get(key) || "").split(",").filter(Boolean);

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = new URLSearchParams();

    const categoryId = String(form.get("categoryId") || "");
    if (categoryId) next.set("categoryId", categoryId);

    for (const key of ["type", "level", "workMode"]) {
      const values = form.getAll(key);
      if (values.length > 0) next.set(key, values.join(","));
    }

    for (const key of ["location", "salaryMin", "postedWithin"]) {
      const value = String(form.get(key) || "").trim();
      if (value) next.set(key, value);
    }

    // A company filter comes from a link elsewhere, so the form keeps it
    const company = params.get("company");
    if (company) next.set("company", company);

    onApply(next);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">Filters</h2>

      <Select label="Category" name="categoryId" defaultValue={params.get("categoryId") || ""}>
        <option value="">All categories</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </Select>

      <CheckGroup legend="Job type" name="type" labels={TYPE_LABEL} selected={listOf("type")} />
      <CheckGroup legend="Experience level" name="level" labels={LEVEL_LABEL} selected={listOf("level")} />
      <CheckGroup legend="Work mode" name="workMode" labels={WORK_MODE_LABEL} selected={listOf("workMode")} />

      <Input label="Location" name="location" maxLength={100} placeholder="For example Addis Ababa" defaultValue={params.get("location") || ""} />

      <Input
        label="Minimum salary (per month)"
        name="salaryMin"
        type="number"
        min="0"
        step="1000"
        inputMode="numeric"
        placeholder="For example 20000"
        defaultValue={params.get("salaryMin") || ""}
      />

      <Select label="Posted" name="postedWithin" defaultValue={params.get("postedWithin") || ""}>
        <option value="">Any time</option>
        {POSTED_WITHIN_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <div className="flex gap-3">
        <Button type="submit" fullWidth>
          Apply filters
        </Button>
        <Button variant="secondary" onClick={onClear}>
          Clear
        </Button>
      </div>
    </form>
  );
}

export default JobFilters;