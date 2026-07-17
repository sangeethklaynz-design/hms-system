import { useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { Plus, Search, X } from "lucide-react";
import { ActionMenu } from "../ActionMenu";

/**
 * Shared list + modal CRUD page styled like HMS/RMS tables.
 */
export function DataPage({
  title,
  subtitle,
  rows,
  columns,
  formFields,
  onCreate,
  onUpdate,
  onDelete,
  formatCell,
  searchKeys = [],
  createTitle = "Add",
  editTitle = "Edit",
  canCreate = true,
  canEdit = true,
  canDelete = true,
  onView,
}) {
  const { triggerToast } = useOutletContext();
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [deleteItem, setDeleteItem] = useState(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((row) => {
      if (searchKeys.length === 0) {
        return JSON.stringify(row).toLowerCase().includes(q);
      }
      return searchKeys.some((key) => String(row[key] ?? "").toLowerCase().includes(q));
    });
  }, [rows, search, searchKeys]);

  const openCreate = () => {
    const defaults = {};
    formFields.forEach((f) => {
      defaults[f.name] = f.defaultValue ?? "";
    });
    setEditing(null);
    setForm(defaults);
    setShowModal(true);
  };

  const openEdit = (item) => {
    const values = {};
    formFields.forEach((f) => {
      values[f.name] = item[f.name] ?? f.defaultValue ?? "";
    });
    setEditing(item);
    setForm(values);
    setShowModal(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (editing) {
      onUpdate?.({ ...editing, ...form });
      triggerToast?.("salary", `${title} Updated`, `${title} record saved successfully.`);
    } else {
      onCreate?.(form);
      triggerToast?.("salary", `${title} Created`, `A new ${title.toLowerCase()} record was added.`);
    }
    setShowModal(false);
  };

  const cell = (row, col) => {
    if (formatCell) {
      const custom = formatCell(row, col.key);
      if (custom !== undefined) return custom;
    }
    return row[col.key] ?? "—";
  };

  return (
    <div className="p-5 space-y-4">
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">{title}</h2>
          {subtitle && <p className="text-[10px] text-gray-400 font-medium mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="bg-gray-50 border border-gray-100 rounded-xl pl-8 pr-3 py-2 text-[10px] text-gray-700 outline-none focus:bg-white focus:border-amber-400 w-48"
            />
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#01052a] text-white text-[10px] font-semibold hover:bg-[#01052a]/90 cursor-pointer"
            >
              <Plus size={12} /> {createTitle}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-center text-xs border-collapse">
          <thead>
            <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
              {columns.map((col) => (
                <th key={col.key} className="py-3 px-4">
                  {col.label}
                </th>
              ))}
              {(canEdit || canDelete || onView) && <th className="py-3 px-4">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 text-gray-700 font-medium">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-12 text-gray-400 text-xs">
                  No records found
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50/50 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className="py-3.5 px-4 text-center">
                      {cell(row, col)}
                    </td>
                  ))}
                  {(canEdit || canDelete || onView) && (
                    <td className="py-3.5 px-4 text-center">
                      <ActionMenu
                        open={activeMenuId === row.id}
                        position={menuPosition}
                        onClose={() => setActiveMenuId(null)}
                        onToggle={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setMenuPosition({ top: rect.top + rect.height / 2, left: rect.left });
                          setActiveMenuId(activeMenuId === row.id ? null : row.id);
                        }}
                        onView={onView ? () => onView(row) : undefined}
                        onEdit={canEdit ? () => openEdit(row) : undefined}
                        onDelete={canDelete ? () => setDeleteItem(row) : undefined}
                        viewLabel="View Details"
                        editLabel="Edit Details"
                      />
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <h3 className="text-gray-900 text-sm font-bold tracking-tight w-full text-center pr-6">
                {editing ? editTitle : createTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 absolute right-6"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3 overflow-y-auto">
              {formFields.map((field) => (
                <div key={field.name}>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">
                    {field.label}
                    {field.required ? " *" : ""}
                  </label>
                  {field.type === "select" ? (
                    <select
                      required={field.required}
                      value={form[field.name] ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 cursor-pointer"
                    >
                      <option value="">Select…</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      required={field.required}
                      rows={3}
                      value={form[field.name] ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 resize-none"
                    />
                  ) : (
                    <input
                      required={field.required}
                      type={field.type || "text"}
                      value={form[field.name] ?? ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          [field.name]: field.type === "number" ? e.target.value : e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400"
                    />
                  )}
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold cursor-pointer hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#01052a] text-white text-xs font-semibold cursor-pointer hover:bg-[#01052a]/90"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setDeleteItem(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm p-6 text-center">
            <p className="text-sm font-bold text-gray-900 mb-1">Delete record?</p>
            <p className="text-[11px] text-gray-500 mb-5">This action cannot be undone.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteItem(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete?.(deleteItem);
                  triggerToast?.(
                    "salary",
                    `${title} Deleted`,
                    `${title} record was removed.`
                  );
                  setDeleteItem(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-xs font-semibold cursor-pointer hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
