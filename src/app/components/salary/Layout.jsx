import { NavLink, Outlet, useLocation, Navigate, useNavigate } from "react-router";
import {
  LayoutDashboard, Users, Building2, Briefcase, MapPin,
  Calculator, CalendarCheck, CheckSquare, FileText,
  DollarSign, BarChart3, Settings, UserCog, ScrollText,
  LogOut, Menu, X, TrendingUp, FileSpreadsheet, Send, ChevronDown, Bell,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useAuth, ROLE_LABELS } from "../../context/AuthContext";
import { ModuleSwitcher } from "../ModuleSwitcher";
import { NotificationPanel } from "../NotificationPanel";
import { loadSalaryStore, saveSalaryStore } from "../../data/salaryMockData";
import {
  appendNotification,
  countUnreadToday,
  createNotificationEntry,
  loadNotifications,
  markAllReadToday,
  NOTIFICATION_SCOPES,
  saveNotifications,
} from "../../utils/notificationStore";

const NAV_SECTIONS = [
  {
    id: "main",
    items: [{ path: "/salary", label: "Dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    id: "hr",
    label: "HR Management",
    items: [
      { path: "/salary/employees", label: "Employees", icon: Users },
      { path: "/salary/departments", label: "Departments", icon: Building2 },
      { path: "/salary/positions", label: "Positions", icon: Briefcase },
      { path: "/salary/locations", label: "Locations", icon: MapPin },
    ],
  },
  {
    id: "payroll",
    label: "Payroll",
    items: [
      { path: "/salary/payroll", label: "Payroll Runs", icon: Calculator },
      { path: "/salary/attendance", label: "Attendance", icon: CalendarCheck },
      { path: "/salary/approvals", label: "Approvals", icon: CheckSquare },
      { path: "/salary/payslips", label: "Payslips", icon: FileText },
    ],
  },
  {
    id: "config",
    label: "Configuration",
    items: [
      { path: "/salary/salary-components", label: "Salary Components", icon: DollarSign },
      { path: "/salary/salary-grades", label: "Salary Grades", icon: TrendingUp },
      { path: "/salary/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    items: [{ path: "/salary/reports", label: "Reports", icon: BarChart3 }],
  },
  {
    id: "self",
    label: "Self Service",
    items: [
      { path: "/salary/my/payslips", label: "My Payslips", icon: FileSpreadsheet },
      { path: "/salary/my/requests", label: "My Requests", icon: Send },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      { path: "/salary/users", label: "Users", icon: UserCog },
      { path: "/salary/audit-logs", label: "Audit Logs", icon: ScrollText },
    ],
  },
];

const pageTitles = {
  "/salary": "Dashboard",
  "/salary/employees": "Employees",
  "/salary/departments": "Departments",
  "/salary/positions": "Positions",
  "/salary/locations": "Locations",
  "/salary/payroll": "Payroll Runs",
  "/salary/attendance": "Attendance",
  "/salary/approvals": "Approvals",
  "/salary/payslips": "Payslips",
  "/salary/salary-components": "Salary Components",
  "/salary/salary-grades": "Salary Grades",
  "/salary/settings": "Settings",
  "/salary/reports": "Reports",
  "/salary/my/payslips": "My Payslips",
  "/salary/my/requests": "My Requests",
  "/salary/users": "Users",
  "/salary/audit-logs": "Audit Logs",
};

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [store, setStore] = useState(() => loadSalaryStore());
  const [notifications, setNotifications] = useState(() =>
    loadNotifications(NOTIFICATION_SCOPES.SALARY)
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [openSections, setOpenSections] = useState({
    hr: true,
    payroll: true,
    config: false,
    reports: true,
    self: false,
    admin: false,
  });

  useEffect(() => {
    saveSalaryStore(store);
  }, [store]);

  useEffect(() => {
    const path = location.pathname;
    if (path.includes("/employees") || path.includes("/departments") || path.includes("/positions") || path.includes("/locations")) {
      setOpenSections((s) => ({ ...s, hr: true }));
    }
    if (path.includes("/payroll") || path.includes("/attendance") || path.includes("/approvals") || path.includes("/payslips")) {
      setOpenSections((s) => ({ ...s, payroll: true }));
    }
    if (path.includes("/salary-components") || path.includes("/salary-grades") || path.includes("/settings")) {
      setOpenSections((s) => ({ ...s, config: true }));
    }
    if (path.includes("/users") || path.includes("/audit-logs")) {
      setOpenSections((s) => ({ ...s, admin: true }));
    }
    if (path.includes("/my/")) {
      setOpenSections((s) => ({ ...s, self: true }));
    }
  }, [location.pathname]);

  const headerDate = useMemo(() => {
    const now = new Date();
    return {
      line1: now.toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric" }),
      line2: String(now.getFullYear()),
    };
  }, []);

  if (!user || !user.role) return <Navigate to="/" replace />;

  // Salary module: Admin + accountants can enter; Reception/Housekeeping blocked
  const BLOCKED = ["Reception", "Housekeeping", "Waiter", "Chef", "Cashier"];
  if (BLOCKED.includes(user.role)) return <Navigate to="/" replace />;

  const title = pageTitles[location.pathname] ?? "Salary Manager";
  const canSwitch =
    user?.role === "Admin" ||
    user?.role === "Accountant" ||
    user?.role === "HMSAccountant";

  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateStore = (key, value) => {
    setStore((prev) => ({ ...prev, [key]: typeof value === "function" ? value(prev[key]) : value }));
  };

  const triggerToast = (type, title, description) => {
    setNotifications((prev) =>
      appendNotification(
        prev,
        createNotificationEntry({
          type,
          title,
          description,
          user,
          scope: NOTIFICATION_SCOPES.SALARY,
        }),
        NOTIFICATION_SCOPES.SALARY
      )
    );
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = markAllReadToday(prev);
      saveNotifications(next, NOTIFICATION_SCOPES.SALARY);
      return next;
    });
  };

  const unreadToday = countUnreadToday(notifications);

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 overflow-hidden">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-[#01052a] text-white border-r border-white/10 flex flex-col transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-3 pt-4 pb-3 border-b border-white/10 shrink-0 flex items-center justify-between gap-1">
          <ModuleSwitcher
            current="salary"
            canSwitch={canSwitch}
            onNavigate={(path) => {
              setSidebarOpen(false);
              navigate(path);
            }}
          />
          <button
            type="button"
            className="lg:hidden text-white/60 hover:text-white shrink-0 p-1"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
          {NAV_SECTIONS.map((section) => {
            if (!section.label) {
              return section.items.map(({ path, label, icon: Icon, end }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                      isActive
                        ? "bg-white/10 border border-white/20 text-white shadow-inner"
                        : "border border-transparent text-white/70 hover:text-white hover:bg-white/10"
                    }`
                  }
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </NavLink>
              ));
            }

            const isOpen = openSections[section.id];
            return (
              <div key={section.id} className="space-y-1 pt-1">
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white/40 hover:text-white/70 cursor-pointer"
                >
                  <span>{section.label}</span>
                  <ChevronDown
                    size={11}
                    className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen &&
                  section.items.map(({ path, label, icon: Icon }) => (
                    <NavLink
                      key={path}
                      to={path}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                          isActive
                            ? "bg-white/10 border border-white/20 text-white shadow-inner"
                            : "border border-transparent text-white/70 hover:text-white hover:bg-white/10"
                        }`
                      }
                    >
                      <Icon size={13} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
              </div>
            );
          })}
        </nav>

        <div className="px-3 pb-4 pt-2 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <div className="w-9 h-9 rounded-full bg-white text-indigo-900 flex items-center justify-center text-[11px] font-bold shrink-0 shadow-md">
              {user.avatar || user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white font-semibold truncate leading-tight">{user.name}</p>
              <p className="text-[10px] text-white/60 font-medium mt-0.5 leading-none">
                {ROLE_LABELS[user.role] || user.role}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="text-white/60 hover:text-red-400 transition-colors ml-auto p-1 cursor-pointer"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-white shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden text-gray-500 hover:text-gray-800"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <h1 className="text-gray-900 text-sm font-semibold">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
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
          <Outlet context={{ store, setStore, updateStore, triggerToast }} />
        </main>
      </div>
    </div>
  );
}
