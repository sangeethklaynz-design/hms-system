import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { employees, expenses as initialExpenses, expenseBreakdown, fmtCurrency } from "../data/mockData";
import { Plus, X, Search, Pencil, Trash2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { createExpenseSchema } from "../../../validations/expensesSchema";

const expenseCategories = ["utilities", "supplies", "maintenance", "payroll", "marketing", "other"];
const paymentMethods = ["cash", "card", "check", "bank_transfer"];

const normalizeExpenseCategory = (category = "other") => {
  const value = category.toLowerCase();
  return expenseCategories.includes(value) ? value : "other";
};

const normalizePaymentMethod = (method = "cash") => {
  const value = method.toLowerCase().replace(/\s+/g, "_");
  return paymentMethods.includes(value) ? value : "cash";
};

function readStoredState(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.warn(`Failed to restore ${key}:`, error);
    return fallback;
  }
}

function writeStoredState(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Failed to persist ${key}:`, error);
  }
}

export function Expenses() {
  const [expenseList, setExpenseList] = useState(() => readStoredState("rms.expenses", initialExpenses));
  const [catFilter, setCatFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  useEffect(() => {
    writeStoredState("rms.expenses", expenseList);
  }, [expenseList]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      description: "",
      amount: 0,
      category: "utilities",
      paymentMethod: "cash",
      vendor: "",
      staffName: "",
      staffPaymentType: "daily",
      expenseDate: new Date().toISOString().slice(0, 10),
      invoiceNumber: "",
      notes: "",
    },
  });

  const filtered = expenseList.filter((e) => {
    const matchCat = catFilter === "All" || normalizeExpenseCategory(e.category) === catFilter;
    const matchSearch = e.description.toLowerCase().includes(search.toLowerCase()) || (e.vendor ?? "").toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const total = expenseList.reduce((s, e) => s + e.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayTotal = expenseList.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);

  const onSubmit = (data) => {
    const exp = {
      id: editingExpense?.id || `exp${Date.now()}`,
      category: data.category,
      description: data.description,
      amount: data.amount,
      date: data.expenseDate,
      paymentMethod: data.paymentMethod,
      vendor: data.vendor || "",
      staffName: data.category === "payroll" ? data.staffName || "" : "",
      staffPaymentType: data.category === "payroll" ? data.staffPaymentType || "daily" : "",
      invoiceNumber: data.invoiceNumber || "",
      notes: data.notes || "",
    };
    setExpenseList((prev) =>
      editingExpense
        ? prev.map((item) => (item.id === editingExpense.id ? { ...item, ...exp } : item))
        : [exp, ...prev]
    );
    setShowAdd(false);
    setEditingExpense(null);
    reset();
  };

  const openAddModal = () => {
    setEditingExpense(null);
    reset({
      description: "",
      amount: 0,
      category: "utilities",
      paymentMethod: "cash",
      vendor: "",
      staffName: "",
      staffPaymentType: "daily",
      expenseDate: new Date().toISOString().slice(0, 10),
      invoiceNumber: "",
      notes: "",
    });
    setShowAdd(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    reset({
      description: expense.description,
      amount: expense.amount,
      category: normalizeExpenseCategory(expense.category),
      paymentMethod: normalizePaymentMethod(expense.paymentMethod),
      vendor: expense.vendor || "",
      staffName: expense.staffName || "",
      staffPaymentType: expense.staffPaymentType || "daily",
      expenseDate: expense.date,
      invoiceNumber: expense.invoiceNumber || "",
      notes: expense.notes || "",
    });
    setShowAdd(true);
  };

  const closeModal = () => {
    setShowAdd(false);
    setEditingExpense(null);
    reset();
  };

  const deleteExpense = (expenseId) => {
    setExpenseList((prev) => prev.filter((expense) => expense.id !== expenseId));
  };

  const catColors = {
    utilities: "#3b82f6", supplies: "#8b5cf6", maintenance: "#ec4899",
    payroll: "#10b981", marketing: "#f59e0b", other: "#6b7280",
  };
  const selectedCategory = watch("category");

  return (
    <div className="p-5 space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Expenses", value: fmtCurrency(total),                            color: "text-gray-800" },
          { label: "Today",          value: fmtCurrency(todayTotal),                       color: "text-red-600" },
          { label: "Transactions",   value: expenseList.length,                            color: "text-gray-800" },
          { label: "Avg per Entry",  value: fmtCurrency(total / expenseList.length),       color: "text-amber-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Bar chart */}
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-1">Expenses by Category</h2>
          <p className="text-[10px] text-gray-400 mb-4">Current month breakdown</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={expenseBreakdown} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis dataKey="category" tick={{ fill: "#9ca3af", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v/1000).toFixed(0)}k`} />
              <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-lg">
                  <p className="text-[10px] text-gray-400">{label}</p>
                  <p className="text-amber-600 font-semibold text-xs">{fmtCurrency(payload[0].value)}</p>
                </div>
              ) : null} />
              <Bar key="exp-bar-amount" dataKey="amount" radius={[4, 4, 0, 0]} fill="#f59e0b" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Category breakdown */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-4">By Category</h2>
          <div className="space-y-3">
            {expenseBreakdown.map((cat) => {
              const pct = (cat.amount / total) * 100;
              const color = catColors[cat.category] ?? "#6b7280";
              return (
                <div key={cat.category}>
                  <div className="flex justify-between mb-1">
                    <span className="text-[11px] text-gray-600">{cat.category}</span>
                    <span className="text-[11px] text-gray-400">{fmtCurrency(cat.amount)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter + Add */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-gray-200 rounded-xl pl-7 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 w-40 shadow-sm" />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {["All", ...expenseCategories].map((c) => (
              <button key={c} onClick={() => setCatFilter(c)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${catFilter === c ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <button onClick={openAddModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
          <Plus size={13} />Add Expense
        </button>
      </div>

      {/* Expense list */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                {["Date", "Category", "Description", "Vendor", "Method", "Amount", "Actions"].map((h) => (
                  <th key={h} className="text-left text-[10px] text-gray-400 px-4 py-3 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((exp) => (
                <tr key={exp.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-[10px] text-gray-400">{exp.date}</td>
                  <td className="px-4 py-3">
                    <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ backgroundColor: `${catColors[normalizeExpenseCategory(exp.category)] ?? "#6b7280"}18`, color: catColors[normalizeExpenseCategory(exp.category)] ?? "#9ca3af" }}>
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    <div>{exp.description}</div>
                    {normalizeExpenseCategory(exp.category) === "payroll" && exp.staffName && (
                      <div className="text-[9px] text-emerald-600 mt-0.5 capitalize">
                        {exp.staffPaymentType || "daily"} payment - {exp.staffName}
                      </div>
                    )}
                    {exp.notes && <div className="text-[9px] text-gray-400 mt-0.5 truncate max-w-xs">{exp.notes}</div>}
                  </td>
                  <td className="px-4 py-3 text-[10px] text-gray-400">{exp.vendor ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 capitalize">{String(exp.paymentMethod).replace("_", " ")}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-red-600 font-medium">{fmtCurrency(exp.amount)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(exp)}
                        title="Edit expense"
                        className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 text-blue-500 hover:bg-blue-100 flex items-center justify-center transition-all">
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        title="Delete expense"
                        className="w-7 h-7 rounded-lg bg-red-50 border border-red-100 text-red-500 hover:bg-red-100 flex items-center justify-center transition-all">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">{editingExpense ? "Edit Expense" : "Add Expense"}</h3>
              <button type="button" onClick={closeModal} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Description *</label>
                <input placeholder="e.g. Weekly produce purchase"
                  {...register("description")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.description ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.description && <p className="text-[9px] text-red-500 mt-1">{errors.description.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Amount (Rs.) *</label>
                <input type="number" step="0.01" placeholder="0.00"
                  {...register("amount", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.amount ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.amount && <p className="text-[9px] text-red-500 mt-1">{errors.amount.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Date *</label>
                <input type="date"
                  {...register("expenseDate")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.expenseDate ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.expenseDate && <p className="text-[9px] text-red-500 mt-1">{errors.expenseDate.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category *</label>
                <select {...register("category")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.category ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  <option value="utilities">Utilities</option>
                  <option value="supplies">Supplies</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="payroll">Payroll</option>
                  <option value="marketing">Marketing</option>
                  <option value="other">Other</option>
                </select>
                {errors.category && <p className="text-[9px] text-red-500 mt-1">{errors.category.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Payment Method *</label>
                <select {...register("paymentMethod")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.paymentMethod ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="check">Check</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
                {errors.paymentMethod && <p className="text-[9px] text-red-500 mt-1">{errors.paymentMethod.message}</p>}
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Vendor *</label>
                <input placeholder="Vendor / Supplier name"
                  {...register("vendor")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.vendor ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.vendor && <p className="text-[9px] text-red-500 mt-1">{errors.vendor.message}</p>}
              </div>
              {selectedCategory === "payroll" && (
                <>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Staff Member</label>
                    <select {...register("staffName")}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all focus:border-amber-400">
                      <option value="">Select staff member</option>
                      {employees.filter((employee) => employee.status === "active").map((employee) => (
                        <option key={employee.id} value={employee.name}>
                          {employee.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Staff Payment Type</label>
                    <select {...register("staffPaymentType")}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all focus:border-amber-400">
                      <option value="daily">Daily Payment</option>
                      <option value="advance">Salary Advance</option>
                      <option value="salary">Monthly Salary</option>
                    </select>
                  </div>
                </>
              )}
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Invoice Number</label>
                <input placeholder="Optional invoice number"
                  {...register("invoiceNumber")}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400" />
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Note</label>
                <textarea placeholder="Add a note for this expense..."
                  {...register("notes")}
                  rows={2}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none resize-none transition-all ${errors.notes ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.notes && <p className="text-[9px] text-red-500 mt-1">{errors.notes.message}</p>}
              </div>
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={closeModal} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs disabled:opacity-40">
                  {isSubmitting ? "Saving..." : editingExpense ? "Save Changes" : "Add Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
