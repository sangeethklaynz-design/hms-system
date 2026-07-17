import { NavLink, Outlet, useLocation, Navigate, useNavigate } from "react-router";
import {
  LayoutDashboard, Bed, CalendarDays, Calendar, Sparkles, TentTree, Package,
  Receipt, Wallet, BarChart3, Users, Settings, LogOut, Bell, Menu, X, Hotel, Wifi, Zap,
  Landmark, ChevronRight, ChevronDown, ChefHat, UtensilsCrossed, ClipboardList, TableProperties
} from "lucide-react";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth, ROLE_LABELS } from "../context/AuthContext";
import { fmtCurrency, hotelRooms, hotelServices, hotelReservations, buildHousekeepingList, buildHousekeepingTasks, calendarEvents, inventoryItems, expenses, incomes, employees, invoices } from "../data/mockData";
import { patchInvoicesBookedBy, patchReservationsBookedBy } from "../utils/bookingHelpers";
import { NotificationPanel } from "./NotificationPanel";
import {
  loadNotifications,
  countUnreadToday,
  createNotificationEntry,
  appendNotification,
  markAllReadToday,
  NOTIFICATION_SCOPES,
  saveNotifications,
} from "../utils/notificationStore";
import { ModuleSwitcher } from "./ModuleSwitcher";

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
  { path: "/services",    label: "Services",        icon: TentTree },
  { path: "/reservations",label: "Reservations",    icon: CalendarDays,   badge: "12" },
  { path: "/calendar",    label: "Calendar",        icon: Calendar },
  { path: "/housekeeping",label: "Housekeeping",    icon: Sparkles },
  { path: "/inventory",   label: "Inventory",       icon: Package,        alert: true },
  { path: "/finances",    label: "Finances",        icon: Landmark },
  { path: "/reports",     label: "Reports",         icon: BarChart3 },
  { path: "/employees",   label: "Employee",        icon: Users },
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
  "/services": "Services & Venues",
  "/reservations": "Reservation List",
  "/calendar": "Hotel Calendar", 
  "/housekeeping": "Housekeeping & Maintenance",
  "/inventory": "Inventory & Supplies",
  "/inventory/catalog": "Inventory Catalog",
  "/inventory/settings": "Inventory Settings",
  "/inventory/operations": "Operations",
  "/billing": "Sales & Billings", 
  "/income": "Income",
  "/expenses": "Expenses", 
  "/reports": "Reports & Analytics",
  "/employees": "Employee Directory",
  "/employees/shift-history": "Shift History",
  "/settings": "Settings",
};

const STORAGE_KEYS = {
  rooms: "hms.rooms.v2",
  reservations: "hms.reservations.v7",
  reservationsSeed: "hms.reservations.seed",
  housekeeping: "hms.housekeeping",
  housekeepingSeed: "hms.housekeeping.seed",
  housekeepingTasks: "hms.hk.tasks.v2",
  housekeepingTasksSeed: "hms.hk.tasks.seed",
  events: "hms.events",
  inventory: "hms.inventory",
  expenses: "hms.expenses.v4",
  income: "hms.income.v3",
  financeSeed: "hms.finance.seed",
  employees: "hms.employees",
  invoices: "hms.invoices.v4",
  invoicesSeed: "hms.invoices.seed",
  individualRooms: "hms.individualRooms.v2",
  services: "hms.services.v3",
  servicesSeed: "hms.services.seed",
  individualServices: "hms.individualServices.v1",
  blacklist: "hms.blacklistedGuests.v1",
};

/** Bump when demo services seed must replace or patch cached localStorage. */
const SERVICES_SEED_VERSION = "pool-image-fix-2026-07-17";

/** Bump when demo guest/reservation seed must replace cached localStorage. */
const RESERVATIONS_SEED_VERSION = "booked-by-v1-2026-07-17";

/** Bump when housekeeping room-status seed must include all physical rooms. */
const HOUSEKEEPING_SEED_VERSION = "all-rooms-v3-cleaners-2026-07-17";

const HOUSEKEEPING_TASKS_SEED_VERSION = "expanded-staff-v2-2026-07-17";

const INVOICES_SEED_VERSION = "booked-by-v1-2026-07-17";

