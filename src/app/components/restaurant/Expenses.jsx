import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { employees, expenses as initialExpenses, expenseBreakdown, fmtCurrency } from "../data/mockData";
import { Plus, X, Search, ChevronDown, AlertTriangle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { createExpenseSchema } from "../../../validations/expensesSchema";
import { ActionMenu } from "../ActionMenu";

const expenseCategories = ["utilities", "supplies", "maintenance", "payroll", "marketing", "other"];
const paymentMethods = ["cash", "card", "check", "bank_transfer"];
const paymentStatuses = ["paid", "unpaid", "upcoming"];
const paymentStatusLabels = { paid: "Paid", unpaid: "Unpaid", upcoming: "Upcoming" };
const paymentLabels = { cash: "Cash", card: "Card", check: "Cheque", bank_transfer: "Bank Transfer" };
const PIE_COLORS = ["#fde047", "#01052a", "#ec4899", "#10b981", "#f59e0b", "#6b7280"];

function resolvePaymentStatus(exp) {
  if (exp.paymentStatus && paymentStatuses.includes(exp.paymentStatus)) return exp.paymentStatus;
  const today = new Date().toISOString().slice(0, 10);
  return exp.date > today ? "upcoming" : "paid";
}

function paymentStatusClass(status) {
  if (status === "paid") return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (status === "unpaid") return "text-red-700 bg-red-50 border-red-200";
  if (status === "upcoming") return "text-blue-700 bg-blue-50 border-blue-200";
  return "text-gray-600 bg-gray-100 border-gray-200";
}

function resolvePaymentLabel(method) {
  const normalized = normalizePaymentMethod(method);
  return paymentLabels[normalized] || method;
}

function isManualExpense(exp) {
  return (exp.source || "manual") !== "inventory";
}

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
  const [expenseList, setExpenseList] = useState(() => readStoredState("rms.expenses.v2", initialExpenses));
  const [catFilter, setCatFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewExpense, setViewExpense] = useState(null);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    writeStoredState("rms.expenses.v2", expenseList);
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
    const matchStatus = statusFilter === "All" || resolvePaymentStatus(e) === statusFilter;
    const matchSearch = e.description.toLowerCase().includes(search.toLowerCase()) || (e.vendor ?? "").toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStatus && matchSearch;
  });

  const total = expenseList.reduce((s, e) => s + e.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayTotal = expenseList.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);

  const onSubmit = (data) => {
    if (editingExpense && !isManualExpense(editingExpense)) return;
    const exp = {
      id: editingExpense?.id || `exp${Date.now()}`,
      category: data.category,
      description: data.description,
      amount: data.amount,
      date: data.expenseDate,
      paymentMethod: data.paymentMethod,
      paymentStatus: editingExpense ? resolvePaymentStatus(editingExpense) : "unpaid",
      vendor: data.vendor || "",
      staffName: data.category === "payroll" ? data.staffName || "" : "",
      staffPaymentType: data.category === "payroll" ? data.staffPaymentType || "daily" : "",
      invoiceNumber: data.invoiceNumber || "",
      notes: data.notes || "",
      source: editingExpense?.source || "manual",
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
    if (!isManualExpense(expense)) return;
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
    const target = expenseList.find((e) => e.id === expenseId);
    if (target && !isManualExpense(target)) return;
    setExpenseList((prev) => prev.filter((expense) => expense.id !== expenseId));
    setExpenseToDelete(null);
    setViewExpense(null);
    setActiveMenuId(null);
  };

  const updatePaymentStatus = (id, paymentStatus) => {
    setExpenseList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paymentStatus } : item))
    );
  };

  const handleMenuToggle = (e, id) => {
    if (activeMenuId === id) {
      setActiveMenuId(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({ top: rect.top + rect.height / 2, left: rect.left });
    setActiveMenuId(id);
  };

  const pieData = expenseBreakdown.filter((cat) => cat.amount > 0);
  const catColors = {
    utilities: "#3b82f6", supplies: "#01052a", maintenance: "#ec4899",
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
              <YAxis tick={{ fill: "#9ca3af", fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `LKR${(v/1000).toFixed(0)}k`} />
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

        {/* Expense structure pie chart */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-1">Expense Structure</h2>
          <p className="text-[10px] text-gray-400 mb-3">Share by category</p>
          {pieData.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">No expense data yet</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} dataKey="amount" nameKey="category" cx="50%" cy="50%" innerRadius={42} outerRadius={72} paddingAngle={2}>
                    {pieData.map((cat, i) => (
                      <Cell key={cat.category} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={({ active, payload }) => active && payload?.length ? (
                    <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-lg">
                      <p className="text-[10px] text-gray-400 capitalize">{payload[0].name}</p>
                      <p className="text-amber-600 font-semibold text-xs">{fmtCurrency(payload[0].value)}</p>
                    </div>
                  ) : null} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2 max-h-24 overflow-y-auto">
                {pieData.map((cat, i) => {
                  const pct = total > 0 ? (cat.amount / total) * 100 : 0;
                  return (
                    <div key={cat.category} className="flex justify-between items-center text-[10px]">
                      <span className="flex items-center gap-1.5 text-gray-500 capitalize">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {cat.category}
                      </span>
                      <span className="font-bold text-gray-700">{pct.toFixed(0)}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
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
          <div className="relative">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-gray-200 rounded-xl pl-3 pr-7 py-2 text-xs text-gray-600 outline-none focus:border-amber-400 appearance-none cursor-pointer shadow-sm">
              <option value="All">All Statuses</option>
              {paymentStatuses.map((s) => <option key={s} value={s}>{paymentStatusLabels[s]}</option>)}
            </select>
            <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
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
                {["Date", "Category", "Description", "Vendor", "Status", "Amount", "Actions"].map((h) => (
                  <th key={h} className="text-left text-[10px] text-gray-400 px-4 py-3 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((exp) => {
                const status = resolvePaymentStatus(exp);
                const manual = isManualExpense(exp);
                return (
                <tr key={exp.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-[10px] text-gray-400">{exp.date}</td>
                  <td className="px-4 py-3">
                    <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ backgroundColor: `${catColors[normalizeExpenseCategory(exp.category)] ?? "#6b7280"}18`, color: catColors[normalizeExpenseCategory(exp.category)] ?? "#9ca3af" }}>
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    <div>{exp.description}</div>
                    {!manual && (
                      <div className="text-[8px] text-slate-500 mt-0.5 uppercase font-semibold tracking-wide">From inventory</div>
                    )}
                    {normalizeExpenseCategory(exp.category) === "payroll" && exp.staffName && (
                      <div className="text-[9px] text-emerald-600 mt-0.5 capitalize">
                        {exp.staffPaymentType || "daily"} payment - {exp.staffName}
                      </div>
                    )}
                    {exp.notes && <div className="text-[9px] text-gray-400 mt-0.5 truncate max-w-xs">{exp.notes}</div>}
                  </td>
                  <td className="px-4 py-3 text-[10px] text-gray-400">{exp.vendor ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="relative inline-block">
                      <select
                        value={status}
                        onChange={(e) => updatePaymentStatus(exp.id, e.target.value)}
                        className={`appearance-none cursor-pointer pl-2 pr-5 py-0.5 rounded-full text-[9px] font-bold border outline-none ${paymentStatusClass(status)}`}
                      >
                        {paymentStatuses.map((s) => (
                          <option key={s} value={s}>{paymentStatusLabels[s]}</option>
                        ))}
                      </select>
                      <ChevronDown size={9} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 opacity-60" />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-red-600 font-medium">{fmtCurrency(exp.amount)}</td>
                  <td className="px-4 py-3">
                    <ActionMenu
                      open={activeMenuId === exp.id}
                      position={menuPosition}
                      onClose={() => setActiveMenuId(null)}
                      onToggle={(e) => handleMenuToggle(e, exp.id)}
                      onView={() => setViewExpense(exp)}
                      onEdit={manual ? () => openEditModal(exp) : undefined}
                      onDelete={manual ? () => setExpenseToDelete({ id: exp.id, description: exp.description }) : undefined}
                    />
                  </td>
                </tr>
                );
              })}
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
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Amount (LKR) *</label>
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

      {viewExpense && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Expense Details</h3>
              <button type="button" onClick={() => setViewExpense(null)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Description</p>
                <p className="text-gray-800 font-semibold mt-1">{viewExpense.description}</p>
              </div>
              <div>
                <p className="text-[9px] text-gray-400 uppercase font-bold">Category</p>
                <p className="text-gray-700 mt-1 capitalize">{viewExpense.category}</p>
              </div>
              <div>
                <p className="text-[9px] text-gray-400 uppercase font-bold">Amount</p>
                <p className="text-red-600 font-bold mt-1">{fmtCurrency(viewExpense.amount)}</p>
              </div>
              <div>
                <p className="text-[9px] text-gray-400 uppercase font-bold">Date</p>
                <p className="text-gray-700 mt-1">{viewExpense.date}</p>
              </div>
              <div>
                <p className="text-[9px] text-gray-400 uppercase font-bold">Payment Status</p>
                <span className={`inline-block mt-1 text-[9px] px-2 py-0.5 rounded-full border font-bold capitalize ${paymentStatusClass(resolvePaymentStatus(viewExpense))}`}>
                  {paymentStatusLabels[resolvePaymentStatus(viewExpense)]}
                </span>
              </div>
              <div className="col-span-2">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Payment Method</p>
                <p className="text-gray-700 mt-1">{resolvePaymentLabel(viewExpense.paymentMethod)}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[9px] text-gray-400 uppercase font-bold">Vendor</p>
                <p className="text-gray-700 mt-1">{viewExpense.vendor || "—"}</p>
              </div>
              {viewExpense.invoiceNumber && (
                <div className="col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase font-bold">Invoice Number</p>
                  <p className="text-gray-700 mt-1">{viewExpense.invoiceNumber}</p>
                </div>
              )}
              {viewExpense.notes && (
                <div className="col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase font-bold">Notes</p>
                  <p className="text-gray-600 mt-1 bg-gray-50 rounded-lg p-2">{viewExpense.notes}</p>
                </div>
              )}
            </div>
            <div className="flex justify-end mt-4 pt-4 border-t border-gray-100">
              <button type="button" onClick={() => setViewExpense(null)} className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs">Close</button>
            </div>
          </div>
        </div>
      )}

      {expenseToDelete && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-sm shadow-xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-gray-900 text-sm font-bold">Delete Expense?</h3>
            <p className="text-xs text-gray-500 mt-2 mb-5">
              Remove <span className="font-bold text-gray-800">"{expenseToDelete.description}"</span>? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setExpenseToDelete(null)} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
              <button type="button" onClick={() => deleteExpense(expenseToDelete.id)} className="flex-1 py-2 rounded-xl bg-red-500 text-white text-xs">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
