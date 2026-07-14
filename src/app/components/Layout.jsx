import { NavLink, Outlet, useLocation, Navigate, useNavigate } from "react-router";
import {
  LayoutDashboard, Bed, CalendarDays, Calendar, Sparkles, Package,
  Receipt, Wallet, BarChart3, Users, Settings, LogOut, Bell, Menu, X, Hotel, Wifi, Zap,
  Landmark, ChevronRight, ChevronDown, ChefHat, UtensilsCrossed, ClipboardList, TableProperties
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useAuth, ROLE_LABELS } from "../context/AuthContext";
import { fmtCurrency, hotelRooms, hotelReservations, housekeepingList, calendarEvents, inventoryItems, expenses, employees, invoices } from "../data/mockData";

const ROLE_COLORS = {
  Admin: "from-violet-500 to-purple-600",
  Cashier: "from-blue-500 to-indigo-500",
  Waiter: "from-emerald-500 to-teal-500",
  Chef: "from-orange-500 to-red-500",
  Accountant: "from-amber-500 to-yellow-500",
};

const ALL_NAV_ITEMS = [
  { path: "/",            label: "Dashboard",       icon: LayoutDashboard },
  { path: "/guests",      label: "Guests",          icon: Users },
  { path: "/rooms",       label: "Rooms",           icon: Bed },
  { path: "/reservations",label: "Reservations",    icon: CalendarDays,   badge: "12" },
  { path: "/calendar",    label: "Calendar",        icon: Calendar },
  { path: "/housekeeping",label: "Housekeeping",    icon: Sparkles },
  { path: "/inventory",   label: "Inventory",       icon: Package,        alert: true },
  { path: "/billing",     label: "Sales & Billings",icon: Receipt },
  { path: "/expenses",    label: "Expenses",        icon: Wallet },
  { path: "/reports",     label: "Reports",         icon: BarChart3 },
  { path: "/employees",   label: "Employees",       icon: Users },
];

const RESTAURANT_ITEMS = [
  { path: "/restaurant",             label: "Dashboard",        icon: LayoutDashboard },
  { path: "/restaurant/orders",      label: "Orders",           icon: ClipboardList },
  { path: "/restaurant/kitchen",     label: "Kitchen Display",  icon: ChefHat },
  { path: "/restaurant/tables",      label: "Tables",           icon: TableProperties },
  { path: "/restaurant/menu",        label: "Menu",             icon: UtensilsCrossed },
  { path: "/restaurant/inventory",   label: "Inventory",        icon: Package },
  { path: "/restaurant/billing",     label: "Sales & Billing",  icon: Receipt },
  { path: "/restaurant/expenses",    label: "Expenses",         icon: Wallet },
  { path: "/restaurant/reports",     label: "Reports",          icon: BarChart3 },
  { path: "/restaurant/employees",   label: "Employees",        icon: Users },
  { path: "/restaurant/reservations",label: "Reservations",     icon: CalendarDays },
];

const pageTitles = {
  "/": "Dashboard", 
  "/guests": "Guests", 
  "/rooms": "Rooms & Suites", 
  "/reservations": "Reservation List",
  "/calendar": "Hotel Calendar", 
  "/housekeeping": "Housekeeping & Maintenance",
  "/inventory": "Inventory & Supplies",
  "/billing": "Sales & Billings", 
  "/expenses": "Expenses", 
  "/reports": "Reports & Analytics",
  "/employees": "Employee Directory", 
  "/settings": "Settings",
};

const STORAGE_KEYS = {
  rooms: "hms.rooms",
  reservations: "hms.reservations",
  housekeeping: "hms.housekeeping",
  events: "hms.events",
  inventory: "hms.inventory",
  expenses: "hms.expenses",
  employees: "hms.employees",
  invoices: "hms.invoices",
  individualRooms: "hms.individualRooms",
};

