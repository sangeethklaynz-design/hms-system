import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, X, Search, AlertTriangle, ChevronDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { createExpenseSchema } from "../../validations/expensesSchema";
import { useOutletContext } from "react-router";
import { AnimatedValue } from "../hooks/useCountUp";
import { ActionMenu } from "./ActionMenu";

const expenseCategories = ["utilities", "supplies", "maintenance", "payroll", "marketing", "other"];

const categoryLabels = {
  utilities: "Utilities (Electricity & Water)",
  supplies: "Linens, Toiletries & Guest Supplies",
  maintenance: "Room & AC Maintenance",
  payroll: "Employee Payroll",
  marketing: "OTA & Marketing Ads",
  other: "Other Expenses",
};

const paymentMethods = ["cash", "card", "check", "bank_transfer"];
const paymentLabels = {
  cash: "Cash",
  card: "Card",
  check: "Cheque",
  bank_transfer: "Bank Transfer",
};

const paymentStatuses = ["paid", "unpaid", "upcoming"];
const paymentStatusLabels = {
  paid: "Paid",
  unpaid: "Unpaid",
  upcoming: "Upcoming",
};

const PIE_COLORS = ["#fde047", "#01052a", "#ec4899", "#10b981", "#f59e0b", "#6b7280"];

function normalizePaymentMethod(method = "cash") {
  const value = String(method).toLowerCase().replace(/\s+/g, "_");
  return paymentMethods.includes(value) ? value : "cash";
}

function resolvePaymentLabel(method) {
  return paymentLabels[normalizePaymentMethod(method)];
}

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

function isManualExpense(exp) {
  return (exp.source || "manual") !== "inventory";
}

function generateExpenseInvoice(list) {
  const existing = list
    .map((e) => e.invoiceNumber || "")
    .filter((r) => r.startsWith("EXP-"))
    .map((r) => parseInt(r.replace("EXP-", ""), 10))
    .filter((n) => !isNaN(n));
  const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `EXP-${String(next).padStart(4, "0")}`;
}

