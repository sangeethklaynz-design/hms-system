import { NavLink, Outlet, useLocation, Navigate, useNavigate } from "react-router";
import {
  LayoutDashboard, UtensilsCrossed, TableProperties, ClipboardList,
  Receipt, Bell, Settings, ChefHat, Menu, X, ConciergeBell, Package,
  Wallet, Users, BarChart3, CalendarDays, LogOut, Wifi, Zap, Crown, QrCode, Monitor, Truck, Hotel
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useAuth, ROLE_ACCESS, ROLE_LABELS } from "../../context/AuthContext";
import { useRealtimeSocket } from "../../hooks/useRealtimeSocket";
import { fmtCurrency, invoices as initialInvoices, orders as initialOrders, tables as initialTables } from "../data/mockData";
import { reconcileTablesWithOrders } from "../../utils/orderTableState";
import {
  mapApiInvoice,
  mapApiOrder,
  mapApiTable,
  mapOutstandingBillToInvoice,
  ordersAPI,
  salesAPI,
  tablesAPI,
} from "../../../services/api";
import { ShiftModal } from "./ShiftModal";
import { Terminal as TerminalIcon } from "lucide-react";

const ALL_NAV_ITEMS = [
  { path: "/restaurant",            label: "Dashboard",       icon: LayoutDashboard },
  { path: "/restaurant/orders",      label: "Orders",          icon: ClipboardList,  badge: "6" },
  { path: "/restaurant/kitchen",     label: "Kitchen Display", icon: ConciergeBell,  badge: "5" },
  { path: "/restaurant/tables",      label: "Tables",          icon: TableProperties },
  { path: "/restaurant/menu",        label: "Menu",            icon: UtensilsCrossed },
  { path: "/restaurant/inventory",   label: "Inventory",       icon: Package,        alert: true },
  { path: "/restaurant/suppliers",   label: "Suppliers & POs", icon: Truck },
  { path: "/restaurant/billing",     label: "Sales & Billing", icon: Receipt },
  { path: "/restaurant/expenses",    label: "Expenses",        icon: Wallet },
  { path: "/restaurant/reports",     label: "Reports",         icon: BarChart3 },
  { path: "/restaurant/employees",   label: "Employees",       icon: Users },
  { path: "/restaurant/reservations",label: "Reservations",    icon: CalendarDays,   badge: "3" },
  { path: "/restaurant/loyalty",     label: "Loyalty & Members", icon: Crown },
];

const ROLE_COLORS = {
  Admin: "from-violet-500 to-purple-600",
  Cashier: "from-blue-500 to-indigo-500",
  Waiter: "from-emerald-500 to-teal-500",
  Chef: "from-orange-500 to-red-500",
  Accountant: "from-amber-500 to-yellow-500",
};

const eventToast = (e) => {
  const id = `t-${Date.now()}`;
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  switch (e.type) {
    case "order:new":
      return { id, type: "order", title: "New Order", desc: `${e.payload.orderType === "dine-in" ? `Table ${e.payload.table}` : e.payload.customer} · ${fmtCurrency(e.payload.amount)}`, time };
    case "kot:update":
      return { id, type: "kot", title: `KOT ${e.payload.status === "ready" ? "Ready ✓" : "Started"}`, desc: e.payload.table ? `Table ${e.payload.table}` : "Takeaway / Delivery", time };
    case "table:update":
      return { id, type: "table", title: "Table Update", desc: `Table ${e.payload.tableNumber} → ${e.payload.status}`, time };
    case "stock:alert":
      return { id, type: "stock", title: "⚠ Low Stock", desc: `${e.payload.item}: ${e.payload.remaining} ${e.payload.unit} left`, time };
    default:
      return null;
  }
};

const pageTitles = {
  "/restaurant": "Dashboard", "/restaurant/orders": "Order Management", "/restaurant/kitchen": "Kitchen Display (KOT)",
  "/restaurant/tables": "Table Management", "/restaurant/menu": "Menu Management", "/restaurant/inventory": "Inventory & Ingredients",
  "/restaurant/billing": "Sales & Billing", "/restaurant/expenses": "Expenses & Finance", "/restaurant/reports": "Reports & Analytics",
  "/restaurant/employees": "Employee & Payroll", "/restaurant/reservations": "Reservations", "/restaurant/loyalty": "Loyalty & Membership",
  "/restaurant/settings": "Settings",
};