const defaultIndividualRooms = [
  { id: "pr1", roomNumber: "ST01", type: "Standard", status: "Available" },
  { id: "pr2", roomNumber: "ST02", type: "Standard", status: "Available" },
  { id: "pr3", roomNumber: "ST03", type: "Standard", status: "Available" },
  { id: "pr4", roomNumber: "ST04", type: "Standard", status: "Available" },
  { id: "pr5", roomNumber: "ST05", type: "Standard", status: "Unavailable" },
  
  { id: "pr6", roomNumber: "DX01", type: "Deluxe", status: "Available" },
  { id: "pr7", roomNumber: "DX02", type: "Deluxe", status: "Available" },
  { id: "pr8", roomNumber: "DX03", type: "Deluxe", status: "Available" },
  { id: "pr9", roomNumber: "DX04", type: "Deluxe", status: "Unavailable" },
  { id: "pr10", roomNumber: "DX05", type: "Deluxe", status: "Unavailable" },
  
  { id: "pr11", roomNumber: "SU01", type: "Suite", status: "Available" },
  { id: "pr12", roomNumber: "SU02", type: "Suite", status: "Available" },
  { id: "pr13", roomNumber: "SU03", type: "Suite", status: "Unavailable" },
  
  { id: "pr14", roomNumber: "S01", type: "Single", status: "Available" },
  { id: "pr15", roomNumber: "S02", type: "Single", status: "Available" },
  { id: "pr16", roomNumber: "S03", type: "Single", status: "Available" },
  { id: "pr17", roomNumber: "S04", type: "Single", status: "Unavailable" },
  
  { id: "pr18", roomNumber: "FA01", type: "Family", status: "Available" },
  { id: "pr19", roomNumber: "FA02", type: "Family", status: "Available" },
  { id: "pr20", roomNumber: "FA03", type: "Family", status: "Unavailable" },
];

function readStoredState(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.warn(`[Layout] Failed to restore ${key}:`, error);
    return fallback;
  }
}