const defaultIndividualRooms = [
  { id: "pr1", roomNumber: "ST01", type: "Standard", status: "Available" },
  { id: "pr2", roomNumber: "ST02", type: "Standard", status: "Occupied" },
  { id: "pr3", roomNumber: "ST03", type: "Standard", status: "Available" },
  { id: "pr4", roomNumber: "ST04", type: "Standard", status: "Cleaning" },
  { id: "pr5", roomNumber: "ST05", type: "Standard", status: "Maintenance" },

  { id: "pr6", roomNumber: "DX01", type: "Deluxe", status: "Available" },
  { id: "pr7", roomNumber: "DX02", type: "Deluxe", status: "Reserved" },
  { id: "pr8", roomNumber: "DX03", type: "Deluxe", status: "Available" },
  { id: "pr9", roomNumber: "DX04", type: "Deluxe", status: "Occupied" },
  { id: "pr10", roomNumber: "DX05", type: "Deluxe", status: "Out of service" },

  { id: "pr11", roomNumber: "SU01", type: "Suite", status: "Available" },
  { id: "pr12", roomNumber: "SU02", type: "Suite", status: "Available" },
  { id: "pr13", roomNumber: "SU03", type: "Suite", status: "Maintenance" },

  { id: "pr14", roomNumber: "S01", type: "Single", status: "Available" },
  { id: "pr15", roomNumber: "S02", type: "Single", status: "Available" },
  { id: "pr16", roomNumber: "S03", type: "Single", status: "Reserved" },
  { id: "pr17", roomNumber: "S04", type: "Single", status: "Out of service" },

  { id: "pr18", roomNumber: "FA01", type: "Family", status: "Available" },
  { id: "pr19", roomNumber: "FA02", type: "Family", status: "Occupied" },
  { id: "pr20", roomNumber: "FA03", type: "Family", status: "Cleaning" },
];

