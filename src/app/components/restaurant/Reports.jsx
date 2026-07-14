import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { revenueData, monthlyRevenue, invoices, expenses, orders, menuItems, fmtCurrency } from "../data/mockData";
import { TrendingUp, ShoppingBag, Percent, FileSpreadsheet, FileText } from "lucide-react";
import { useState } from "react";

const LkrIcon = () => <span className="text-[9px] font-semibold tracking-wide text-white">LKR</span>;

function exportCSV(filename, headers, rows) {
  const lines = [headers.join(","), ...rows.map((r) => r.map((v) => `"${v}"`).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function exportPrintSummary(data) {
  const html = `
    <html><head><title>Billify Report</title>
    <style>body{font-family:sans-serif;padding:32px;color:#111}h1{font-size:20px;margin-bottom:4px}
    .meta{color:#888;font-size:12px;margin-bottom:24px}.grid{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:16px;margin-bottom:24px}
    .card{border:1px solid #e2e8f0;border-radius:8px;padding:16px}.card .val{font-size:24px;font-weight:600;margin-top:4px}
    .card .lbl{font-size:11px;color:#888}table{width:100%;border-collapse:collapse;font-size:13px}
    th{background:#f8fafc;border:1px solid #e2e8f0;padding:8px 12px;text-align:left}
    td{border:1px solid #e2e8f0;padding:8px 12px}footer{margin-top:32px;font-size:11px;color:#aaa;text-align:center}</style>
    </head><body>
    <h1>Billify — Sales &amp; Finance Report</h1>
    <p class="meta">Generated: ${new Date().toLocaleString()} · Period: Weekly</p>
    <div class="grid">
      <div class="card"><div class="lbl">Total Revenue</div><div class="val" style="color:#f59e0b">Rs. ${data.revenue.toLocaleString()}</div></div>
      <div class="card"><div class="lbl">Total Expenses</div><div class="val" style="color:#ef4444">Rs. ${data.expenses.toLocaleString()}</div></div>
      <div class="card"><div class="lbl">Net Profit</div><div class="val" style="color:#10b981">Rs. ${data.profit.toLocaleString()}</div></div>
      <div class="card"><div class="lbl">Total Orders</div><div class="val">${data.orders}</div></div>
    </div>
    <table><thead><tr><th>Day</th><th>Revenue (Rs.)</th><th>Orders</th><th>Dine-in</th><th>Takeaway</th><th>Delivery</th></tr></thead>
    <tbody>${revenueData.map(r => `<tr><td>${r.day}</td><td>Rs. ${r.revenue.toLocaleString()}</td><td>${r.orders}</td><td>Rs. ${r.dineIn.toLocaleString()}</td><td>Rs. ${r.takeaway.toLocaleString()}</td><td>Rs. ${r.delivery.toLocaleString()}</td></tr>`).join("")}</tbody></table>
    <footer>Billify Restaurant Management System · Confidential</footer>
    </body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); w.print(); }
}

const periods = ["Daily", "Weekly", "Monthly"];

export function Reports() {
  const [period, setPeriod] = useState("Weekly");
  const [exporting, setExporting] = useState(false);

  const totalRevenue = invoices.filter((i) => i.paymentStatus === "paid").reduce((s, i) => s + i.total, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  const topItems = menuItems
    .map((m) => ({
      name: m.name,
      orders: orders.reduce((s, o) => s + (o.items.find((i) => i.menuItemId === m.id)?.qty ?? 0), 0),
      revenue: orders.reduce((s, o) => {
        const found = o.items.find((i) => i.menuItemId === m.id);
        return s + (found ? found.qty * found.price : 0);
      }, 0),
    }))
    .filter((i) => i.orders > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const orderTypeData = [
    { name: "Dine-in",  value: orders.filter((o) => o.type === "dine-in").length,  color: "#3b82f6" },
    { name: "Takeaway", value: orders.filter((o) => o.type === "takeaway").length, color: "#f59e0b" },
    { name: "Delivery", value: orders.filter((o) => o.type === "delivery").length, color: "#10b981" },
  ];

  const handleExportCSV = () => {
    setExporting(true);
    setTimeout(() => {
      exportCSV("billify-weekly-report.csv",
        ["Day", "Revenue (Rs.)", "Orders", "Dine-in (Rs.)", "Takeaway (Rs.)", "Delivery (Rs.)"],
        revenueData.map((r) => [r.day, r.revenue, r.orders, r.dineIn, r.takeaway, r.delivery])
      );
      setExporting(false);
    }, 400);
  };

  const handleExportPDF = () => {
    exportPrintSummary({ revenue: totalRevenue, expenses: totalExpenses, profit: netProfit, orders: orders.length });
  };

  return (
    <div className="p-5 space-y-5">
      {/* Period selector */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1.5">
          {periods.map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${period === p ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCSV} disabled={exporting}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 text-emerald-600 text-xs hover:bg-emerald-50 transition-all disabled:opacity-50 bg-white shadow-sm">
            <FileSpreadsheet size={13} />{exporting ? "Exporting…" : "CSV (ExcelJS)"}
          </button>
          <button onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 text-blue-600 text-xs hover:bg-blue-50 transition-all bg-white shadow-sm">
            <FileText size={13} />Print (jsPDF)
          </button>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "Total Revenue",  value: fmtCurrency(totalRevenue),       change: "+12.5%", up: true,  icon: LkrIcon, color: "from-amber-500 to-orange-500" },
          { label: "Total Expenses", value: fmtCurrency(totalExpenses),      change: "+3.2%",  up: false, icon: TrendingUp,  color: "from-red-500 to-rose-600" },
          { label: "Net Profit",     value: fmtCurrency(netProfit),          change: "+18.4%", up: true,  icon: ShoppingBag, color: "from-emerald-500 to-teal-500" },
          { label: "Profit Margin",  value: `${profitMargin.toFixed(1)}%`,   change: "+2.1%",  up: true,  icon: Percent,     color: "from-violet-500 to-purple-500" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center`}>
                <s.icon size={14} className="text-white" />
              </div>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${s.up ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>{s.change}</span>
            </div>
            <p className="text-xl font-semibold text-gray-800">{s.value}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-1">Revenue vs Orders</h2>
          <p className="text-[10px] text-gray-400 mb-4">Weekly comparison</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={revenueData} barSize={10}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v/1000).toFixed(0)}k`} />
              <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-lg space-y-1">
                  <p className="text-[10px] text-gray-400">{label}</p>
                  {payload.map((p) => <p key={p.dataKey} style={{ color: p.fill }} className="text-xs font-medium">{fmtCurrency(p.value)}</p>)}
                </div>
              ) : null} />
              <Legend wrapperStyle={{ fontSize: "10px", color: "#9ca3af" }} />
              <Bar key="rep-bar-revenue" dataKey="revenue" fill="#f59e0b" radius={[3, 3, 0, 0]} name="Revenue" />
              <Bar key="rep-bar-orders"  dataKey="orders"  fill="#3b82f6" radius={[3, 3, 0, 0]} name="Orders" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-1">Annual Revenue Trend</h2>
          <p className="text-[10px] text-gray-400 mb-4">12-month overview</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={monthlyRevenue}>
              <defs>
                <linearGradient id="rep-ag" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v / 1000000).toFixed(1)}M`} />
              <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                <div className="bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-lg">
                  <p className="text-[10px] text-gray-400">{label}</p>
                  <p className="text-emerald-600 font-semibold text-xs">{fmtCurrency(payload[0].value)}</p>
                </div>
              ) : null} />
              <Area key="rep-area-revenue" type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} fill="url(#rep-ag)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Items + Order Type */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-4">Top Selling Items</h2>
          <div className="space-y-3">
            {topItems.map((item, i) => (
              <div key={item.name} className="flex items-center gap-3">
                <span className="text-[10px] text-gray-300 w-4 shrink-0">#{i + 1}</span>
                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-gray-600">{item.name}</span>
                    <span className="text-xs text-amber-600">{fmtCurrency(item.revenue)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                      style={{ width: `${(item.revenue / topItems[0].revenue) * 100}%` }} />
                  </div>
                  <p className="text-[9px] text-gray-400 mt-0.5">{item.orders} orders</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-gray-800 text-sm font-semibold mb-4">Order Type Split</h2>
          <div className="space-y-3">
            {orderTypeData.map((item) => {
              const pct = (item.value / orders.length) * 100;
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-xs text-gray-600">{item.name}</span>
                    <span className="text-xs font-semibold" style={{ color: item.color }}>{item.value} orders</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: item.color }} />
                  </div>
                  <p className="text-[9px] text-gray-400">{pct.toFixed(1)}% of total</p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100 space-y-2">
            <h3 className="text-xs text-gray-400 mb-2">Payment Methods</h3>
            {[
              { method: "Card", pct: 58, color: "bg-blue-400" },
              { method: "Cash", pct: 30, color: "bg-amber-400" },
              { method: "UPI",  pct: 12, color: "bg-emerald-400" },
            ].map((p) => (
              <div key={p.method} className="flex items-center gap-2">
                <span className="text-[10px] text-gray-500 w-10">{p.method}</span>
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${p.color}`} style={{ width: `${p.pct}%` }} />
                </div>
                <span className="text-[9px] text-gray-400 w-6 text-right">{p.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
