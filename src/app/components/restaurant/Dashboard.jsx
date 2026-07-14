import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import {
  TrendingUp, ShoppingBag, Users, ArrowUpRight,
  ArrowDownRight, Clock, ChefHat, CheckCircle, AlertTriangle,
  Utensils, Bike, ShoppingBag as Bag, Package,
} from "lucide-react";
import { useOutletContext } from "react-router";
import { revenueData, categoryRevenue, inventoryItems, fmtCurrency } from "../data/mockData";

const PIE_COLORS = ["#f59e0b", "#f97316", "#10b981", "#8b5cf6"];

const statusConfig = {
  pending:   { label: "Pending",   color: "text-yellow-600", bg: "bg-yellow-50",  icon: Clock },
  preparing: { label: "Preparing", color: "text-blue-600",   bg: "bg-blue-50",    icon: ChefHat },
  ready:     { label: "Ready",     color: "text-emerald-600",bg: "bg-emerald-50", icon: CheckCircle },
  served:    { label: "Served",    color: "text-gray-400",   bg: "bg-gray-100",   icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "text-red-500",    bg: "bg-red-50",     icon: AlertTriangle },
};

const typeIcon = { "dine-in": Utensils, takeaway: Bag, delivery: Bike };
const typeColor = { "dine-in": "text-blue-500", takeaway: "text-amber-500", delivery: "text-emerald-500" };
const LkrIcon = () => <span className="text-[10px] font-semibold tracking-wide text-white">LKR</span>;

