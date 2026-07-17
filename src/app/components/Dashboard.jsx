import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line
} from "recharts";
import {
  ArrowUpRight, Bed, X, Package
} from "lucide-react";
import { inventoryTransactions, isCheckedInStay, normalizeReservationStatus } from "../data/mockData";
import { AnimatedValue } from "../hooks/useCountUp";
import { ActionMenu } from "./ActionMenu";

function splitDateTime(value) {
  if (!value) return { date: "—", time: "" };
  const [date, time] = String(value).split(" · ");
  return { date: date || value, time: time || "" };
}

function getPaymentForBooking(bookingId, invoiceList = []) {
  const inv = invoiceList.find((i) => i.bookingId === bookingId);
  return inv?.paymentStatus || "unpaid";
}

function paymentBadgeClass(status) {
  if (status === "paid") return "text-emerald-600 bg-emerald-50 border-emerald-100";
  if (status === "partial") return "text-amber-600 bg-amber-50 border-amber-100";
  return "text-rose-600 bg-rose-50 border-rose-100";
}

function txnTypeBadgeClass(type) {
  if (type === "Stock In") return "text-emerald-600 bg-emerald-50 border-emerald-100";
  if (type === "Stock Out") return "text-amber-600 bg-amber-50 border-amber-100";
  return "text-blue-600 bg-blue-50 border-blue-100";
}

