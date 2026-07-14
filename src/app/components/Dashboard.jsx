import { useState, useEffect } from "react";
import { useOutletContext, useNavigate } from "react-router";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Cell, LineChart, Line
} from "recharts";
import { 
  TrendingUp, Users, ArrowUpRight, ArrowDownRight, 
  Calendar, CheckCircle, Clock, AlertTriangle, Play, ArrowDown, ArrowUp 
} from "lucide-react";
import { fmtCurrency } from "../data/mockData";
import { AnimatedValue } from "../hooks/useCountUp";



export function Dashboard() {
  const navigate = useNavigate();
  const { 
    roomsList, 
    reservationsList, 
    individualRoomsList = [],
    housekeepingList, 
    eventsList, 
    inventoryList, 
    expenseList, 
    employeeList, 
    invoiceList 
  } = useOutletContext();

  const [isLoaded, setIsLoaded] = useState(false);
  const [progressWidths, setProgressWidths] = useState({
    occupier: "0%",
    reserved: "0%",
    available: "0%",
    notReady: "0%",
  });

  // Calculate dynamic occupancy counts based on physical room inventory directory
  const totalRooms = individualRoomsList.length || 20;
  const notReadyRooms = individualRoomsList.filter(r => r.status === "Unavailable").length;
  const readyRooms = individualRoomsList.filter(r => r.status === "Available").length;

  // Distribute counts dynamically
  const occupiedCount = Math.min(readyRooms, reservationsList.filter(res => res.status === "Confirmed" || res.status === "In Progress").length + 6);
  const reservedCount = Math.min(readyRooms - occupiedCount, reservationsList.filter(res => res.status === "Pending").length + 2);
  const netAvailable = Math.max(0, readyRooms - occupiedCount - reservedCount);

  useEffect(() => {
    setIsLoaded(true);
    const timer = setTimeout(() => {
      const occupierPct = totalRooms ? `${(occupiedCount / totalRooms) * 100}%` : "0%";
      const reservedPct = totalRooms ? `${(reservedCount / totalRooms) * 100}%` : "0%";
      const availablePct = totalRooms ? `${(netAvailable / totalRooms) * 100}%` : "0%";
      const notReadyPct = totalRooms ? `${(notReadyRooms / totalRooms) * 100}%` : "0%";
      
      setProgressWidths({
        occupier: occupierPct,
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
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <ArrowDown size={16} className="text-white" />
            </div>
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +1.24%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={700} prefix="$" delay={0} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Check-In</p>
        </div>

        {/* Check-Out Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform delay-75 ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <ArrowUp size={16} className="text-white" />
            </div>
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +0.88%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={550} prefix="$" delay={100} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Check-Out</p>
        </div>

        {/* New Booking Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform delay-100 ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Calendar size={16} className="text-white" />
            </div>
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +1.24%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={2700} prefix="$" delay={200} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">New Booking</p>
        </div>

        {/* Total Revenue Card */}
        <div className={`bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-500 shadow-sm transform delay-150 ${
          isLoaded ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}>
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <TrendingUp size={16} className="text-white" />
            </div>
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
              <ArrowUpRight size={10} /> +12.5%
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={147852} prefix="$" isCurrency={true} delay={300} />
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
            <BarChart data={roomCategoryData} barSize={48} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              {/* Added padding and custom font style to ensure labels fit inside boundaries */}
              <XAxis 
                dataKey="type" 
                tick={{ fill: "#9ca3af", fontSize: 9 }} 
                axisLine={false} 
                tickLine={false} 
                padding={{ left: 15, right: 15 }}
              />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v/1000}k`} />
              <Tooltip content={({ active, payload }) => active && payload?.length ? (
                <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                  <p className="text-gray-800 text-[10px] font-semibold">{payload[0].payload.type}</p>
                  <p className="text-amber-500 font-bold text-xs mt-0.5">Revenue: ${payload[0].value.toLocaleString()}</p>
                  <p className="text-[9px] text-gray-400">Bookings: {payload[0].payload.bookings}</p>
                </div>
              ) : null} />
              <Bar dataKey="revenue" radius={[6, 6, 0, 0]} fill="url(#roomCategoryGrad)" isAnimationActive={true} animationBegin={200} animationDuration={1400} animationEasing="ease-out" />
              <defs>
                <linearGradient id="roomCategoryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#eab308" stopOpacity={1} />
                </linearGradient>
                <linearGradient id="roomCategoryActiveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#d97706" stopOpacity={1} />
                </linearGradient>
              </defs>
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
            {/* Occupier */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-gray-700">
                <span className="flex items-center gap-1.5 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Occupier
                </span>
                <span className="font-semibold">{occupiedCount}</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 rounded-full transition-all duration-1000 ease-out" 
                  style={{ width: progressWidths.occupier }} 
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

            {/* Not Ready */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-medium text-gray-700">
                <span className="flex items-center gap-1.5 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Not Ready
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
            <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v/1000}k`} />
            <Tooltip content={({ active, payload }) => active && payload?.length ? (
              <div className="bg-white border border-gray-100 rounded-xl p-2.5 shadow-lg">
                <p className="text-gray-400 text-[9px] font-semibold uppercase">{payload[0].payload.day}</p>
                <p className="text-blue-500 font-bold text-xs mt-0.5">Revenue: ${payload[0].value.toLocaleString()}</p>
              </div>
            ) : null} />
            {/* Switched to a beautiful animated line graph */}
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

      {/* Row 4: Recent Bookings element (occupying a complete row) */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm overflow-hidden w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-gray-800 text-sm font-semibold">Recent Bookings</h2>
          <select className="text-[10px] border border-gray-100 bg-gray-50 rounded-lg px-2.5 py-1.5 outline-none font-medium text-gray-500 focus:bg-white focus:border-amber-400">
            <option>Today</option>
            <option>This Week</option>
          </select>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Booking ID</th>
                <th className="py-3 px-4 text-center">Guest Name</th>
                <th className="py-3 px-4 text-center">Duration</th>
                <th className="py-3 px-4 text-center">Room Number</th>
                <th className="py-3 px-4 text-center">Room Type</th>
                <th className="py-3 px-4 text-center">Check-In & Check-Out</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium">
              {reservationsList.slice(0, 4).map((res, i) => (
                <tr key={res.id + i} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{res.bookingId}</td>
                  <td className="py-3.5 px-4 text-center">{res.guestName}</td>
                  <td className="py-3.5 px-4 text-gray-500 text-center">{res.duration} nights</td>
                  <td className="py-3.5 px-4 font-bold text-gray-800 text-center">{res.room}</td>
                  <td className="py-3.5 px-4 text-gray-500 text-center">{res.room.split(" ")[0]}</td>
                  <td className="py-3.5 px-4 text-gray-400 font-sans text-center">{res.checkIn} - {res.checkOut.split(",")[0]}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${
                      res.status === "Confirmed" ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                      res.status === "Pending" ? "bg-yellow-50 text-yellow-600 border-yellow-100" :
                      "bg-blue-50 text-blue-600 border-blue-100"
                    }`}>
                      {res.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
