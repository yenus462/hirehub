import { useState } from "react";
import { useFetch } from "../hooks/useFetch";
import { usePageTitle } from "../hooks/usePageTitle";
import { createAdminCategory, deleteAdminCategory, fetchAdminCategories, renameAdminCategory } from "../services/admin";
import { getErrorMessage } from "../utils/errors";
import Alert from "../components/Alert";
import AsyncList from "../components/AsyncList";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import Input from "../components/Input";
import PageHeader from "../components/PageHeader";
import Panel from "../components/Panel";

function AdminCategories() {
  usePageTitle("Categories");

  const { data: categories, loading, error, reload } = useFetch(fetchAdminCategories);

  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "success", text: "" });

  // Runs one action, shows the result, and loads the list again. Returns true on success.
  const run = async (action, successText) => {
    setBusy(true);
    setNotice({ type: "success", text: "" });
    try {
      await action();
      setNotice({ type: "success", text: successText });
      reload();
      return true;
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    if (newName.trim().length < 2) {
      setNotice({ type: "error", text: "The category name must be at least 2 characters." });
      return;
    }
    if (await run(() => createAdminCategory(newName.trim()), "Category added.")) setNewName("");
  };

  const handleRename = async (category) => {
    if (await run(() => renameAdminCategory(category.id, editName.trim()), "Category renamed.")) setEditingId(null);
  };

  const handleDelete = async () => {
    await run(() => deleteAdminCategory(toDelete.id), "Category deleted.");
    setToDelete(null);
  };

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader icon="tag" title="Categories" text="Jobs are grouped by category. A category used by a job cannot be deleted." />

      <div className="mt-6 space-y-6">
        <Panel title="Add a category">
          <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
            <Input label="Name" className="min-w-0 flex-1" maxLength={50} placeholder="For example Legal" value={newName} onChange={(event) => setNewName(event.target.value)} />
            <Button type="submit" loading={busy}>
              Add category
            </Button>
          </form>
        </Panel>

        <div aria-live="polite">
          <Alert tone={notice.type}>{notice.text}</Alert>
        </div>

        <AsyncList
          loading={loading}
          error={error}
          onRetry={reload}
          isEmpty={Boolean(categories) && categories.length === 0}
          empty={<EmptyState title="No categories yet" text="Add the first one above." />}
        >
          {categories && (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {categories.map((category) => (
                <li key={category.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                  {editingId === category.id ? (
                    <div className="space-y-3">
                      <Input label="Category name" maxLength={50} value={editName} onChange={(event) => setEditName(event.target.value)} />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleRename(category)} loading={busy}>
                          Save
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-bold text-slate-900">{category.name}</h3>
                        <Badge tone={category.jobCount > 0 ? "brand" : "neutral"}>
                          {category.jobCount} {category.jobCount === 1 ? "job" : "jobs"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Address: {category.slug}</p>
                      <div className="mt-4 flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setEditingId(category.id);
                            setEditName(category.name);
                          }}
                          disabled={busy}
                        >
                          Rename
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy || category.jobCount > 0}
                          title={category.jobCount > 0 ? "A job still uses this category." : "Delete this category"}
                          onClick={() => setToDelete(category)}
                        >
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </AsyncList>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this category?"
        message={toDelete ? "\u201C" + toDelete.name + "\u201D will be permanently deleted. No job uses it." : ""}
        confirmLabel="Delete"
        danger
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

export default AdminCategories;