function formatTxnDate(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function RisingBarShape({ x, y, width, height, fill, radius, index = 0, animate }) {
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    if (!animate || !height) {
      setGrown(false);
      return undefined;
    }

    setGrown(false);
    const delay = 200 + index * 120;
    const timer = window.setTimeout(() => setGrown(true), delay);
    return () => window.clearTimeout(timer);
  }, [animate, height, index]);

  const barHeight = height ?? 0;
  if (barHeight <= 0) return null;

  const cornerRadius = Array.isArray(radius) ? radius[0] : (radius ?? 6);

  return (
    <g transform={`translate(${x}, ${y + barHeight})`}>
      <rect
        x={0}
        y={-barHeight}
        width={width}
        height={barHeight}
        fill={fill}
        rx={cornerRadius}
        ry={cornerRadius}
        style={{
          transform: grown ? "scaleY(1)" : "scaleY(0)",
          transformOrigin: "bottom",
          transformBox: "fill-box",
          transition: "transform 1200ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      />
    </g>
  );
}

export function Dashboard() {
  const {
    roomsList,
    reservationsList,
    individualRoomsList = [],
    housekeepingList,
    eventsList,
    inventoryList,
    expenseList,
    employeeList,
    invoiceList = [],
  } = useOutletContext();

  const [isLoaded, setIsLoaded] = useState(false);
  const [progressWidths, setProgressWidths] = useState({
    occupied: "0%",
    reserved: "0%",
    available: "0%",
    notReady: "0%",
  });
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [viewGuest, setViewGuest] = useState(null);

  // Calculate dynamic occupancy counts based on physical room inventory directory
  const totalRooms = individualRoomsList.length || 20;
  const notReadyRooms = individualRoomsList.filter(
    (r) =>
      r.status === "Unavailable" ||
      r.status === "Maintenance" ||
      r.status === "Out of service"
  ).length;
  const readyRooms = individualRoomsList.filter((r) => r.status === "Available").length;

  // Distribute counts dynamically
  const occupiedCount = Math.min(
    readyRooms,
    reservationsList.filter(
      (res) =>
        normalizeReservationStatus(res.status) === "Confirmed" ||
        isCheckedInStay(res.status)
    ).length + 6
  );
  const reservedCount = Math.min(
    readyRooms - occupiedCount,
    reservationsList.filter((res) => normalizeReservationStatus(res.status) === "Pending").length + 2
  );
  const netAvailable = Math.max(0, readyRooms - occupiedCount - reservedCount);

  const currentGuests = useMemo(() => {
    return (reservationsList || [])
      .filter((res) => isCheckedInStay(res.status))
      .map((res) => ({
        ...res,
        paymentStatus: getPaymentForBooking(res.bookingId, invoiceList),
      }));
  }, [reservationsList, invoiceList]);

  const recentInventoryTxns = useMemo(() => {
    const cutoff = new Date("2026-07-17T12:00:00");
    cutoff.setDate(cutoff.getDate() - 6); // last 7 days inclusive
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    return (inventoryTransactions || [])
      .filter((t) => t.date >= cutoffIso)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, []);

  useEffect(() => {
    setIsLoaded(true);
    const timer = setTimeout(() => {
      const occupiedPct = totalRooms ? `${(occupiedCount / totalRooms) * 100}%` : "0%";
      const reservedPct = totalRooms ? `${(reservedCount / totalRooms) * 100}%` : "0%";
      const availablePct = totalRooms ? `${(netAvailable / totalRooms) * 100}%` : "0%";
      const notReadyPct = totalRooms ? `${(notReadyRooms / totalRooms) * 100}%` : "0%";

      setProgressWidths({
        occupied: occupiedPct,
        reserved: reservedPct,
        available: availablePct,
        notReady: notReadyPct,
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [individualRoomsList, reservationsList, totalRooms, occupiedCount, reservedCount, netAvailable, notReadyRooms]);

  // Weekly Revenue data Sat to Fri
  const barChartData = [
    { day: "Sat", revenue: 45000 },
    { day: "Sun", revenue: 28000 },
    { day: "Mon", revenue: 65000 },
    { day: "Tue", revenue: 52000 },
    { day: "Wed", revenue: 22000 },
    { day: "Thu", revenue: 60000 },
    { day: "Fri", revenue: 55000 },
  ];

  // Room Revenue by Category (Room Types)
  const roomCategoryData = [
    { type: "Standard Room", revenue: 24000, bookings: 12 },
    { type: "Deluxe Room", revenue: 65000, bookings: 24 },
    { type: "Luxury Suite", revenue: 48000, bookings: 16 },
    { type: "Presidential Suite", revenue: 95000, bookings: 8 },
  ];

  return (
    <div className="p-5 space-y-6 overflow-y-auto h-full bg-gray-50/50">

      {/* Row 1: Four Value Cards aligned in a single line with necessary gaps */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Check-In Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-center justify-end mb-3">
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +1.24%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={700} prefix="LKR " delay={0} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Check-In</p>
        </div>

        {/* Check-Out Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform delay-75 ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-center justify-end mb-3">
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +0.88%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={550} prefix="LKR " delay={100} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Check-Out</p>
        </div>

        {/* New Booking Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform delay-100 ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-center justify-end mb-3">
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +1.24%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={2700} prefix="LKR " delay={200} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">New Booking</p>
        </div>

        {/* Total Revenue Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform delay-150 ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-center justify-end mb-3">
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +12.5%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={147852} prefix="LKR " isCurrency={true} delay={300} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Total Revenue</p>
        </div>

      </div>

      {/* Row 2: Room Revenue by Category (Bar Chart) and Room Availability side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Room Revenue by Category Bar Chart */}
        <div className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-gray-800 text-sm font-semibold">Room Revenue by Category</h2>
              <p className="text-[10px] text-gray-400 mt-0.5">Turnover share mapped to room types</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={roomCategoryData}
              barSize={48}
              margin={{ left: 10, right: 10 }}
            >
              <defs>
                <linearGradient id="roomCategoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#eab308" stopOpacity={1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis
                dataKey="type"
                tick={{ fill: "#9ca3af", fontSize: 9 }}
                axisLine={false}
                tickLine={false}
                padding={{ left: 15, right: 15 }}
              />
              <YAxis
                domain={[0, "auto"]}
                tick={{ fill: "#9ca3af", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `LKR${v / 1000}k`}
              />
              <Tooltip content={({ active, payload }) => active && payload?.length ? (
                <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                  <p className="text-gray-800 text-[10px] font-semibold">{payload[0].payload.type}</p>
                  <p className="text-amber-500 font-bold text-xs mt-0.5">Revenue: LKR {payload[0].value.toLocaleString()}</p>
                  <p className="text-[9px] text-gray-400">Bookings: {payload[0].payload.bookings}</p>
                </div>
              ) : null} />
              <Bar
                dataKey="revenue"
                radius={[6, 6, 0, 0]}
                fill="url(#roomCategoryGrad)"
                isAnimationActive={false}
                shape={(props) => <RisingBarShape {...props} animate={isLoaded} />}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Room Availability element */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-gray-800 text-sm font-semibold">Room Availability</h3>
              <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Total Room {totalRooms}</p>
            </div>
          </div>

          <div className="space-y-3.5 font-sans">
            {/* Occupied */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-gray-700">
                <span className="flex items-center gap-1.5 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Occupied
                </span>
                <span className="font-semibold">{occupiedCount}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: progressWidths.occupied }}
                />
              </div>
            </div>

            {/* Reserved */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-gray-700">
                <span className="flex items-center gap-1.5 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" /> Reserved
                </span>
                <span className="font-semibold">{reservedCount}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-400 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: progressWidths.reserved }}
                />
              </div>
            </div>

            {/* Available */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-gray-700">
                <span className="flex items-center gap-1.5 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" /> Available
                </span>
                <span className="font-semibold">{netAvailable}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: progressWidths.available }}
                />
              </div>
            </div>

            {/* Rooms under maintenance */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-gray-700">
                <span className="flex items-center gap-1.5 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Rooms under maintenance
                </span>
                <span className="font-semibold">{notReadyRooms}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: progressWidths.notReady }}
                />
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Row 3: Weekly Revenue (Line Chart) - Full Width */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-gray-800 text-sm font-semibold">Weekly Revenue</h2>
            <p className="text-[10px] text-gray-400 mt-0.5">Revenue overview by weekdays</p>
          </div>
          <div>
            <select className="text-[10px] border border-gray-100 bg-gray-50 rounded-lg px-2.5 py-1.5 outline-none font-medium text-gray-500 focus:bg-white focus:border-amber-400">
              <option>This Week</option>
              <option>This Month</option>
            </select>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={barChartData} margin={{ left: 10, right: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis dataKey="day" tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} padding={{ left: 30, right: 30 }} />
            <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `LKR${v/1000}k`} />
            <Tooltip content={({ active, payload }) => active && payload?.length ? (
              <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                <p className="text-gray-400 text-[9px] font-semibold uppercase">{payload[0].payload.day}</p>
                <p className="text-blue-500 font-bold text-xs mt-0.5">Revenue: LKR {payload[0].value.toLocaleString()}</p>
              </div>
            ) : null} />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#3b82f6"
              strokeWidth={3}
              dot={{ r: 4, stroke: "#3b82f6", strokeWidth: 1, fill: "#fff" }}
              activeDot={{ r: 6, stroke: "#2563eb", strokeWidth: 2, fill: "#fff" }}
              isAnimationActive={true}
              animationBegin={200}
              animationDuration={1400}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Row 4: Current Guests */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-gray-800 text-sm font-semibold">Current Guests</h2>
          <p className="text-[10px] text-gray-400 mt-0.5">Guests currently checked in</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Guest ID</th>
                <th className="py-3 px-4 text-center">Guest Name</th>
                <th className="py-3 px-4 text-center">Room ID</th>
                <th className="py-3 px-4 text-center">Check-In</th>
                <th className="py-3 px-4 text-center">Check-Out</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {currentGuests.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-400 font-semibold">
                    No current guests
                  </td>
                </tr>
              ) : (
                currentGuests.map((guest) => {
                  const checkIn = splitDateTime(guest.checkIn);
                  const checkOut = splitDateTime(guest.checkOut);
                  return (
                    <tr key={guest.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-gray-500 font-bold text-center font-sans">
                        {guest.guestId ? `SKU - ${guest.guestId}` : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-gray-900">
                        {guest.guestName}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-center">
                        {guest.room ? (
                          <div className="flex items-center gap-1 justify-center text-blue-500">
                            <Bed size={12} className="text-blue-400 shrink-0" />
                            <span>{guest.room}</span>
                          </div>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                        <div className="text-xs font-bold">{checkIn.date}</div>
                        <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                          {checkIn.time || "2:00 PM"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                        <div className="text-xs font-bold">{checkOut.date}</div>
                        <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                          {checkOut.time || "11:00 AM"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <ActionMenu
                          open={activeMenuId === guest.id}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setMenuPosition({
                              top: rect.top + rect.height / 2,
                              left: rect.left,
                            });
                            setActiveMenuId(activeMenuId === guest.id ? null : guest.id);
                          }}
                          onView={() => setViewGuest(guest)}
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

      {/* Row 5: Recent Inventory Transactions (last 7 days) */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-gray-800 text-sm font-semibold">Recent Transactions</h2>
          <p className="text-[10px] text-gray-400 mt-0.5">Inventory stock movements · last 7 days</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Date</th>
                <th className="py-3 px-4 text-center">SKU</th>
                <th className="py-3 px-4 text-center">Item</th>
                <th className="py-3 px-4 text-center">Type</th>
                <th className="py-3 px-4 text-center">Quantity</th>
                <th className="py-3 px-4 text-center">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {recentInventoryTxns.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-400 font-semibold">
                    <div className="flex flex-col items-center gap-1.5">
                      <Package size={18} className="text-gray-300" />
                      No inventory transactions in the last 7 days
                    </div>
                  </td>
                </tr>
              ) : (
                recentInventoryTxns.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                      <div className="text-xs font-bold">{formatTxnDate(txn.date)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 font-bold text-center font-sans">
                      {txn.sku}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-gray-900">
                      {txn.itemName}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex text-[9px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wide ${txnTypeBadgeClass(
                          txn.type
                        )}`}
                      >
                        {txn.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-sans font-semibold text-gray-800">
                      {txn.quantity > 0 ? `+${txn.quantity}` : txn.quantity}{" "}
                      <span className="text-[10px] text-gray-400 font-medium">{txn.unit}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-gray-600 font-medium max-w-[200px]">
                      <span className="line-clamp-1">{txn.reference || "—"}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Current Guest View Details */}
      {viewGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setViewGuest(null)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Guest Stay Details
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                    {viewGuest.bookingId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewGuest(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-5">
              <div className="flex items-start justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900">{viewGuest.guestName}</p>
                  <p className="text-[10px] text-gray-400 font-medium mt-1 font-sans">
                    {[
                      viewGuest.guestId ? `SKU - ${viewGuest.guestId}` : null,
                      viewGuest.phone || null,
                      viewGuest.nationality || null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Guest contact details not on file"}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wide ${paymentBadgeClass(
                    viewGuest.paymentStatus
                  )}`}
                >
                  {(viewGuest.paymentStatus || "unpaid").toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  ["Guest ID", viewGuest.guestId ? `SKU - ${viewGuest.guestId}` : "—"],
                  ["Room ID", viewGuest.room || "—"],
                  ["Check-In", viewGuest.checkIn],
                  ["Check-Out", viewGuest.checkOut],
                  [
                    "Duration",
                    `${viewGuest.duration} night${viewGuest.duration === 1 ? "" : "s"}`,
                  ],
                  [
                    "Payment Status",
                    (viewGuest.paymentStatus || "unpaid").toUpperCase(),
                  ],
                  [
                    "Special Request",
                    viewGuest.request && viewGuest.request !== "None"
                      ? viewGuest.request
                      : "—",
                  ],
                  ["Booking ID", viewGuest.bookingId],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="bg-gray-50/80 border border-gray-100 rounded-xl px-3.5 py-2.5"
                  >
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">
                      {label}
                    </p>
                    <p
                      className={`font-semibold mt-1 break-words ${
                        label === "Payment Status"
                          ? viewGuest.paymentStatus === "paid"
                            ? "text-emerald-600"
                            : viewGuest.paymentStatus === "partial"
                              ? "text-amber-600"
                              : "text-rose-600"
                          : "text-gray-800"
                      }`}
                    >
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewGuest(null)}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
