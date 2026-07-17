import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, X, Search, AlertTriangle, ChevronDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { createIncomeSchema } from "../../validations/incomeSchema";
import { useOutletContext } from "react-router";
import { AnimatedValue } from "../hooks/useCountUp";
import { ActionMenu } from "./ActionMenu";

const incomeCategories = ["rooms", "restaurant", "other"];

const categoryLabels = {
  rooms: "Rooms",
  restaurant: "Restaurant",
  other: "Other Services",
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

const PIE_COLORS = ["#01052a", "#10b981", "#f59e0b"];

function normalizePaymentMethod(method = "cash") {
  const value = String(method).toLowerCase().replace(/\s+/g, "_");
  return paymentMethods.includes(value) ? value : "cash";
}

function resolvePaymentLabel(method) {
  return paymentLabels[normalizePaymentMethod(method)];
}

function resolvePaymentStatus(item) {
  if (item.paymentStatus && paymentStatuses.includes(item.paymentStatus)) return item.paymentStatus;
  const today = new Date().toISOString().slice(0, 10);
  return item.date > today ? "upcoming" : "paid";
}

function paymentStatusClass(status) {
  if (status === "paid") return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (status === "unpaid") return "text-red-700 bg-red-50 border-red-200";
  if (status === "upcoming") return "text-blue-700 bg-blue-50 border-blue-200";
  return "text-gray-600 bg-gray-100 border-gray-200";
}

function isManualIncome(item) {
  return (item.source || "manual") === "manual";
}

function generateIncomeInvoice(list) {
  const existing = list
    .map((i) => i.reference || "")
    .filter((r) => r.startsWith("INC-"))
    .map((r) => parseInt(r.replace("INC-", ""), 10))
    .filter((n) => !isNaN(n));
  const next = existing.length > 0 ? Math.max(...existing) + 1 : 1;
  return `INC-${String(next).padStart(4, "0")}`;
}

export function Income() {
  const { incomeList, setIncomeList, triggerToast } = useOutletContext();
  const [catFilter, setCatFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
  const [viewIncome, setViewIncome] = useState(null);
  const [incomeToDelete, setIncomeToDelete] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm({
    resolver: zodResolver(createIncomeSchema),
    defaultValues: {
      description: "",
      amount: 0,
      category: "rooms",
      paymentMethod: "cash",
      sourceLabel: "",
      incomeDate: new Date().toISOString().slice(0, 10),
      notes: "",
    },
  });

  const filtered = incomeList.filter((e) => {
    const matchCat = catFilter === "All" || e.category === catFilter;
    const matchStatus = statusFilter === "All" || resolvePaymentStatus(e) === statusFilter;
    const matchSearch =
      e.description.toLowerCase().includes(search.toLowerCase()) ||
      (e.sourceLabel ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (e.reference ?? "").toLowerCase().includes(search.toLowerCase());
    return matchCat && matchStatus && matchSearch;
  });

  const totalIncomeVal = incomeList.reduce((s, e) => s + e.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayTotalVal = incomeList.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);

  const updatePaymentStatus = (id, paymentStatus) => {
    const item = incomeList.find((i) => i.id === id);
    if (item && !isManualIncome(item)) return;
    setIncomeList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paymentStatus } : item))
    );
  };

  const onSubmit = (data) => {
    if (editingIncome && !isManualIncome(editingIncome)) return;

    const record = {
      id: editingIncome?.id || `inc${Date.now()}`,
      category: data.category,
      description: data.description,
      amount: Number(data.amount),
      date: data.incomeDate,
      paymentMethod: data.paymentMethod,
      paymentStatus: editingIncome ? resolvePaymentStatus(editingIncome) : "unpaid",
      sourceLabel: data.sourceLabel || categoryLabels[data.category],
      reference: editingIncome?.reference || generateIncomeInvoice(incomeList),
      notes: data.notes || "",
      source: editingIncome?.source || "manual",
    };

    setIncomeList((prev) =>
      editingIncome
        ? prev.map((item) => (item.id === editingIncome.id ? record : item))
        : [record, ...prev]
    );

    setShowAdd(false);
    setEditingIncome(null);
    reset();
    triggerToast("stock", editingIncome ? "Income Updated" : "Income Recorded", `${data.description} recorded successfully.`);
  };

  const openAddModal = () => {
    setEditingIncome(null);
    reset({
      description: "",
      amount: 0,
      category: "rooms",
      paymentMethod: "cash",
      sourceLabel: "",
      incomeDate: new Date().toISOString().slice(0, 10),
      notes: "",
    });
    setShowAdd(true);
  };

  const handleEdit = (item) => {
    if (!isManualIncome(item)) return;
    setEditingIncome(item);
    setShowAdd(true);
    setValue("description", item.description);
    setValue("amount", item.amount);
    setValue("category", item.category);
    setValue("paymentMethod", normalizePaymentMethod(item.paymentMethod));
    setValue("sourceLabel", item.sourceLabel || "");
    setValue("incomeDate", item.date);
    setValue("notes", item.notes || "");
  };

  const handleDelete = (id, desc, item) => {
    if (item && !isManualIncome(item)) return;
    setIncomeToDelete({ id, description: desc });
    setViewIncome(null);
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
    setEditingIncome(null);
    reset();
  };

  const categoriesSum = incomeList.reduce((acc, item) => {
    const cat = incomeCategories.includes(item.category) ? item.category : "other";
    acc[cat] = (acc[cat] || 0) + item.amount;
    return acc;
  }, {});

  const chartData = incomeCategories.map((cat) => ({
    name: categoryLabels[cat],
    amount: categoriesSum[cat] || 0,
  }));

  const pieData = chartData.filter((d) => d.amount > 0);

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Income", rawValue: totalIncomeVal, color: "text-emerald-700", delay: 0 },
          { label: "Today's Income", rawValue: todayTotalVal, color: "text-gray-800", delay: 120 },
          { label: "Total Entries", rawValue: incomeList.length, color: "text-amber-600", delay: 240 },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-semibold ${s.color}`}>
              {s.label === "Total Entries" ? (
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
          <div className="mb-5">
            <h2 className="text-gray-850 text-sm font-bold">Income by Category</h2>
            <p className="text-[10px] text-gray-400 mt-0.5">Rooms, restaurant, and other services</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={48} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 9 }} axisLine={false} tickLine={false} padding={{ left: 15, right: 15 }} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `LKR${(v / 1000).toFixed(0)}k`} />
              <Tooltip content={({ active, payload }) => active && payload?.length ? (
                <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                  <p className="text-gray-800 text-[10px] font-bold">{payload[0].payload.name}</p>
                  <p className="text-emerald-600 font-bold text-xs mt-0.5">Amount: {fmtCurrency(payload[0].value)}</p>
                </div>
              ) : null} />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} fill="url(#incomeCategoryGrad)" isAnimationActive animationBegin={200} animationDuration={1400} animationEasing="ease-out" />
              <defs>
                <linearGradient id="incomeCategoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6ee7b7" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={1} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-gray-800 text-sm font-semibold mb-1">Income Structure</h3>
          <p className="text-[10px] text-gray-400 mb-3">Share by category</p>
          {pieData.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">No income data yet</p>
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
                      <p className="text-emerald-600 font-bold text-xs mt-0.5">{fmtCurrency(payload[0].value)}</p>
                    </div>
                  ) : null} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2 max-h-24 overflow-y-auto pr-1">
                {pieData.map((d, i) => {
                  const pct = totalIncomeVal > 0 ? (d.amount / totalIncomeVal) * 100 : 0;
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
          <h2 className="text-gray-900 text-sm font-bold">Income Registry</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Track hotel income from rooms, restaurant, and other services</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-48 shadow-sm transition-all"
            />
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 appearance-none cursor-pointer shadow-sm focus:border-amber-400"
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
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 appearance-none cursor-pointer shadow-sm focus:border-amber-400"
            >
              <option value="All">All Categories</option>
              {incomeCategories.map((cat) => (
                <option key={cat} value={cat}>{categoryLabels[cat]}</option>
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
            <Plus size={11} /> Add Income
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Invoice No.</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">No income records found</td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const status = resolvePaymentStatus(item);
                  const manual = isManualIncome(item);
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-gray-500 text-[10px] font-semibold">{item.reference || "—"}</td>
                      <td className="py-3.5 px-4 font-bold text-gray-900">{item.description}</td>
                      <td className="py-3.5 px-4 text-gray-500 text-[10px]">{categoryLabels[item.category] || item.category}</td>
                      <td className="py-3.5 px-4 font-bold text-emerald-700">{fmtCurrency(item.amount)}</td>
                      <td className="py-3.5 px-4 text-gray-400">{new Date(item.date).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4">
                        {manual ? (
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
                        ) : (
                          <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${paymentStatusClass(status)}`}>
                            {paymentStatusLabels[status]}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <ActionMenu
                          open={activeMenuId === item.id}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => handleMenuToggle(e, item.id)}
                          onView={() => setViewIncome(item)}
                          onEdit={manual ? () => { setViewIncome(null); handleEdit(item); setActiveMenuId(null); } : undefined}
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

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={closeAddModal} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <div className="text-center w-full pr-6">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">
                  {editingIncome ? "Edit Income" : "Add Income"}
                </h3>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {editingIncome ? "Update income entry details" : "Record income from rooms, restaurant, or other services"}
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
                  placeholder="e.g. Deluxe DX02 - Thomas Jussy"
                  className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 ${errors.description ? "border-red-400" : "border-gray-200"}`}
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
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500 ${errors.amount ? "border-red-400" : "border-gray-200"}`}
                  />
                  {errors.amount && <p className="text-[9px] text-red-500 mt-1">{errors.amount.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Income Date *</label>
                  <input type="date" {...register("incomeDate")} className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500 ${errors.incomeDate ? "border-red-400" : "border-gray-200"}`} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Category *</label>
                  <select {...register("category")} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500">
                    {incomeCategories.map((c) => <option key={c} value={c}>{categoryLabels[c]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Payment Method *</label>
                  <select {...register("paymentMethod")} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500">
                    {paymentMethods.map((m) => <option key={m} value={m}>{paymentLabels[m]}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Source Label</label>
                <input type="text" {...register("sourceLabel")} placeholder="e.g. Room DX02 / Spa" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-purple-500" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Description / Notes</label>
                <textarea rows={3} {...register("notes")} placeholder="Add extra details about this income..." className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2 text-xs outline-none resize-none focus:border-purple-500 ${errors.notes ? "border-red-400" : "border-gray-200"}`} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeAddModal} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-md shadow-purple-600/10">
                  {editingIncome ? "Save Changes" : "Add Income"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewIncome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setViewIncome(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <div className="text-center w-full pr-6">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">Income Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Income record information</p>
              </div>
              <button type="button" onClick={() => setViewIncome(null)} className="text-gray-400 hover:text-gray-655 absolute right-6 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {!isManualIncome(viewIncome) && (
                <div className="text-[10px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 font-medium">
                  This income was generated from billing and cannot be edited here.
                </div>
              )}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
                <div className="col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Invoice Number</p>
                  <p className="text-gray-900 mt-1 font-bold">{viewIncome.reference || "—"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Description</p>
                  <p className="text-gray-900 mt-1 font-bold">{viewIncome.description}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Category</p>
                  <p className="text-gray-700 mt-1 font-bold">{categoryLabels[viewIncome.category] || viewIncome.category}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Amount</p>
                  <p className="text-emerald-700 mt-1 font-bold text-sm">{fmtCurrency(viewIncome.amount)}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Date</p>
                  <p className="text-gray-700 mt-1 font-semibold">{new Date(viewIncome.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Status</p>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${paymentStatusClass(resolvePaymentStatus(viewIncome))}`}>
                    {paymentStatusLabels[resolvePaymentStatus(viewIncome)]}
                  </span>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Method</p>
                  <p className="text-gray-700 mt-1 font-semibold">{resolvePaymentLabel(viewIncome.paymentMethod)}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Source Label</p>
                  <p className="text-gray-700 mt-1 font-semibold">{viewIncome.sourceLabel || "—"}</p>
                </div>
                {viewIncome.notes && (
                  <div className="col-span-2">
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Description / Notes</p>
                    <p className="text-gray-600 mt-1 font-medium bg-gray-50 border border-gray-100 rounded-xl p-2.5 leading-relaxed">{viewIncome.notes}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 pb-5 pt-2 border-t border-gray-50 shrink-0">
              <button
                type="button"
                onClick={() => setViewIncome(null)}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-md shadow-purple-600/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {incomeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setIncomeToDelete(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm flex flex-col p-6 text-center text-gray-700 animate-slide-up">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-gray-900 text-sm font-bold">Delete Income Record</h3>
            <p className="text-[10px] text-gray-400 mt-0.5">Warning action confirmation</p>
            <p className="text-xs text-gray-600 leading-relaxed my-5 font-medium">
              Are you sure you want to delete income for <span className="font-bold text-gray-900">"{incomeToDelete.description}"</span>?
              This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setIncomeToDelete(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIncomeList((prev) => prev.filter((item) => item.id !== incomeToDelete.id));
                  triggerToast("stock", "Income Deleted", `Removed income for "${incomeToDelete.description}"`);
                  setIncomeToDelete(null);
                }}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer"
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