export function Expenses() {
  const { expenseList, setExpenseList, triggerToast } = useOutletContext();
  const [catFilter, setCatFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewExpense, setViewExpense] = useState(null);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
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
      staffPaymentType: "salary",
      expenseDate: new Date().toISOString().slice(0, 10),
      invoiceNumber: "",
      notes: "",
    },
  });

  const selectedCategory = watch("category");

  const filtered = expenseList.filter((e) => {
    const matchCat = catFilter === "All" || e.category.toLowerCase() === catFilter.toLowerCase();
    const matchStatus = statusFilter === "All" || resolvePaymentStatus(e) === statusFilter;
    const matchSearch =
      e.description.toLowerCase().includes(search.toLowerCase()) ||
      (e.vendor ?? "").toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStatus && matchSearch;
  });

  const totalExpenseVal = expenseList.reduce((s, e) => s + e.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayTotalVal = expenseList.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);

  const updatePaymentStatus = (id, paymentStatus) => {
    setExpenseList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paymentStatus } : item))
    );
  };

  const onSubmit = (data) => {
    if (editingExpense && !isManualExpense(editingExpense)) return;

    const exp = {
      id: editingExpense?.id || `exp${Date.now()}`,
      category: data.category,
      description: data.description,
      amount: Number(data.amount),
      date: data.expenseDate,
      paymentMethod: data.paymentMethod,
      paymentStatus: editingExpense ? resolvePaymentStatus(editingExpense) : "unpaid",
      vendor: data.vendor || "",
      staffName: data.category === "payroll" ? data.staffName || "" : "",
      staffPaymentType: data.category === "payroll" ? data.staffPaymentType || "salary" : "",
      invoiceNumber: editingExpense?.invoiceNumber || generateExpenseInvoice(expenseList),
      notes: data.notes || "",
      source: editingExpense?.source || "manual",
    };

    setExpenseList((prev) =>
      editingExpense
        ? prev.map((item) => (item.id === editingExpense.id ? exp : item))
        : [exp, ...prev]
    );

    setShowAdd(false);
    setEditingExpense(null);
    reset();
    triggerToast("stock", editingExpense ? "Expense Updated" : "Expense Recorded", `${data.description} recorded successfully.`);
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
      staffPaymentType: "salary",
      expenseDate: new Date().toISOString().slice(0, 10),
      invoiceNumber: "",
      notes: "",
    });
    setShowAdd(true);
  };

  const handleEdit = (exp) => {
    if (!isManualExpense(exp)) return;
    setEditingExpense(exp);
    setShowAdd(true);
    setValue("description", exp.description);
    setValue("amount", exp.amount);
    setValue("category", expenseCategories.includes(exp.category.toLowerCase()) ? exp.category.toLowerCase() : "other");
    setValue("paymentMethod", normalizePaymentMethod(exp.paymentMethod));
    setValue("vendor", exp.vendor || "");
    setValue("staffName", exp.staffName || "");
    setValue("staffPaymentType", exp.staffPaymentType || "salary");
    setValue("expenseDate", exp.date);
    setValue("invoiceNumber", exp.invoiceNumber || "");
    setValue("notes", exp.notes || "");
  };

  const handleDelete = (id, desc, exp) => {
    if (exp && !isManualExpense(exp)) return;
    setExpenseToDelete({ id, description: desc });
    setViewExpense(null);
    setActiveMenuId(null);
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

  const closeAddModal = () => {
    setShowAdd(false);
    setEditingExpense(null);
    reset();
  };

  const categoriesSum = expenseList.reduce((acc, exp) => {
    const cat = expenseCategories.includes(exp.category.toLowerCase()) ? exp.category.toLowerCase() : "other";
    acc[cat] = (acc[cat] || 0) + exp.amount;
    return acc;
  }, {});

  const chartData = Object.keys(categoryLabels).map((cat) => ({
    name: cat.charAt(0).toUpperCase() + cat.slice(1),
    amount: categoriesSum[cat] || 0,
  }));

  const pieData = chartData.filter((d) => d.amount > 0);

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Expenses", rawValue: totalExpenseVal, color: "text-gray-800", delay: 0 },
          { label: "Today's Expenses", rawValue: todayTotalVal, color: "text-red-650", delay: 120 },
          { label: "Total Vouchers", rawValue: expenseList.length, color: "text-amber-600", delay: 240 },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-semibold ${s.color}`}>
              {s.label === "Total Vouchers" ? (
                <AnimatedValue value={s.rawValue} delay={s.delay} />
              ) : (
                <><span className="text-sm mr-0.5">LKR</span><AnimatedValue value={s.rawValue} isCurrency={true} delay={s.delay} /></>
              )}
            </p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-gray-850 text-sm font-bold">Expenses by Category</h2>
              <p className="text-[10px] text-gray-400 mt-0.5">Expense share mapped to categories</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={48} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 9 }} axisLine={false} tickLine={false} padding={{ left: 15, right: 15 }} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `LKR${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={({ active, payload }) => active && payload?.length ? (
                <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                  <p className="text-gray-800 text-[10px] font-bold">{payload[0].payload.name}</p>
                  <p className="text-amber-500 font-bold text-xs mt-0.5">Amount: {fmtCurrency(payload[0].value)}</p>
                </div>
              ) : null} />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} fill="url(#expenseCategoryGrad)" isAnimationActive animationBegin={200} animationDuration={1400} animationEasing="ease-out" />
              <defs>
                <linearGradient id="expenseCategoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#eab308" stopOpacity={1} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-gray-800 text-sm font-semibold mb-1">Expense Structure</h3>
          <p className="text-[10px] text-gray-400 mb-3">Share by category</p>
          {pieData.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">No expense data yet</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} dataKey="amount" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={72} paddingAngle={2} isAnimationActive>
                    {pieData.map((_, i) => (
                      <Cell key={pieData[i].name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={({ active, payload }) => active && payload?.length ? (
                    <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                      <p className="text-gray-800 text-[10px] font-bold">{payload[0].name}</p>
                      <p className="text-amber-500 font-bold text-xs mt-0.5">{fmtCurrency(payload[0].value)}</p>
                    </div>
                  ) : null} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2 max-h-24 overflow-y-auto pr-1">
                {pieData.map((d, i) => {
                  const pct = totalExpenseVal > 0 ? (d.amount / totalExpenseVal) * 100 : 0;
                  return (
                    <div key={d.name} className="flex justify-between items-center text-[10px]">
                      <span className="flex items-center gap-1.5 text-gray-500 font-medium">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {d.name}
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

      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Expense Registry</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Record operational vouchers, utility payments, and payroll details</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search description/vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-48 shadow-sm transition-all"
            />
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Statuses</option>
              {paymentStatuses.map((s) => (
                <option key={s} value={s}>{paymentStatusLabels[s]}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>
          <div className="relative">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Categories</option>
              {expenseCategories.map((cat) => (
                <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-purple-600/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={11} /> Add Expense
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Invoice No.</th>
                <th className="py-3 px-4 text-center">Description</th>
                <th className="py-3 px-4 text-center">Category</th>
                <th className="py-3 px-4 text-center">Amount</th>
                <th className="py-3 px-4 text-center">Date</th>
                <th className="py-3 px-4 text-center">Payment Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">No expense records found</td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const status = resolvePaymentStatus(item);
                  const manual = isManualExpense(item);
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-gray-500 text-[10px] font-semibold text-center">{item.invoiceNumber || "—"}</td>
                      <td className="py-3.5 px-4 font-bold text-gray-900 text-center">
                        <div>{item.description}</div>
                        {!manual && (
                          <span className="inline-block mt-1 text-[8px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold uppercase tracking-wide">
                            From inventory
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 text-[10px] text-center">
                        {categoryLabels[item.category.toLowerCase()] || item.category}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-gray-800 text-center">{fmtCurrency(item.amount)}</td>
                      <td className="py-3.5 px-4 text-gray-400 text-center">{new Date(item.date).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="relative inline-block">
                          <select
                            value={status}
                            onChange={(e) => updatePaymentStatus(item.id, e.target.value)}
                            className={`appearance-none cursor-pointer pl-2.5 pr-6 py-0.5 rounded-lg text-[9px] font-bold border outline-none focus:ring-1 focus:ring-amber-300 ${paymentStatusClass(status)}`}
                          >
                            {paymentStatuses.map((s) => (
                              <option key={s} value={s}>{paymentStatusLabels[s]}</option>
                            ))}
                          </select>
                          <ChevronDown size={9} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 opacity-60" />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <ActionMenu
                          open={activeMenuId === item.id}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => handleMenuToggle(e, item.id)}
                          onView={() => setViewExpense(item)}
                          onEdit={manual ? () => { setViewExpense(null); handleEdit(item); setActiveMenuId(null); } : undefined}
                          onDelete={manual ? () => handleDelete(item.id, item.description, item) : undefined}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit — default modal shell */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={closeAddModal} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <div className="text-center w-full pr-6">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">
                  {editingExpense ? "Edit Expense" : "Add Expense"}
                </h3>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {editingExpense ? "Update voucher details" : "Record a new operational expense voucher"}
                </p>
              </div>
              <button type="button" onClick={closeAddModal} className="text-gray-400 hover:text-gray-655 absolute right-6 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Description *</label>
                <input
                  type="text"
                  {...register("description")}
                  placeholder="e.g. Toiletries restocking"
                  className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all ${errors.description ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.description && <p className="text-[9px] text-red-500 mt-1">{errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Amount (LKR) *</label>
                  <input
                    type="number"
                    step="any"
                    {...register("amount", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 ${errors.amount ? "border-red-400" : "border-gray-200"}`}
                  />
                  {errors.amount && <p className="text-[9px] text-red-500 mt-1">{errors.amount.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Expense Date *</label>
                  <input
                    type="date"
                    {...register("expenseDate")}
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 ${errors.expenseDate ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Category *</label>
                  <select {...register("category")} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-purple-500">
                    {expenseCategories.map((c) => <option key={c} value={c}>{categoryLabels[c] || c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Payment Method *</label>
                  <select {...register("paymentMethod")} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-purple-500">
                    {paymentMethods.map((m) => <option key={m} value={m}>{paymentLabels[m]}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Vendor / Payee *</label>
                <input
                  type="text"
                  {...register("vendor")}
                  placeholder="e.g. Ceylon Electricity Board"
                  className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 ${errors.vendor ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.vendor && <p className="text-[9px] text-red-500 mt-1">{errors.vendor.message}</p>}
              </div>
              {selectedCategory === "payroll" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Staff Name</label>
                    <input type="text" {...register("staffName")} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Payment Type</label>
                    <select {...register("staffPaymentType")} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500">
                      <option value="daily">Daily</option>
                      <option value="advance">Advance</option>
                      <option value="salary">Salary</option>
                    </select>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Description / Notes</label>
                <textarea
                  rows={3}
                  {...register("notes")}
                  placeholder="Add extra details about this expense..."
                  className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none resize-none focus:bg-white focus:border-purple-500 ${errors.notes ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.notes && <p className="text-[9px] text-red-500 mt-1">{errors.notes.message}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeAddModal} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all">
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all shadow-md shadow-purple-600/10">
                  {editingExpense ? "Save Changes" : "Add Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details — default modal shell */}
      {viewExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setViewExpense(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <div className="text-center w-full pr-6">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">Expense Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Voucher reference information</p>
              </div>
              <button type="button" onClick={() => setViewExpense(null)} className="text-gray-400 hover:text-gray-655 absolute right-6 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {!isManualExpense(viewExpense) && (
                <div className="text-[10px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 font-medium">
                  This expense was synced from Inventory and cannot be edited or deleted here.
                </div>
              )}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
                <div className="col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Description</p>
                  <p className="text-gray-900 mt-1 font-bold">{viewExpense.description}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Category</p>
                  <p className="text-gray-700 mt-1 font-bold">{categoryLabels[viewExpense.category.toLowerCase()] || viewExpense.category}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Total Amount</p>
                  <p className="text-rose-600 mt-1 font-bold text-sm">{fmtCurrency(viewExpense.amount)}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Expense Date</p>
                  <p className="text-gray-700 mt-1 font-semibold">{new Date(viewExpense.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Status</p>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${paymentStatusClass(resolvePaymentStatus(viewExpense))}`}>
                    {paymentStatusLabels[resolvePaymentStatus(viewExpense)]}
                  </span>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Method</p>
                  <p className="text-gray-700 mt-1 font-semibold">{resolvePaymentLabel(viewExpense.paymentMethod)}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Source</p>
                  <p className="text-gray-700 mt-1 font-semibold capitalize">{viewExpense.source === "inventory" ? "Inventory" : "Expenses tab"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Vendor / Payee</p>
                  <p className="text-gray-800 mt-1 font-semibold">{viewExpense.vendor || "—"}</p>
                </div>
                {viewExpense.category?.toLowerCase() === "payroll" && (
                  <>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Staff Name</p>
                      <p className="text-gray-800 mt-1 font-bold">{viewExpense.staffName || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Type</p>
                      <p className="text-gray-800 mt-1 font-semibold uppercase">{viewExpense.staffPaymentType || "—"}</p>
                    </div>
                  </>
                )}
                {viewExpense.invoiceNumber && (
                  <div className="col-span-2">
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Invoice / Bill Number</p>
                    <p className="text-gray-700 mt-1 font-semibold">{viewExpense.invoiceNumber}</p>
                  </div>
                )}
                {viewExpense.notes && (
                  <div className="col-span-2">
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Description / Notes</p>
                    <p className="text-gray-600 mt-1 font-medium bg-gray-50 border border-gray-100 rounded-xl p-2.5 leading-relaxed">{viewExpense.notes}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 pb-5 pt-2 border-t border-gray-50 shrink-0">
              <button
                type="button"
                onClick={() => setViewExpense(null)}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all shadow-md shadow-purple-600/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {expenseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setExpenseToDelete(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm flex flex-col p-6 text-center text-gray-700 animate-slide-up">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-gray-900 text-sm font-bold">Delete Expense Record</h3>
            <p className="text-[10px] text-gray-400 mt-0.5">Warning action confirmation</p>
            <p className="text-xs text-gray-600 leading-relaxed my-5 font-medium">
              Are you sure you want to delete the expense for <span className="font-bold text-gray-900">"{expenseToDelete.description}"</span>?
              This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setExpenseToDelete(null)} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpenseList((prev) => prev.filter((item) => item.id !== expenseToDelete.id));
                  triggerToast("stock", "Expense Deleted", `Removed expense for "${expenseToDelete.description}"`);
                  setExpenseToDelete(null);
                }}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-md shadow-red-500/10"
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