export function Dashboard() {
  const { orderList, tableList, invoiceList } = useOutletContext();
  const invoicedOrderIds = new Set(invoiceList.map((invoice) => invoice.orderId));
  const paidInvoiceRevenue = invoiceList.filter((i) => i.paymentStatus === "paid").reduce((s, i) => s + i.total, 0);
  const servedUninvoicedRevenue = orderList
    .filter((order) => order.status === "served" && !invoicedOrderIds.has(order.id))
    .reduce((sum, order) => sum + order.total, 0);
  const totalRevenue = paidInvoiceRevenue + servedUninvoicedRevenue;
  const activeOrders = orderList.filter((o) => !["served", "cancelled"].includes(o.status));
  const todayOrders = orderList.length;
  const occupiedTables = tableList.filter((t) => t.status === "occupied").length;
  const lowStock = inventoryItems.filter((i) => i.currentStock < i.minStock);

  const ordersByType = {
    "dine-in": orderList.filter((o) => o.type === "dine-in").length,
    takeaway: orderList.filter((o) => o.type === "takeaway").length,
    delivery: orderList.filter((o) => o.type === "delivery").length,
  };

  const stats = [
    { label: "Today's Revenue", value: fmtCurrency(totalRevenue), change: "+12.5%", up: true, icon: LkrIcon, color: "from-amber-500 to-orange-500", glow: "shadow-amber-500/20" },
    { label: "Total Orders", value: todayOrders, change: "+8.2%", up: true, icon: ShoppingBag, color: "from-blue-500 to-indigo-500", glow: "shadow-blue-500/20" },
    { label: "Tables Occupied", value: `${occupiedTables}/${tableList.length}`, change: "+2 vs avg", up: true, icon: Users, color: "from-emerald-500 to-teal-500", glow: "shadow-emerald-500/20" },
    { label: "Low Stock Alerts", value: lowStock.length, change: `${lowStock.length} items`, up: false, icon: Package, color: "from-red-500 to-rose-500", glow: "shadow-red-500/20" },
  ];

  return (
    <div className="p-5 space-y-5">
      {/* Low stock alert banner */}
      {lowStock.length > 0 && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle size={16} className="text-red-500 shrink-0" />
          <p className="text-xs text-red-700">
            <span className="font-semibold">Low stock alert:</span>{" "}
            {lowStock.map((i) => i.name).join(", ")} — please restock soon.
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all shadow-sm">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg ${stat.glow}`}>
                <stat.icon size={16} className="text-white" />
              </div>
              <span className={`flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full ${stat.up ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                {stat.up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                {stat.change}
              </span>
            </div>
            <p className="text-2xl text-gray-900 font-semibold">{stat.value}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Order type breakdown */}
      <div className="grid grid-cols-3 gap-3">
        {(["dine-in", "takeaway", "delivery"]).map((type) => {
          const Icon = typeIcon[type];
          return (
            <div key={type} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                <Icon size={16} className={typeColor[type]} />
              </div>
              <div>
                <p className={`text-xl font-semibold ${typeColor[type]}`}>{ordersByType[type]}</p>
                <p className="text-[10px] text-gray-400 capitalize">{type}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-gray-800 text-sm font-semibold">Weekly Revenue</h2>
              <p className="text-[10px] text-gray-400 mt-0.5">Last 7 days</p>
            </div>
            <div className="flex gap-1.5">
              <button className="text-[10px] font-semibold tracking-wide px-2.5 py-1 rounded-xl bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm transition-all">Week</button>
              <button className="text-[10px] font-semibold tracking-wide px-2.5 py-1 rounded-xl text-gray-400 hover:text-gray-900 hover:bg-gray-50/50 border border-transparent transition-all">Month</button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="dash-rg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v/1000).toFixed(0)}k`} />
              <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-lg">
                  <p className="text-gray-400 text-[10px]">{label}</p>
                  <p className="text-amber-500 font-semibold text-sm">{fmtCurrency(payload[0].value)}</p>
                </div>
              ) : null} />
              <Area key="dash-area-revenue" type="monotone" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} fill="url(#dash-rg)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-1">Sales by Category</h2>
          <p className="text-[10px] text-gray-400 mb-3">Revenue split</p>
          <div className="flex justify-center">
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={categoryRevenue} cx="50%" cy="50%" innerRadius={38} outerRadius={62} paddingAngle={3} dataKey="value">
                  {categoryRevenue.map((_, i) => <Cell key={`pie-cell-${i}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-1">
            {categoryRevenue.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                  <span className="text-[11px] text-gray-500">{item.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-14 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${item.value}%`, backgroundColor: PIE_COLORS[i] }} />
                  </div>
                  <span className="text-[10px] text-gray-400 w-7 text-right">{item.value}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active orders + Table summary */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-gray-800 text-sm font-semibold">Active Orders</h2>
            <span className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              {activeOrders.length} active
            </span>
          </div>
          <div className="space-y-2">
            {activeOrders.slice(0, 5).map((order) => {
              const cfg = statusConfig[order.status];
              const Icon = cfg.icon;
              const TypeIcon = typeIcon[order.type];
              return (
                <div key={order.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <div className={`w-8 h-8 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0`}>
                    <Icon size={14} className={cfg.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-gray-800">
                        {order.tableNumber ? `Table ${order.tableNumber}` : order.customerName}
                      </span>
                      <TypeIcon size={10} className={`${typeColor[order.type]} shrink-0`} />
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 truncate">{order.items.map((i) => i.name).join(", ")}</p>
                  </div>
                  <p className="text-xs text-gray-700 shrink-0">{fmtCurrency(order.total)}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Table status + daily overview */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4">
          <h2 className="text-gray-800 text-sm font-semibold">Daily Overview</h2>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Available", count: tableList.filter((t) => t.status === "available").length, color: "text-emerald-600", dot: "bg-emerald-500" },
              { label: "Occupied",  count: tableList.filter((t) => t.status === "occupied").length,  color: "text-red-500",     dot: "bg-red-500" },
              { label: "Reserved",  count: tableList.filter((t) => t.status === "reserved").length,  color: "text-yellow-500",  dot: "bg-yellow-400" },
            ].map((s) => (
              <div key={s.label} className="bg-gray-50 rounded-xl p-3 text-center">
                <p className={`text-2xl font-semibold ${s.color}`}>{s.count}</p>
                <div className="flex items-center justify-center gap-1 mt-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                  <span className="text-[10px] text-gray-400">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 pt-1 border-t border-gray-100">
            {[
              { label: "Invoices Paid", value: invoiceList.filter(i => i.paymentStatus === "paid").length, suffix: `/ ${invoiceList.length}` },
              { label: "Avg Order Value", value: fmtCurrency(totalRevenue / Math.max(invoiceList.filter(i => i.paymentStatus === "paid").length, 1)), suffix: "" },
              { label: "Outstanding Amount", value: fmtCurrency(invoiceList.filter(i => i.paymentStatus === "unpaid").reduce((s, i) => s + i.total, 0)), suffix: "", alert: true },
            ].map((item) => (
              <div key={item.label} className="flex justify-between items-center">
                <span className="text-[11px] text-gray-400">{item.label}</span>
                <span className={`text-xs font-medium ${item.alert ? "text-red-500" : "text-gray-700"}`}>
                  {item.value}{item.suffix}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
