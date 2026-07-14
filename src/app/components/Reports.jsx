import { useState } from "react";
import { useOutletContext } from "react-router";
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell
} from "recharts";
import { revenueData, monthlyRevenue, fmtCurrency } from "../data/mockData";
import { TrendingUp, FileSpreadsheet, FileText, Briefcase, Award, ChevronDown } from "lucide-react";
import { AnimatedValue } from "../hooks/useCountUp";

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
    <html><head><title>Hotella HMS Report</title>
    <style>body{font-family:sans-serif;padding:32px;color:#111}h1{font-size:20px;margin-bottom:4px}
    .meta{color:#888;font-size:12px;margin-bottom:24px}.grid{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:16px;margin-bottom:24px}
    .card{border:1px solid #e2e8f0;border-radius:8px;padding:16px}.card .val{font-size:24px;font-weight:600;margin-top:4px}
    .card .lbl{font-size:11px;color:#888}table{width:100%;border-collapse:collapse;font-size:13px}
    th{background:#f8fafc;border:1px solid #e2e8f0;padding:8px 12px;text-align:left}
    td{border:1px solid #e2e8f0;padding:8px 12px}footer{margin-top:32px;font-size:11px;color:#aaa;text-align:center}</style>
    </head><body>
    <h1>Hotella — Hotel Sales &amp; Finance Report</h1>
    <p class="meta">Generated: ${new Date().toLocaleString()} · Period: Weekly Summary</p>
    <div class="grid">
      <div class="card"><div class="lbl">Total Revenue</div><div class="val" style="color:#fbbf24">Rs. ${data.revenue.toLocaleString()}</div></div>
      <div class="card"><div class="lbl">Total Expenses</div><div class="val" style="color:#ef4444">Rs. ${data.expenses.toLocaleString()}</div></div>
      <div class="card"><div class="lbl">Net Profit</div><div class="val" style="color:#10b981">Rs. ${data.profit.toLocaleString()}</div></div>
      <div class="card"><div class="lbl">Total Bookings</div><div class="val">${data.bookings}</div></div>
    </div>
    <table><thead><tr><th>Day</th><th>Revenue (Rs.)</th><th>Check-ins</th><th>Room Service</th><th>Laundry</th></tr></thead>
    <tbody>${revenueData.map(r => `<tr><td>${r.day}</td><td>Rs. ${r.revenue.toLocaleString()}</td><td>Rs. ${r.checkIn.toLocaleString()}</td><td>Rs. ${r.roomService.toLocaleString()}</td><td>Rs. ${r.laundry.toLocaleString()}</td></tr>`).join("")}</tbody></table>
    <footer>Hotella Hotel Management System · Confidential Document</footer>
    </body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); w.print(); }
}

const periods = ["Daily", "Weekly", "Monthly"];

export function Reports() {
  const { invoiceList, expenseList, reservationsList, triggerToast } = useOutletContext();
  const [period, setPeriod] = useState("Weekly");
  const [exporting, setExporting] = useState(false);

  // Live financial math
  const totalRevenue = invoiceList.filter((i) => i.paymentStatus === "paid").reduce((s, i) => s + i.total, 0);
  const totalExpenses = expenseList.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  // Aggregate top room types by booking counts
  const roomCounts = reservationsList.reduce((acc, res) => {
    const roomType = res.room.split(" ")[0]; // e.g. "Deluxe"
    acc[roomType] = (acc[roomType] || 0) + 1;
    return acc;
  }, {});

  const popularRooms = Object.entries(roomCounts).map(([name, count]) => ({
    name: name + " Room",
    bookings: count,
    share: Math.round((count / reservationsList.length) * 100),
  })).sort((a, b) => b.bookings - a.bookings).slice(0, 5);

  const handleExportCSV = () => {
    setExporting(true);
    setTimeout(() => {
      exportCSV("hotella-weekly-report.csv",
        ["Day", "Revenue (Rs.)", "Check-ins (Rs.)", "Room Service (Rs.)", "Laundry (Rs.)"],
        revenueData.map((r) => [r.day, r.revenue, r.checkIn, r.roomService, r.laundry])
      );
      setExporting(false);
      triggerToast("booking", "Report Exported", "CSV downloaded successfully");
    }, 400);
  };

  const handleExportPDF = () => {
    exportPrintSummary({ 
      revenue: totalRevenue, 
      expenses: totalExpenses, 
      profit: netProfit, 
      bookings: reservationsList.length 
    });
    triggerToast("booking", "Print Preview", "Opening print summary sheet...");
  };

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
      
      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Reports & Analytics</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Export CSV sheets, view financial summaries and booking share</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Period Dropdown */}
          <div className="relative">
            <select 
              value={period} 
              onChange={(e) => setPeriod(e.target.value)}
              className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer"
            >
              {periods.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>

          <button 
            onClick={handleExportCSV} 
            disabled={exporting}
            className="flex items-center gap-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-100 text-gray-600 font-semibold text-[10px] px-3.5 py-2.5 rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <FileSpreadsheet size={12} className="text-emerald-500" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>

          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-[10px] px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <FileText size={12} className="text-white" />
            Print Report
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        
        {/* Total Revenue */}
        <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-655 flex items-center justify-center shrink-0">
            <TrendingUp size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Total Sales</p>
            <p className="text-xl font-bold text-gray-900 mt-0.5">
              Rs. <AnimatedValue value={totalRevenue} isCurrency={true} delay={0} />
            </p>
            <p className="text-[9px] text-emerald-500 mt-0.5 flex items-center gap-0.5">
              <TrendingUp size={11} /> +12.5% vs last month
            </p>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
            <Briefcase size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Total Expenses</p>
            <p className="text-xl font-bold text-gray-900 mt-0.5">
              Rs. <AnimatedValue value={totalExpenses} isCurrency={true} delay={120} />
            </p>
            <p className="text-[9px] text-rose-500 mt-0.5">
              {totalRevenue > 0 ? `${((totalExpenses / totalRevenue) * 100).toFixed(0)}%` : "0%"} of revenue
            </p>
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Award size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Net Profit</p>
            <p className={`text-xl font-bold mt-0.5 ${netProfit >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
              Rs. <AnimatedValue value={netProfit} isCurrency={true} delay={240} />
            </p>
            <p className="text-[9px] text-gray-400 mt-0.5">
              Margin: <span className="font-semibold">{profitMargin.toFixed(1)}%</span>
            </p>
          </div>
        </div>

        {/* Total Bookings */}
        <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText size={18} />
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Total Bookings</p>
            <p className="text-xl font-bold text-gray-900 mt-0.5">
              <AnimatedValue value={reservationsList.length} delay={360} />
            </p>
            <p className="text-[9px] text-blue-500 mt-0.5">
              Active/Pending check-ins
            </p>
          </div>
        </div>
      </div>

      {/* Main Revenue Area Chart */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <h3 className="text-gray-800 text-sm font-semibold mb-4">Revenue Trend</h3>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={revenueData}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v/1000).toFixed(0)}k`} />
            <Tooltip formatter={(v) => fmtCurrency(v)} />
            <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: 11 }} />
            <Area type="monotone" name="Total Revenue" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" isAnimationActive={true} animationBegin={200} animationDuration={1400} animationEasing="ease-out" />
            <Area type="monotone" name="Room check-ins" dataKey="checkIn" stroke="#fbbf24" strokeWidth={2} fill="none" isAnimationActive={true} animationBegin={400} animationDuration={1400} animationEasing="ease-out" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Sub charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        
        {/* Monthly Revenue Comparison */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-gray-800 text-sm font-semibold mb-4">Monthly Booking Turnover</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rs.${(v/1000000).toFixed(1)}M`} />
              <Tooltip formatter={(v) => fmtCurrency(v)} />
              <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} isAnimationActive={true} animationBegin={200} animationDuration={1400} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Popular Rooms booking stats */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-gray-800 text-sm font-semibold">Booking Share by Room Type</h3>
          
          <div className="space-y-3.5">
            {popularRooms.map((room, i) => (
              <div key={room.name} className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-[10px]">
                    0{i+1}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800">{room.name}</p>
                    <p className="text-[9px] text-gray-400">{room.bookings} Bookings recorded</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${room.share}%` }} />
                  </div>
                  <span className="font-bold text-gray-800 w-8 text-right">{room.share}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