const STORAGE_KEYS = {
  orders: "rms.orders",
  tables: "rms.tables",
  invoices: "rms.invoices",
};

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
  const [orderList, setOrderList] = useState(() => readStoredState(STORAGE_KEYS.orders, []));
  const [tableList, setTableList] = useState(() => {
    const savedOrders = readStoredState(STORAGE_KEYS.orders, []);
    return readStoredState(STORAGE_KEYS.tables, reconcileTablesWithOrders(initialTables, savedOrders));
  });
  const [invoiceList, setInvoiceList] = useState(() => readStoredState(STORAGE_KEYS.invoices, []));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [allNotifs, setAllNotifs] = useState([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSocketConnected(true), 1000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadBackendState() {
      try {
        const [ordersResponse, tablesResponse, salesResponse] = await Promise.all([
          ordersAPI.getAll(),
          tablesAPI.getAll(),
          salesAPI.getDashboard(),
        ]);

        if (ignore) return;

        const backendOrders = Array.isArray(ordersResponse.data)
          ? ordersResponse.data.map(mapApiOrder)
          : [];
        const backendTables = Array.isArray(tablesResponse.data)
          ? tablesResponse.data.map(mapApiTable)
          : [];
        const backendInvoices = [
          ...(Array.isArray(salesResponse.invoices) ? salesResponse.invoices.map(mapApiInvoice) : []),
          ...(Array.isArray(salesResponse.outstandingBills) ? salesResponse.outstandingBills.map(mapOutstandingBillToInvoice) : []),
        ];

        if (backendOrders.length > 0) setOrderList(backendOrders);
        if (backendTables.length > 0) setTableList(reconcileTablesWithOrders(backendTables, backendOrders));
        if (backendInvoices.length > 0) setInvoiceList(backendInvoices);
      } catch (error) {
        console.warn("[Layout] Using local data because backend load failed:", error);
      }
    }

    loadBackendState();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    writeStoredState(STORAGE_KEYS.orders, orderList);
  }, [orderList]);

  useEffect(() => {
    writeStoredState(STORAGE_KEYS.tables, tableList);
  }, [tableList]);

  useEffect(() => {
    writeStoredState(STORAGE_KEYS.invoices, invoiceList);
  }, [invoiceList]);

  const handleSocketEvent = useCallback((e) => {
    const toast = eventToast(e);
    if (!toast) return;
    setToasts((prev) => [...prev, toast]);
    setAllNotifs((prev) => [toast, ...prev].slice(0, 30));
    setUnread((n) => n + 1);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toast.id)), 5000);
  }, []);

  useRealtimeSocket(handleSocketEvent);

  if (!user || !user.role) return <Navigate to="/" replace />;

  // HMS roles that have NO access to RMS at all
  const HMS_ONLY = ["Reception", "Housekeeping"];
  if (HMS_ONLY.includes(user.role)) return <Navigate to="/" replace />;

  const title = pageTitles[location.pathname] ?? "Billify";

  // Map route paths to module names for permission checking
  const pathToModule = {
    "/restaurant": "dashboard",
    "/restaurant/orders": "orders",
    "/restaurant/kitchen": "kitchen",
    "/restaurant/tables": "tables",
    "/restaurant/menu": "menu",
    "/restaurant/inventory": "inventory",
    "/restaurant/billing": "sales",
    "/restaurant/expenses": "expenses",
    "/restaurant/reports": "reports",
    "/restaurant/employees": "employees",
    "/restaurant/reservations": "reservations",
    "/restaurant/loyalty": "loyalty",
    "/restaurant/settings": "settings"
  };

  const navItems = ALL_NAV_ITEMS.filter((item) => hasPermission(pathToModule[item.path], 'can_read'));

  const toastColors = {
    order: "border-amber-300 bg-amber-50",
    kot:   "border-emerald-300 bg-emerald-50",
    table: "border-blue-300 bg-blue-50",
    stock: "border-red-300 bg-red-50",
  };
  const toastDots = { order: "bg-amber-500", kot: "bg-emerald-500", table: "bg-blue-500", stock: "bg-red-500" };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-white border-r border-gray-100 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="px-3 pt-4 pb-3 border-b border-gray-100 shrink-0 flex items-center justify-between gap-1">
          {/* Module Switcher Segmented Control / Single Logo */}
          {user?.role === "Admin" || user?.role === "Accountant" || user?.role === "HMSAccountant" ? (
            <div className="flex bg-gray-50 border border-gray-150 p-1 rounded-2xl text-center flex-1 min-w-0">
              <button
                onClick={() => {
                  setSidebarOpen(false);
                  navigate("/");
                }}
                className="flex flex-col items-center justify-center p-2 rounded-xl transition-all cursor-pointer flex-1 min-w-0 text-gray-400 hover:text-gray-700 bg-transparent border border-transparent"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20 mb-2 opacity-50">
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
                className="flex flex-col items-center justify-center p-2 rounded-xl transition-all cursor-pointer flex-1 min-w-0 bg-white text-gray-900 shadow-md border border-gray-200/50"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20 mb-2">
                  <ChefHat size={16} className="text-white" />
                </div>
                <span className="text-gray-900 text-sm tracking-tight font-semibold block leading-none">Billfy</span>
                <p className="text-[9px] text-gray-400 mt-1.5 leading-none font-medium">Restaurant Manager</p>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 px-2 py-1.5 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
                <ChefHat size={18} className="text-white" />
              </div>
              <div className="flex-grow min-w-0 text-left">
                <span className="text-gray-900 text-sm tracking-tight font-semibold block leading-none">Billfy</span>
                <p className="text-[9px] text-gray-450 mt-1 leading-none font-medium">Restaurant Manager</p>
              </div>
            </div>
          )}

          <button className="lg:hidden text-gray-400 hover:text-gray-755 shrink-0 p-1" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon, badge, alert }) => (
            <NavLink key={path} to={path} end={path === "/restaurant"} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${isActive ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`
              }>
              {({ isActive }) => (
                <>
                  <Icon size={13} className={isActive ? "text-amber-500" : ""} />
                  <span className="flex-1">{label}</span>
                  {badge && <span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{badge}</span>}
                  {alert && !badge && <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-gray-100 shrink-0 space-y-0.5">
          <div className="flex gap-1 mb-2">
            <a href="/kiosk" target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] text-gray-400 hover:text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-200 transition-all">
              <Monitor size={11} /> Kiosk
            </a>
            <a href="/qr/1" target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] text-gray-400 hover:text-amber-600 hover:bg-amber-50 border border-transparent hover:border-amber-200 transition-all">
              <QrCode size={11} /> QR Demo
            </a>
          </div>
          {hasPermission('settings', 'can_read') && (
            <NavLink to="/restaurant/settings" onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${isActive ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`
              }>
              <Settings size={13} />Settings
            </NavLink>
          )}
          <div className="flex items-center gap-2.5 px-2 py-2 mt-1 border-t border-gray-50 pt-3">
            <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0 shadow-sm">
              {user.role === "Admin" ? "AM" : user.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-800 font-semibold truncate leading-tight">{user.name}</p>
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
          <div className="flex items-center gap-3">
            <button className="lg:hidden text-gray-500 hover:text-gray-800" onClick={() => setSidebarOpen(true)}><Menu size={18} /></button>
            <h1 className="text-gray-900 text-sm font-semibold">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsShiftModalOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-[10px] font-medium transition-colors"
            >
              <TerminalIcon size={12} />
              Shift
            </button>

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
                      <span className="text-[9px] text-gray-400">Socket.IO · Real-time</span>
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
          <Outlet context={{ orderList, setOrderList, tableList, setTableList, invoiceList, setInvoiceList }} />
        </main>
      </div>

      <div className="fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div key={toast.id}
            className={`flex items-start gap-2.5 px-3.5 py-3 rounded-xl border shadow-lg pointer-events-auto max-w-xs ${toastColors[toast.type]}`}
            style={{ animation: "slideUp 0.3s ease" }}>
            <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${toastDots[toast.type]}`} />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-800">{toast.title}</p>
              <p className="text-[10px] text-gray-500 truncate">{toast.desc}</p>
            </div>
            <span className="text-[9px] text-gray-400 shrink-0">{toast.time}</span>
          </div>
        ))}
      </div>

      <ShiftModal isOpen={isShiftModalOpen} onClose={() => setIsShiftModalOpen(false)} />

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