const defaultIndividualServices = [
  { id: "ps1", roomNumber: "BL01", type: "Ballroom", status: "Available" },
  { id: "ps2", roomNumber: "BL02", type: "Ballroom", status: "Reserved" },
  { id: "ps3", roomNumber: "BL03", type: "Ballroom", status: "Available" },
  { id: "ps4", roomNumber: "PO01", type: "Pool", status: "Available" },
  { id: "ps5", roomNumber: "PO02", type: "Pool", status: "Occupied" },
  { id: "ps6", roomNumber: "SH01", type: "Summer Hut", status: "Available" },
  { id: "ps7", roomNumber: "SH02", type: "Summer Hut", status: "Available" },
  { id: "ps8", roomNumber: "SH03", type: "Summer Hut", status: "Cleaning" },
  { id: "ps9", roomNumber: "GP01", type: "Garden Pavilion", status: "Available" },
  { id: "ps10", roomNumber: "GP02", type: "Garden Pavilion", status: "Maintenance" },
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

/** Bump when demo finance seed (invoice numbers, income descriptions) must replace cache. */
const FINANCE_SEED_VERSION = "demo-invoices-2026-07-17";

function loadFinanceState() {
  try {
    const seedOk = window.localStorage.getItem(STORAGE_KEYS.financeSeed) === FINANCE_SEED_VERSION;
    const savedExpenses = readStoredState(STORAGE_KEYS.expenses, null);
    const savedIncome = readStoredState(STORAGE_KEYS.income, null);
    if (
      seedOk &&
      Array.isArray(savedExpenses) && savedExpenses.length > 0 &&
      Array.isArray(savedIncome) && savedIncome.length > 0
    ) {
      return { expenses: savedExpenses, income: savedIncome };
    }
  } catch (error) {
    console.warn("[Layout] Failed to restore finance seed:", error);
  }
  writeStoredState(STORAGE_KEYS.expenses, expenses);
  writeStoredState(STORAGE_KEYS.income, incomes);
  try {
    window.localStorage.setItem(STORAGE_KEYS.financeSeed, FINANCE_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return { expenses, income: incomes };
}

function loadServicesSeed() {
  const patchServicesImages = (saved) =>
    saved.map((svc) => {
      const seedSvc = hotelServices.find((s) => s.id === svc.id || s.name === svc.name);
      const brokenPool =
        svc.name === "Pool" &&
        (!svc.image ||
          svc.image.includes("1576010276145") ||
          svc.image.includes("1575429198097"));
      if (brokenPool && seedSvc?.image) {
        return { ...svc, image: seedSvc.image };
      }
      if (!svc.image && seedSvc?.image) {
        return { ...svc, image: seedSvc.image };
      }
      return svc;
    });

  try {
    const seedOk = window.localStorage.getItem(STORAGE_KEYS.servicesSeed) === SERVICES_SEED_VERSION;
    const saved = readStoredState(STORAGE_KEYS.services, null);
    if (seedOk && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
    if (Array.isArray(saved) && saved.length > 0) {
      const patched = patchServicesImages(saved);
      writeStoredState(STORAGE_KEYS.services, patched);
      try {
        window.localStorage.setItem(STORAGE_KEYS.servicesSeed, SERVICES_SEED_VERSION);
      } catch (_) { /* ignore */ }
      return patched;
    }
  } catch (error) {
    console.warn("[Layout] Failed to restore services seed:", error);
  }
  writeStoredState(STORAGE_KEYS.services, hotelServices);
  try {
    window.localStorage.setItem(STORAGE_KEYS.servicesSeed, SERVICES_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return hotelServices;
}

function loadReservationsSeed() {
  try {
    const seedOk = window.localStorage.getItem(STORAGE_KEYS.reservationsSeed) === RESERVATIONS_SEED_VERSION;
    const saved = readStoredState(STORAGE_KEYS.reservations, null);
    if (seedOk && Array.isArray(saved) && saved.length > 0) {
      const patched = patchReservationsBookedBy(saved);
      if (patched.some((r, i) => r.bookedBy !== saved[i]?.bookedBy)) {
        writeStoredState(STORAGE_KEYS.reservations, patched);
      }
      return patched;
    }
  } catch (error) {
    console.warn("[Layout] Failed to restore reservations seed:", error);
  }
  const seed = patchReservationsBookedBy(hotelReservations);
  writeStoredState(STORAGE_KEYS.reservations, seed);
  try {
    window.localStorage.setItem(STORAGE_KEYS.reservationsSeed, RESERVATIONS_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return seed;
}

function loadHousekeepingSeed() {
  try {
    const seedOk =
      window.localStorage.getItem(STORAGE_KEYS.housekeepingSeed) === HOUSEKEEPING_SEED_VERSION;
    const saved = readStoredState(STORAGE_KEYS.housekeeping, null);
    if (seedOk && Array.isArray(saved) && saved.length >= 20) {
      return saved;
    }
  } catch (error) {
    console.warn("[Layout] Failed to restore housekeeping seed:", error);
  }
  const seed = buildHousekeepingList();
  writeStoredState(STORAGE_KEYS.housekeeping, seed);
  try {
    window.localStorage.setItem(STORAGE_KEYS.housekeepingSeed, HOUSEKEEPING_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return seed;
}

function loadHousekeepingTasksSeed() {
  try {
    const seedOk =
      window.localStorage.getItem(STORAGE_KEYS.housekeepingTasksSeed) ===
      HOUSEKEEPING_TASKS_SEED_VERSION;
    const saved = readStoredState(STORAGE_KEYS.housekeepingTasks, null);
    if (seedOk && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
  } catch (error) {
    console.warn("[Layout] Failed to restore housekeeping tasks seed:", error);
  }
  const seed = buildHousekeepingTasks();
  writeStoredState(STORAGE_KEYS.housekeepingTasks, seed);
  try {
    window.localStorage.setItem(STORAGE_KEYS.housekeepingTasksSeed, HOUSEKEEPING_TASKS_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return seed;
}

function loadInvoicesSeed(reservations) {
  const patchedSeed = patchInvoicesBookedBy(invoices, reservations);
  try {
    const seedOk =
      window.localStorage.getItem(STORAGE_KEYS.invoicesSeed) === INVOICES_SEED_VERSION;
    const saved = readStoredState(STORAGE_KEYS.invoices, null);
    if (seedOk && Array.isArray(saved) && saved.length > 0) {
      const patched = patchInvoicesBookedBy(saved, reservations);
      const dummyIds = ["INV-2026-003", "INV-2026-004", "INV-2026-005"];
      const missingDummies = patchedSeed.filter(
        (inv) => dummyIds.includes(inv.id) && !patched.some((s) => s.id === inv.id)
      );
      const merged = missingDummies.length > 0 ? [...patched, ...missingDummies] : patched;
      if (merged.some((inv, i) => inv.bookedBy !== saved[i]?.bookedBy)) {
        writeStoredState(STORAGE_KEYS.invoices, merged);
      }
      return merged;
    }
    if (Array.isArray(saved) && saved.length > 0) {
      const patched = patchInvoicesBookedBy(saved, reservations);
      writeStoredState(STORAGE_KEYS.invoices, patched);
      try {
        window.localStorage.setItem(STORAGE_KEYS.invoicesSeed, INVOICES_SEED_VERSION);
      } catch (_) { /* ignore */ }
      return patched;
    }
  } catch (error) {
    console.warn("[Layout] Failed to restore invoices seed:", error);
  }
  writeStoredState(STORAGE_KEYS.invoices, patchedSeed);
  try {
    window.localStorage.setItem(STORAGE_KEYS.invoicesSeed, INVOICES_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return patchedSeed;
}

export function Layout() {
  const { user, logout, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // HMS state variables
  const [roomsList, setRoomsList] = useState(() => readStoredState(STORAGE_KEYS.rooms, hotelRooms));
  const [reservationsList, setReservationsList] = useState(() => loadReservationsSeed());
  const [individualRoomsList, setIndividualRoomsList] = useState(() => readStoredState(STORAGE_KEYS.individualRooms, defaultIndividualRooms));
  const [servicesList, setServicesList] = useState(() => loadServicesSeed());
  const [individualServicesList, setIndividualServicesList] = useState(() => readStoredState(STORAGE_KEYS.individualServices, defaultIndividualServices));
  const [blacklistedGuestIds, setBlacklistedGuestIds] = useState(() => readStoredState(STORAGE_KEYS.blacklist, []));
  const [housekeepingListState, setHousekeepingListState] = useState(() => loadHousekeepingSeed());
  const [housekeepingTasksState, setHousekeepingTasksState] = useState(() =>
    loadHousekeepingTasksSeed()
  );
  const [eventsList, setEventsList] = useState(() => readStoredState(STORAGE_KEYS.events, calendarEvents));
  const [inventoryList, setInventoryList] = useState(() => readStoredState(STORAGE_KEYS.inventory, inventoryItems));
  const initialFinance = loadFinanceState();
  const [expenseList, setExpenseList] = useState(() => initialFinance.expenses);
  const [incomeList, setIncomeList] = useState(() => initialFinance.income);
  const [employeeList, setEmployeeList] = useState(() => readStoredState(STORAGE_KEYS.employees, employees));
  const [invoiceList, setInvoiceList] = useState(() =>
    loadInvoicesSeed(loadReservationsSeed())
  );
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inventoryExpanded, setInventoryExpanded] = useState(false);
  
  useEffect(() => {
    if (location.pathname.startsWith("/inventory")) {
      setInventoryExpanded(true);
    }
    if (["/billing", "/income", "/expenses"].some((p) => location.pathname.startsWith(p))) {
      setFinanceExpanded(true);
    }
    if (location.pathname.startsWith("/employees")) {
      setEmployeeExpanded(true);
    }
  }, [location.pathname]);

  const [financeExpanded, setFinanceExpanded] = useState(false);
  const [employeeExpanded, setEmployeeExpanded] = useState(false);
  const [restaurantExpanded, setRestaurantExpanded] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState(() =>
    loadNotifications(NOTIFICATION_SCOPES.HMS)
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

  // Sync to local storage
  useEffect(() => { writeStoredState(STORAGE_KEYS.rooms, roomsList); }, [roomsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.reservations, reservationsList); }, [reservationsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.individualRooms, individualRoomsList); }, [individualRoomsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.services, servicesList); }, [servicesList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.individualServices, individualServicesList); }, [individualServicesList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.housekeeping, housekeepingListState); }, [housekeepingListState]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.housekeepingTasks, housekeepingTasksState); }, [housekeepingTasksState]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.events, eventsList); }, [eventsList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.inventory, inventoryList); }, [inventoryList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.expenses, expenseList); }, [expenseList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.income, incomeList); }, [incomeList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.employees, employeeList); }, [employeeList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.invoices, invoiceList); }, [invoiceList]);
  useEffect(() => { writeStoredState(STORAGE_KEYS.blacklist, blacklistedGuestIds); }, [blacklistedGuestIds]);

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
    "/services": "rooms",
    "/reservations": "reservations",
    "/calendar": "calendar",
    "/housekeeping": "housekeeping",
    "/inventory": "inventory",
    "/billing": "sales",
    "/income": "expenses",
    "/expenses": "expenses",
    "/reports": "reports",
    "/employees": "employees",
    "/employees/shift-history": "employees",
    "/settings": "settings"
  };

  const navItems = ALL_NAV_ITEMS.filter((item) => {
    if (item.path === "/finances") {
      return (
        hasPermission("sales", "can_read") ||
        hasPermission("expenses", "can_read")
      );
    }
    if (item.path === "/employees") {
      return hasPermission("employees", "can_read");
    }
    return hasPermission(pathToModule[item.path], "can_read");
  });

  const triggerToast = (type, title, desc) => {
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
          scope: NOTIFICATION_SCOPES.HMS,
        }),
        NOTIFICATION_SCOPES.HMS
      )
    );
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = markAllReadToday(prev);
      saveNotifications(next, NOTIFICATION_SCOPES.HMS);
      return next;
    });
  };

  const toastColors = {
    booking: "border-[#01052a]/20 bg-white",
    housekeeping: "border-[#01052a]/20 bg-white",
    maintenance: "border-[#01052a]/20 bg-white",
    stock: "border-[#01052a]/20 bg-white",
    default: "border-gray-200 bg-white",
  };
  const toastDots = {
    booking: "bg-[#01052a]",
    housekeeping: "bg-[#01052a]",
    maintenance: "bg-[#01052a]",
    stock: "bg-[#01052a]",
    default: "bg-[#01052a]",
  };

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-[#01052a] text-white border-r border-white/10 flex flex-col transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="px-3 pt-4 pb-3 border-b border-white/10 shrink-0 flex items-center justify-between gap-1">
          <ModuleSwitcher
            current="hms"
            canSwitch={user?.role === "Admin" || user?.role === "HMSAccountant" || user?.role === "Accountant"}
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
          {navItems.map((item) => {
            if (item.label === "Employee") {
              const employeeLinks = [
                { to: "/employees", label: "Employee Directory" },
                { to: "/employees/shift-history", label: "Shift History" },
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
                          end={link.to === "/employees"}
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
            if (item.label === "Finances") {
              const financeLinks = [
                { to: "/billing", label: "Sales & Billings", module: "sales" },
                { to: "/income", label: "Income", module: "expenses" },
                { to: "/expenses", label: "Expenses", module: "expenses" },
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
            if (item.label === "Inventory") {
              return (
                <div key="inventory-group" className="space-y-1">
                  <button
                    onClick={() => setInventoryExpanded(!inventoryExpanded)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all border border-transparent text-white/70 hover:text-white hover:bg-white/10 cursor-pointer`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Package size={13} />
                      <span>Inventory</span>
                    </div>
                    <ChevronDown size={12} className={`transition-transform duration-200 ${inventoryExpanded ? "rotate-180" : ""}`} />
                  </button>
                  {inventoryExpanded && (
                    <div className="pl-6 space-y-1">
                      <NavLink
                        to="/inventory/catalog"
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
                        to="/inventory/operations"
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
                        to="/inventory/settings"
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
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                    isActive
                      ? "bg-white/10 border border-white/20 text-white shadow-inner"
                      : "border border-transparent text-white/70 hover:text-white hover:bg-white/10"
                  }`
                }
              >
                <item.icon size={13} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* User profile section at bottom of sidebar */}
        <div className="p-3 border-t border-white/10 shrink-0">
          {/* Settings NavLink — only shown if user has settings permission */}
          {hasPermission('settings', 'can_read') && (
          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all mb-2.5 ${
                isActive
                  ? "bg-white/10 border border-white/20 text-white shadow-inner"
                  : "border border-transparent text-white/70 hover:text-white hover:bg-white/10"
              }`
            }
          >
            <Settings size={13} />
            Settings
          </NavLink>
          )}

          {/* User Profile Widget */}
          <div className="flex items-center gap-2.5 px-2 py-2 mt-1 border-t border-white/10 pt-3">
            <div className="w-9 h-9 rounded-full bg-white text-indigo-900 flex items-center justify-center text-[11px] font-bold shrink-0 shadow-md">
              {user.avatar || user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white font-semibold truncate leading-tight">
                {user.name}
              </p>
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
            roomsList, setRoomsList, 
            reservationsList, setReservationsList, 
            individualRoomsList, setIndividualRoomsList,
            servicesList, setServicesList,
            individualServicesList, setIndividualServicesList,
            housekeepingList: housekeepingListState, setHousekeepingList: setHousekeepingListState,
            housekeepingTasks: housekeepingTasksState, setHousekeepingTasks: setHousekeepingTasksState,
            eventsList, setEventsList, 
            inventoryList, setInventoryList, 
            expenseList, setExpenseList,
            incomeList, setIncomeList,
            employeeList, setEmployeeList, 
            invoiceList, setInvoiceList,
            blacklistedGuestIds, setBlacklistedGuestIds,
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