function writeStoredState(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[Layout] Failed to persist ${key}:`, error);
  }
}

export function Layout() {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // HMS state variables
  const [roomsList, setRoomsList] = useState(() => readStoredState(STORAGE_KEYS.rooms, hotelRooms));
  const [reservationsList, setReservationsList] = useState(() => readStoredState(STORAGE_KEYS.reservations, hotelReservations));
  const [individualRoomsList, setIndividualRoomsList] = useState(() => readStoredState(STORAGE_KEYS.individualRooms, defaultIndividualRooms));
  const [housekeepingListState, setHousekeepingListState] = useState(() => readStoredState(STORAGE_KEYS.housekeeping, housekeepingList));
  const [eventsList, setEventsList] = useState(() => readStoredState(STORAGE_KEYS.events, calendarEvents));
  const [inventoryList, setInventoryList] = useState(() => readStoredState(STORAGE_KEYS.inventory, inventoryItems));
  const [expenseList, setExpenseList] = useState(() => readStoredState(STORAGE_KEYS.expenses, expenses));
  const [employeeList, setEmployeeList] = useState(() => readStoredState(STORAGE_KEYS.employees, employees));
  const [invoiceList, setInvoiceList] = useState(() => {
    const saved = readStoredState(STORAGE_KEYS.invoices, invoices);
    const dummyIds = ["INV-2026-003", "INV-2026-004", "INV-2026-005"];
    const missingDummies = invoices.filter(inv => dummyIds.includes(inv.id) && !saved.some(s => s.id === inv.id));
    if (missingDummies.length > 0) {
      return [...saved, ...missingDummies];
    }
    return saved;
  });
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [financeExpanded, setFinanceExpanded] = useState(false); // always starts closed
  const [restaurantExpanded, setRestaurantExpanded] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [allNotifs, setAllNotifs] = useState([]);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSocketConnected(true), 1000);
    return () => clearTimeout(t);
  }, []);

  // Sync to local storage
  useEffect(() => { writeStoredState(STORAGE_KEYS.rooms, roomsList); }, [roomsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.reservations, reservationsList); }, [reservationsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.individualRooms, individualRoomsList); }, [individualRoomsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.housekeeping, housekeepingListState); }, [housekeepingListState]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.events, eventsList); }, [eventsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.inventory, inventoryList); }, [inventoryList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.expenses, expenseList); }, [expenseList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.employees, employeeList); }, [employeeList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.invoices, invoiceList); }, [invoiceList]);

  if (!user || !user.role) return <Navigate to="/" replace />;

  // RMS-only roles must not render HMS pages
  const RMS_ONLY = ["Cashier", "Waiter", "Chef"];
  if (RMS_ONLY.includes(user.role)) return <Navigate to="/restaurant" replace />;

  const title = pageTitles[location.pathname] ?? "Billfy";

  // Map route paths to module names for permission checking
  const pathToModule = {
    "/": "dashboard",
    "/guests": "reservations",
    "/rooms": "rooms",
    "/reservations": "reservations",
    "/calendar": "calendar",
    "/housekeeping": "housekeeping",
    "/inventory": "inventory",
    "/billing": "sales",
    "/expenses": "expenses",
    "/reports": "reports",
    "/employees": "employees",
    "/settings": "settings"
  };

  const navItems = ALL_NAV_ITEMS.filter((item) => hasPermission(pathToModule[item.path], 'can_read'));

  const triggerToast = (type, title, desc) => {
    const id = `t-${Date.now()}`;
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const toast = { id, type, title, desc, time };
    setToasts((prev) => [...prev, toast]);
    setAllNotifs((prev) => [toast, ...prev].slice(0, 30));
    setUnread((n) => n + 1);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  };

  const toastColors = {
    booking: "border-amber-300 bg-amber-50",
    housekeeping: "border-emerald-300 bg-emerald-50",
    maintenance: "border-blue-300 bg-blue-50",
    stock: "border-red-300 bg-red-50",
    default: "border-gray-200 bg-white",
  };
  const toastDots = {
    booking: "bg-amber-500",
    housekeeping: "bg-emerald-500",
    maintenance: "bg-blue-500",
    stock: "bg-red-500",
    default: "bg-gray-400"
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-white border-r border-gray-100 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="px-3 pt-4 pb-3 border-b border-gray-100 shrink-0 flex items-center justify-between gap-1">
          {/* Module Switcher Segmented Control / Single Logo */}
          {user?.role === "Admin" || user?.role === "HMSAccountant" ? (
            <div className="flex bg-gray-50 border border-gray-150 p-1 rounded-2xl text-center flex-1 min-w-0">
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  navigate("/");
                }}
                className="flex flex-col items-center justify-center p-2 rounded-xl transition-all cursor-pointer flex-1 min-w-0 bg-white text-gray-900 shadow-md border border-gray-200/50"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20 mb-2">
                  <Hotel size={16} className="text-white" />
                </div>
                <span className="text-gray-900 text-sm tracking-tight font-semibold block leading-none">Billfy</span>
                <p className="text-[9px] text-gray-400 mt-1.5 leading-none font-medium">Hotel Manager</p>
              </button>
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  navigate("/restaurant");
                }}
                className="flex flex-col items-center justify-center p-2 rounded-xl transition-all cursor-pointer flex-1 min-w-0 text-gray-400 hover:text-gray-700 bg-transparent border border-transparent"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20 mb-2 opacity-50">
                  <ChefHat size={16} className="text-white" />
                </div>
                <span className="text-gray-900 text-sm tracking-tight font-semibold block leading-none">Billfy</span>
                <p className="text-[9px] text-gray-400 mt-1.5 leading-none font-medium">Restaurant Manager</p>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-2 py-1.5 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
                <Hotel size={18} className="text-white" />
              </div>
              <div className="flex-grow min-w-0 text-left">
                <span className="text-gray-900 text-sm tracking-tight font-semibold block leading-none">Billfy</span>
                <p className="text-[9px] text-gray-450 mt-1 leading-none font-medium">Hotel Manager</p>
              </div>
            </div>
          )}

          <button className="lg:hidden text-gray-400 hover:text-gray-750 shrink-0 p-1" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm"
                    : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"
                }`
              }
            >
              <item.icon size={13} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User profile section at bottom of sidebar */}
        <div className="p-3 border-t border-gray-100 shrink-0">
          {/* Settings NavLink — only shown if user has settings permission */}
          {hasPermission('settings', 'can_read') && (
          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all mb-2.5 ${
                isActive
                  ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm"
                  : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"
              }`
            }
          >
            <Settings size={13} />
            Settings
          </NavLink>
          )}

          {/* User Profile Widget */}
          <div className="flex items-center gap-2.5 px-2 py-2 mt-1 border-t border-gray-50 pt-3">
            <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0 shadow-sm">
              {user.role === "Admin" ? "AM" : user.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-800 font-semibold truncate leading-tight">
                {user.role === "Admin" ? "Admin User" : user.name}
              </p>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5 leading-none">{ROLE_LABELS[user.role]}</p>
            </div>
            <button onClick={logout} title="Sign out" className="text-gray-300 hover:text-red-500 transition-colors ml-auto p-1 cursor-pointer">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-white shrink-0">
          <div className="flex items-center gap-3 flex-1">
            <button className="lg:hidden text-gray-500 hover:text-gray-800" onClick={() => setSidebarOpen(true)}><Menu size={18} /></button>
            <h1 className="text-gray-900 text-sm font-semibold">{title}</h1>
          </div>
          
          <div className="flex items-center gap-2">
            <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] transition-all ${socketConnected ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-gray-50 border-gray-200 text-gray-400"}`}>
              {socketConnected ? <Wifi size={10} /> : <Zap size={10} />}
              {socketConnected ? "Live" : "Connecting…"}
            </div>

            <div className="relative">
              <button onClick={() => { setNotifOpen(!notifOpen); setUnread(0); }}
                className="relative p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-all">
                <Bell size={16} />
                {unread > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 rounded-full text-[8px] text-white font-bold flex items-center justify-center">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 top-10 w-72 bg-white border border-gray-200 rounded-2xl shadow-xl z-40 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                      <p className="text-xs text-gray-800">Notifications</p>
                      <span className="text-[9px] text-gray-400">HMS System · Real-time</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {allNotifs.length === 0 ? (
                        <p className="text-center py-6 text-gray-400 text-xs">No notifications yet</p>
                      ) : (
                        allNotifs.map((n) => (
                          <div key={n.id} className="flex items-start gap-2.5 px-4 py-2.5 border-b border-gray-50 last:border-0">
                            <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${toastDots[n.type]}`} />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-gray-800">{n.title}</p>
                              <p className="text-[10px] text-gray-400 truncate">{n.desc}</p>
                            </div>
                            <span className="text-[9px] text-gray-300 shrink-0">{n.time}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="hidden sm:block text-right">
              <p className="text-[10px] text-gray-400">Mon, April 7</p>
              <p className="text-[10px] text-gray-300 -mt-0.5">2026</p>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet context={{ 
            roomsList, setRoomsList, 
            reservationsList, setReservationsList, 
            individualRoomsList, setIndividualRoomsList,
            housekeepingList: housekeepingListState, setHousekeepingList: setHousekeepingListState, 
            eventsList, setEventsList, 
            inventoryList, setInventoryList, 
            expenseList, setExpenseList, 
            employeeList, setEmployeeList, 
            invoiceList, setInvoiceList,
            triggerToast
          }} />
        </main>
      </div>

      <div className="fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div key={toast.id}
            className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg pointer-events-auto w-72 max-w-sm transition-all duration-300 hover:shadow-xl ${toastColors[toast.type] || toastColors.default}`}
            style={{ animation: "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)" }}>
            <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${toastDots[toast.type] || toastDots.default}`} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-900">{toast.title}</p>
              <p className="text-[10px] text-gray-500 font-medium mt-0.5 leading-normal break-words">{toast.desc}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0 self-stretch justify-between">
              <span className="text-[8px] text-gray-400 font-semibold tracking-wide uppercase">{toast.time}</span>
              <button 
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-gray-450 hover:text-gray-700 transition-colors p-0.5 rounded-lg hover:bg-black/5 cursor-pointer flex items-center justify-center"
                title="Dismiss"
              >
                <X size={10} className="stroke-[2.5]" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
