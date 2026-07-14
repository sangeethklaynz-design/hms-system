import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, X, Search, Pencil, Trash2, TrendingDown, ChevronDown, AlertTriangle, Calendar, Receipt, Eye } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { createExpenseSchema } from "../../validations/expensesSchema";
import { useOutletContext } from "react-router";
import { AnimatedValue } from "../hooks/useCountUp";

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

export function Expenses() {
  const { expenseList, setExpenseList, triggerToast } = useOutletContext();
  const [catFilter, setCatFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewExpense, setViewExpense] = useState(null);
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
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

  const filtered = expenseList.filter((e) => {
    const matchCat = catFilter === "All" || e.category.toLowerCase() === catFilter.toLowerCase();
    const matchSearch = 
      e.description.toLowerCase().includes(search.toLowerCase()) || 
      (e.vendor ?? "").toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const totalExpenseVal = expenseList.reduce((s, e) => s + e.amount, 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayTotalVal = expenseList.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);

  const onSubmit = (data) => {
    const exp = {
      id: editingExpense?.id || `exp${Date.now()}`,
      category: data.category,
      description: data.description,
      amount: Number(data.amount),
      date: data.expenseDate,
      paymentMethod: data.paymentMethod,
      vendor: data.vendor || "",
      staffName: data.category === "payroll" ? data.staffName || "" : "",
      staffPaymentType: data.category === "payroll" ? data.staffPaymentType || "salary" : "",
      invoiceNumber: data.invoiceNumber || "",
      notes: data.notes || "",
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

  const handleEdit = (exp) => {
    setEditingExpense(exp);
    setShowAdd(true);
    setValue("description", exp.description);
    setValue("amount", exp.amount);
    setValue("category", exp.category.toLowerCase());
    setValue("paymentMethod", exp.paymentMethod);
    setValue("vendor", exp.vendor);
    setValue("staffName", exp.staffName || "");
    setValue("staffPaymentType", exp.staffPaymentType || "salary");
    setValue("expenseDate", exp.date);
    setValue("invoiceNumber", exp.invoiceNumber || "");
    setValue("notes", exp.notes || "");
  };

  const handleDelete = (id, desc) => {
    setExpenseToDelete({ id, description: desc });
    setViewExpense(null);
  };

  // Process data for category breakdown chart
  const categoriesSum = expenseList.reduce((acc, exp) => {
    const cat = exp.category.toLowerCase();
    acc[cat] = (acc[cat] || 0) + exp.amount;
    return acc;
  }, {});

  const chartData = Object.keys(categoryLabels).map((cat) => ({
    name: cat.charAt(0).toUpperCase() + cat.slice(1),
    amount: categoriesSum[cat] || 0,
  }));

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
      
      {/* Top Total Statistics */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Expenses",  rawValue: totalExpenseVal,    suffix: "",  color: "text-gray-800",   delay: 0   },
          { label: "Today's Expenses", rawValue: todayTotalVal,     suffix: "",  color: "text-red-650",   delay: 120 },
          { label: "Total Vouchers",   rawValue: expenseList.length, suffix: "", color: "text-amber-600", delay: 240 },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-semibold ${s.color}`}>
              {s.label === "Total Vouchers" ? (
                <AnimatedValue value={s.rawValue} delay={s.delay} />
              ) : (
                <><span className="text-sm mr-0.5">Rs.</span><AnimatedValue value={s.rawValue} isCurrency={true} delay={s.delay} /></>
              )}
            </p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Panel */}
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
              <XAxis 
                dataKey="name" 
                tick={{ fill: "#9ca3af", fontSize: 9 }} 
                axisLine={false} 
                tickLine={false} 
                padding={{ left: 15, right: 15 }}
              />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v/1000).toFixed(0)}k`} />
              <Tooltip content={({ active, payload }) => active && payload?.length ? (
                <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                  <p className="text-gray-800 text-[10px] font-bold">{payload[0].payload.name}</p>
                  <p className="text-amber-500 font-bold text-xs mt-0.5">Amount: {fmtCurrency(payload[0].value)}</p>
                </div>
              ) : null} />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} fill="url(#expenseCategoryGrad)" isAnimationActive={true} animationBegin={200} animationDuration={1400} animationEasing="ease-out" />
              <defs>
                <linearGradient id="expenseCategoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#eab308" stopOpacity={1} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="text-gray-800 text-sm font-semibold">Expense Structure</h3>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {chartData.map((d) => {
              const pct = totalExpenseVal > 0 ? (d.amount / totalExpenseVal) * 100 : 0;
              return (
                <div key={d.name} className="flex justify-between items-center text-xs">
                  <span className="text-gray-500 font-medium">{d.name}</span>
                  <span className="font-bold text-gray-800">{fmtCurrency(d.amount)} <span className="text-[9px] text-gray-400 font-normal">({pct.toFixed(0)}%)</span></span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filters and List */}
      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Expense Registry</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Record operational vouchers, utility payments, and payroll details</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar inside view */}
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

          {/* Category Dropdown */}
          <div className="relative">
            <select 
              value={catFilter} 
              onChange={(e) => setCatFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Categories</option>
              {expenseCategories.map(cat => (
                <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>

          <button 
            onClick={() => {
              setEditingExpense(null);
              reset();
              setShowAdd(true);
            }}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={11} /> Add Expense
          </button>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Description</th>
                <th className="py-3 px-4 text-center">Category</th>
                <th className="py-3 px-4 text-center">Amount</th>
                <th className="py-3 px-4 text-center">Date</th>
                <th className="py-3 px-4 text-center">Payment Mode</th>
                <th className="py-3 px-4 text-center">Vendor</th>
                <th className="py-3 px-4 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">No expense records found</td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{item.description}</td>
                    <td className="py-3.5 px-4 text-gray-500 text-[10px] text-center">
                      {categoryLabels[item.category.toLowerCase()] || item.category}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-800 text-center">{fmtCurrency(item.amount)}</td>
                    <td className="py-3.5 px-4 text-gray-400 text-center">{new Date(item.date).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border text-emerald-600 bg-emerald-50 border-emerald-200">
                        {paymentLabels[item.paymentMethod.toLowerCase()] || item.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 text-center">{item.vendor || "—"}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setViewExpense(item)}
                        className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Overlay Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">
                {editingExpense ? "Edit Expense Entry" : "Record Expense Voucher"}
              </h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={15} /></button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Description</label>
                <input
                  type="text"
                  {...register("description")}
                  placeholder="e.g. Toiletries restocking"
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${errors.description ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.description && <p className="text-[9px] text-red-500 mt-1">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Amount (Rs.)</label>
                  <input
                    type="number"
                    step="any"
                    {...register("amount", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none ${errors.amount ? "border-red-400" : "border-gray-200"}`}
                  />
                  {errors.amount && <p className="text-[9px] text-red-500 mt-1">{errors.amount.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Expense Date</label>
                  <input
                    type="text"
                    {...register("expenseDate")}
                    placeholder="YYYY-MM-DD"
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none ${errors.expenseDate ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category</label>
                  <select
                    {...register("category")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {expenseCategories.map(c => <option key={c} value={c}>{categoryLabels[c] || c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Payment Method</label>
                  <select
                    {...register("paymentMethod")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {paymentMethods.map(m => <option key={m} value={m}>{paymentLabels[m] || m}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Vendor / Payee</label>
                <input
                  type="text"
                  {...register("vendor")}
                  placeholder="e.g. Ceylon Electricity Board"
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${errors.vendor ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.vendor && <p className="text-[9px] text-red-500 mt-1">{errors.vendor.message}</p>}
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-md"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details modal overlay */}
      {viewExpense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setViewExpense(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700 transform transition-all duration-300 scale-100 animate-slide-up">
            <div className="flex justify-between items-center pb-4 border-b border-gray-50 mb-4">
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Expense Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Voucher Reference Information</p>
              </div>
              <button 
                onClick={() => setViewExpense(null)}
                className="text-gray-400 hover:text-gray-600 p-1.5 hover:bg-gray-50 rounded-xl transition-all cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs pb-2">
              <div className="col-span-2">
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Description</p>
                <p className="text-gray-955 mt-1 font-bold">{viewExpense.description}</p>
              </div>
              <div>
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Category</p>
                <p className="text-gray-700 mt-1 font-bold">{categoryLabels[viewExpense.category.toLowerCase()] || viewExpense.category}</p>
              </div>
              <div>
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Total Amount</p>
                <p className="text-rose-600 mt-1 font-bold text-sm">{fmtCurrency(viewExpense.amount)}</p>
              </div>
              <div className="border-t border-gray-200/50 pt-2.5">
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Expense Date</p>
                <p className="text-gray-700 mt-1 font-sans font-semibold">{new Date(viewExpense.date).toLocaleDateString()}</p>
              </div>
              <div className="border-t border-gray-200/50 pt-2.5">
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Method</p>
                <p className="text-gray-700 mt-1 font-semibold">{paymentLabels[viewExpense.paymentMethod.toLowerCase()] || viewExpense.paymentMethod}</p>
              </div>
              <div className="border-t border-gray-200/50 pt-2.5 col-span-2">
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Vendor / Payee</p>
                <p className="text-gray-800 mt-1 font-semibold">{viewExpense.vendor || "—"}</p>
              </div>
              {viewExpense.category.toLowerCase() === "payroll" && (
                <>
                  <div className="border-t border-gray-200/50 pt-2.5">
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Staff Name</p>
                    <p className="text-gray-800 mt-1 font-bold">{viewExpense.staffName || "—"}</p>
                  </div>
                  <div className="border-t border-gray-200/50 pt-2.5">
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Payment Type</p>
                    <p className="text-gray-800 mt-1 font-semibold uppercase">{viewExpense.staffPaymentType || "—"}</p>
                  </div>
                </>
              )}
              {viewExpense.invoiceNumber && (
                <div className="border-t border-gray-200/50 pt-2.5 col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Invoice / Bill Number</p>
                  <p className="text-gray-705 mt-1 font-sans font-semibold">{viewExpense.invoiceNumber}</p>
                </div>
              )}
              {viewExpense.notes && (
                <div className="border-t border-gray-200/50 pt-2.5 col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Additional Notes</p>
                  <p className="text-gray-600 mt-1 font-medium bg-gray-50 border border-gray-100 rounded-xl p-2.5 leading-relaxed min-h-[50px]">{viewExpense.notes}</p>
                </div>
              )}
            </div>

            <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => handleDelete(viewExpense.id, viewExpense.description)}
                className="bg-red-50 hover:bg-red-100 text-red-655 border border-red-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 size={12} /> Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewExpense(null);
                  handleEdit(viewExpense);
                }}
                className="bg-purple-50 hover:bg-purple-100 text-purple-655 border border-purple-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Pencil size={12} /> Edit
              </button>
              <button
                type="button"
                onClick={() => setViewExpense(null)}
                className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Warning Confirmation Modal */}
      {expenseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setExpenseToDelete(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 transform transition-all duration-300 scale-100 animate-slide-up text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-gray-900 text-sm font-bold">Delete Expense Record</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">Warning Action Confirmation</p>
            </div>

            <p className="text-xs text-gray-650 leading-relaxed my-5 font-semibold">
              Are you sure you want to delete the expense for <span className="font-bold text-gray-900">"{expenseToDelete.description}"</span>? 
              This will permanently remove the voucher record. This action cannot be undone.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4 mt-5">
              <button 
                type="button" 
                onClick={() => setExpenseToDelete(null)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-550 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  setExpenseList((prev) => prev.filter((item) => item.id !== expenseToDelete.id));
                  triggerToast("stock", "Expense Deleted", `Removed expense for "${expenseToDelete.description}"`);
                  setExpenseToDelete(null);
                }}
                className="flex-1 bg-red-500 hover:bg-red-655 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-red-500/10 cursor-pointer"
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
