import { NavLink, Outlet, useLocation, Navigate, useNavigate } from "react-router";
import {
  LayoutDashboard, UtensilsCrossed, TableProperties, ClipboardList,
  Receipt, Bell, Settings, ChefHat, Menu, X, ConciergeBell, Package,
  Wallet, Users, BarChart3, CalendarDays, LogOut, Wifi, Zap, Crown, QrCode, Monitor, Hotel, ChevronDown, Landmark
} from "lucide-react";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth, ROLE_LABELS } from "../../context/AuthContext";
import { invoices as initialInvoices, orders as initialOrders, tables as initialTables, inventoryItems, expenses as initialExpenses } from "../data/mockData";
import { reconcileTablesWithOrders } from "../../utils/orderTableState";
import { ModuleSwitcher } from "../ModuleSwitcher";
import { NotificationPanel } from "../NotificationPanel";
import {
  loadNotifications,
  countUnreadToday,
  createNotificationEntry,
  appendNotification,
  markAllReadToday,
  NOTIFICATION_SCOPES,
  saveNotifications,
} from "../../utils/notificationStore";
import {
  mapApiInvoice,
  mapApiOrder,
  mapApiTable,
  mapOutstandingBillToInvoice,
  ordersAPI,
  salesAPI,
  tablesAPI,
} from "../../../services/api";

const ALL_NAV_ITEMS = [
  { path: "/restaurant",            label: "Dashboard",       icon: LayoutDashboard },
  { path: "/restaurant/orders",      label: "Orders",          icon: ClipboardList },
  { path: "/restaurant/kitchen",     label: "Kitchen Display", icon: ConciergeBell },
  { path: "/restaurant/tables",      label: "Tables",          icon: TableProperties },
  { path: "/restaurant/menu",        label: "Menu",            icon: UtensilsCrossed },
  { path: "/restaurant/inventory",   label: "Inventory",       icon: Package,        alert: true },
  { path: "/restaurant/finances",    label: "Finances",        icon: Landmark },
  { path: "/restaurant/reports",     label: "Reports",         icon: BarChart3 },
  { path: "/restaurant/employees",   label: "Employee",        icon: Users },
  { path: "/restaurant/reservations",label: "Reservations",    icon: CalendarDays },
  { path: "/restaurant/loyalty",     label: "Loyalty & Members", icon: Crown },
];

const ROLE_COLORS = {
  Admin: "from-violet-500 to-purple-600",
  Cashier: "from-blue-500 to-indigo-500",
  Waiter: "from-emerald-500 to-teal-500",
  Chef: "from-orange-500 to-red-500",
  Accountant: "from-amber-500 to-yellow-500",
};

const pageTitles = {
  "/restaurant": "Dashboard", "/restaurant/orders": "Order Management", "/restaurant/kitchen": "Kitchen Display (KOT)",
  "/restaurant/tables": "Table Management", "/restaurant/menu": "Menu Management",   "/restaurant/inventory": "Inventory & Supplies",
  "/restaurant/inventory/catalog": "Inventory Catalog",
  "/restaurant/inventory/settings": "Inventory Settings",
  "/restaurant/inventory/operations": "Operations",
  "/restaurant/billing": "Sales & Billings", "/restaurant/expenses": "Expenses & Finance", "/restaurant/reports": "Reports & Analytics",
  "/restaurant/employees": "Employee Directory",
  "/restaurant/employees/shift-history": "Shift History", "/restaurant/reservations": "Reservations", "/restaurant/loyalty": "Loyalty & Membership",
  "/restaurant/settings": "Settings",
};

const STORAGE_KEYS = {
  orders: "rms.orders",
  tables: "rms.tables",
  invoices: "rms.invoices",
  inventory: "rms.inventory",
  expenses: "rms.expenses",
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
  const [inventoryList, setInventoryList] = useState(() => readStoredState(STORAGE_KEYS.inventory, inventoryItems));
  const [expenseList, setExpenseList] = useState(() => readStoredState(STORAGE_KEYS.expenses, initialExpenses));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inventoryExpanded, setInventoryExpanded] = useState(false);
  const [financeExpanded, setFinanceExpanded] = useState(false);
  const [employeeExpanded, setEmployeeExpanded] = useState(false);
  
  useEffect(() => {
    if (location.pathname.startsWith("/restaurant/inventory")) {
      setInventoryExpanded(true);
    }
    if (
      location.pathname.startsWith("/restaurant/billing") ||
      location.pathname.startsWith("/restaurant/expenses")
    ) {
      setFinanceExpanded(true);
    }
    if (location.pathname.startsWith("/restaurant/employees")) {
      setEmployeeExpanded(true);
    }
  }, [location.pathname]);

  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState(() =>
    loadNotifications(NOTIFICATION_SCOPES.RMS)
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  const unreadToday = useMemo(() => countUnreadToday(notifications), [notifications]);
  const headerDate = useMemo(() => {
    const now = new Date();
    return {
      line1: now.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric" }),
      line2: String(now.getFullYear()),
    };
  }, []);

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

  useEffect(() => {
    writeStoredState(STORAGE_KEYS.inventory, inventoryList);
  }, [inventoryList]);

  useEffect(() => {
    writeStoredState(STORAGE_KEYS.expenses, expenseList);
  }, [expenseList]);

  const triggerToast = useCallback((type, title, desc) => {
    const now = new Date();
    const id = `t-${now.getTime()}`;
    const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const toast = { id, type, title, desc, time };
    setToasts((prev) => [...prev, toast]);
    setNotifications((prev) =>
      appendNotification(
        prev,
        createNotificationEntry({
          type,
          title,
          description: desc,
          user,
          scope: NOTIFICATION_SCOPES.RMS,
        }),
        NOTIFICATION_SCOPES.RMS
      )
    );
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  }, [user]);

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = markAllReadToday(prev);
      saveNotifications(next, NOTIFICATION_SCOPES.RMS);
      return next;
    });
  };

  if (!user || !user.role) return <Navigate to="/" replace />;

  const HMS_ONLY = ["Reception", "Housekeeping"];
  if (HMS_ONLY.includes(user.role)) return <Navigate to="/" replace />;

  const title = pageTitles[location.pathname] ?? "Billify";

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
    "/restaurant/employees/shift-history": "employees",
    "/restaurant/reservations": "reservations",
    "/restaurant/loyalty": "loyalty",
    "/restaurant/settings": "settings",
  };

  const navItems = ALL_NAV_ITEMS.filter((item) => {
    if (item.path === "/restaurant/loyalty") return false;
    if (item.path === "/restaurant/finances") {
      return hasPermission("sales", "can_read") || hasPermission("expenses", "can_read");
    }
    if (item.path === "/restaurant/employees") {
      return hasPermission("employees", "can_read");
    }
    return hasPermission(pathToModule[item.path], "can_read");
  });

  // Block deep-links to modules the current RMS staff role cannot open
  const resolveModule = (pathname) => {
    if (pathname.startsWith("/restaurant/inventory")) return "inventory";
    if (pathname.startsWith("/restaurant/billing")) return "sales";
    if (pathname.startsWith("/restaurant/expenses")) return "expenses";
    if (pathname.startsWith("/restaurant/employees")) return "employees";
    if (pathname.startsWith("/restaurant/orders")) return "orders";
    if (pathname.startsWith("/restaurant/kitchen")) return "kitchen";
    if (pathname.startsWith("/restaurant/tables")) return "tables";
    if (pathname.startsWith("/restaurant/menu")) return "menu";
    if (pathname.startsWith("/restaurant/reports")) return "reports";
    if (pathname.startsWith("/restaurant/reservations")) return "reservations";
    if (pathname.startsWith("/restaurant/loyalty")) return "loyalty";
    if (pathname.startsWith("/restaurant/settings")) return "settings";
    if (pathname === "/restaurant" || pathname === "/restaurant/") return "dashboard";
    return pathToModule[pathname];
  };
  const activeModule = resolveModule(location.pathname);
  const canViewCurrent =
    !activeModule ||
    hasPermission(activeModule, "can_read") ||
    (activeModule === "sales" && hasPermission("sales", "can_read")) ||
    (activeModule === "expenses" && hasPermission("expenses", "can_read"));
  if (!canViewCurrent && navItems.length > 0) {
    const fallback = navItems[0].path === "/restaurant/finances"
      ? (hasPermission("sales", "can_read") ? "/restaurant/billing" : "/restaurant/expenses")
      : navItems[0].path;
    return <Navigate to={fallback} replace />;
  }

  const toastColors = {
    order: "border-[#01052a]/20 bg-white",
    kot: "border-[#01052a]/20 bg-white",
    table: "border-[#01052a]/20 bg-white",
    stock: "border-[#01052a]/20 bg-white",
    booking: "border-[#01052a]/20 bg-white",
    housekeeping: "border-[#01052a]/20 bg-white",
    maintenance: "border-[#01052a]/20 bg-white",
    default: "border-gray-200 bg-white",
  };
  const toastDots = {
    order: "bg-[#01052a]",
    kot: "bg-[#01052a]",
    table: "bg-[#01052a]",
    stock: "bg-[#01052a]",
    booking: "bg-[#01052a]",
    housekeeping: "bg-[#01052a]",
    maintenance: "bg-[#01052a]",
    default: "bg-[#01052a]",
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-[#01052a] text-white border-r border-white/10 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="px-3 pt-4 pb-3 border-b border-white/10 shrink-0 flex items-center justify-between gap-1">
          <ModuleSwitcher
            current="rms"
            canSwitch={
              user?.role === "Admin" ||
              user?.role === "Accountant" ||
              user?.role === "HMSAccountant"
            }
            onNavigate={(path) => {
              setSidebarOpen(false);
              navigate(path);
            }}
          />

          <button className="lg:hidden text-white/60 hover:text-white shrink-0 p-1" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon, badge, alert }) => {
            if (label === "Employee") {
              const employeeLinks = [
                { to: "/restaurant/employees", label: "Employee Directory" },
                { to: "/restaurant/employees/shift-history", label: "Shift History" },
              ];

              return (
                <div key="employee-group" className="space-y-1">
                  <button
                    onClick={() => setEmployeeExpanded(!employeeExpanded)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all border border-transparent text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Users size={13} />
                      <span>Employee</span>
                    </div>
                    <ChevronDown size={12} className={`transition-transform duration-200 ${employeeExpanded ? "rotate-180" : ""}`} />
                  </button>
                  {employeeExpanded && (
                    <div className="pl-6 space-y-1">
                      {employeeLinks.map((link) => (
                        <NavLink
                          key={link.to}
                          to={link.to}
                          end={link.to === "/restaurant/employees"}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                              isActive
                                ? "bg-white/10 border border-white/20 text-white shadow-inner"
                                : "border border-transparent text-white/60 hover:text-white hover:bg-white/5"
                            }`
                          }
                        >
                          {link.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            if (label === "Finances") {
              const financeLinks = [
                { to: "/restaurant/billing", label: "Sales & Billings", module: "sales" },
                { to: "/restaurant/expenses", label: "Expenses", module: "expenses" },
              ].filter((link) => hasPermission(link.module, "can_read"));

              if (financeLinks.length === 0) return null;

              return (
                <div key="finances-group" className="space-y-1">
                  <button
                    onClick={() => setFinanceExpanded(!financeExpanded)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all border border-transparent text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Landmark size={13} />
                      <span>Finances</span>
                    </div>
                    <ChevronDown size={12} className={`transition-transform duration-200 ${financeExpanded ? "rotate-180" : ""}`} />
                  </button>
                  {financeExpanded && (
                    <div className="pl-6 space-y-1">
                      {financeLinks.map((link) => (
                        <NavLink
                          key={link.to}
                          to={link.to}
                          onClick={() => setSidebarOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                              isActive
                                ? "bg-white/10 border border-white/20 text-white shadow-inner"
                                : "border border-transparent text-white/60 hover:text-white hover:bg-white/5"
                            }`
                          }
                        >
                          {link.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            if (label === "Inventory") {
              return (
                <div key="inventory-group" className="space-y-1">
                  <button
                    onClick={() => setInventoryExpanded(!inventoryExpanded)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all border border-transparent text-white/70 hover:text-white hover:bg-white/10 cursor-pointer`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon size={13} />
                      <span>Inventory</span>
                    </div>
                    <ChevronDown size={12} className={`transition-transform duration-200 ${inventoryExpanded ? "rotate-180" : ""}`} />
                  </button>
                  {inventoryExpanded && (
                    <div className="pl-6 space-y-1">
                      <NavLink
                        to="/restaurant/inventory/catalog"
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                            isActive
                              ? "bg-white/10 border border-white/20 text-white shadow-inner"
                              : "border border-transparent text-white/60 hover:text-white hover:bg-white/5"
                          }`
                        }
                      >
                        Inventory Catalog
                      </NavLink>
                      <NavLink
                        to="/restaurant/inventory/operations"
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                            isActive
                              ? "bg-white/10 border border-white/20 text-white shadow-inner"
                              : "border border-transparent text-white/60 hover:text-white hover:bg-white/5"
                          }`
                        }
                      >
                        Operations
                      </NavLink>
                      <NavLink
                        to="/restaurant/inventory/settings"
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-all ${
                            isActive
                              ? "bg-white/10 border border-white/20 text-white shadow-inner"
                              : "border border-transparent text-white/60 hover:text-white hover:bg-white/5"
                          }`
                        }
                      >
                        Settings
                      </NavLink>
                    </div>
                  )}
                </div>
              );
            }
            return (
              <NavLink key={path} to={path} end={path === "/restaurant"} onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${isActive ? "bg-white/10 border border-white/20 text-white shadow-inner" : "border border-transparent text-white/70 hover:text-white hover:bg-white/10"}`
                }>
                {({ isActive }) => (
                  <>
                    <Icon size={13} className={isActive ? "text-white" : ""} />
                    <span className="flex-1">{label}</span>
                    {badge && <span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{badge}</span>}
                    {alert && !badge && <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="px-3 py-3 border-t border-white/10 shrink-0 space-y-0.5">
          <div className="flex gap-1 mb-2">
            <a href="/kiosk" target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] text-white/60 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20 transition-all">
              <Monitor size={11} /> Kiosk
            </a>
            <a href="/qr/1" target="_blank" rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[10px] text-white/60 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/20 transition-all">
              <QrCode size={11} /> QR Demo
            </a>
          </div>
          {hasPermission('settings', 'can_read') && (
            <NavLink to="/restaurant/settings" onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${isActive ? "bg-white/10 border border-white/20 text-white shadow-inner" : "border border-transparent text-white/70 hover:text-white hover:bg-white/10"}`
              }>
              <Settings size={13} />Settings
            </NavLink>
          )}
          <div className="flex items-center gap-2.5 px-2 py-2 mt-1 border-t border-white/10 pt-3">
            <div className="w-9 h-9 rounded-full bg-white text-indigo-900 flex items-center justify-center text-[11px] font-bold shrink-0 shadow-md">
              {user.avatar || user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white font-semibold truncate leading-tight">{user.name}</p>
              <p className="text-[10px] text-white/60 font-medium mt-0.5 leading-none">{ROLE_LABELS[user.role]}</p>
            </div>
            <button onClick={logout} title="Sign out" className="text-white/60 hover:text-red-400 transition-colors ml-auto p-1 cursor-pointer">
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
            <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] transition-all ${socketConnected ? "bg-emerald-50 border-emerald-200 text-emerald-600" : "bg-gray-50 border-gray-200 text-gray-400"}`}>
              {socketConnected ? <Wifi size={10} /> : <Zap size={10} />}
              {socketConnected ? "Live" : "Connecting…"}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((open) => !open)}
                className="relative p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-all"
              >
                <Bell size={16} />
                {unreadToday > 0 && (
                  <span className="absolute top-1 right-1 min-w-4 h-4 px-0.5 bg-rose-500 rounded-full text-[8px] text-white font-bold flex items-center justify-center">
                    {unreadToday > 9 ? "9+" : unreadToday}
                  </span>
                )}
              </button>

              <NotificationPanel
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
                notifications={notifications}
                setNotifications={setNotifications}
                user={user}
                onMarkAllRead={handleMarkAllNotificationsRead}
              />
            </div>

            <div className="hidden sm:block text-right">
              <p className="text-[10px] text-gray-400">{headerDate.line1}</p>
              <p className="text-[10px] text-gray-300 -mt-0.5">{headerDate.line2}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet context={{
            orderList, setOrderList,
            tableList, setTableList,
            invoiceList, setInvoiceList,
            inventoryList, setInventoryList,
            expenseList, setExpenseList,
            reservationsList: [],
            triggerToast,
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
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-gray-400 hover:text-gray-700 transition-colors p-0.5 rounded-lg hover:bg-black/5 cursor-pointer flex items-center justify-center"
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
