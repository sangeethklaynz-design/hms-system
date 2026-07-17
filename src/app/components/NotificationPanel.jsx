import { useMemo, useState, useEffect } from "react";
import {
  Bell,
  Check,
  CheckCircle2,
  AlertTriangle,
  Info,
  History,
  ArrowLeft,
  Clock,
  CalendarDays,
} from "lucide-react";
import { ROLE_LABELS } from "../context/AuthContext";
import { DateFilter } from "./DateFilter";
import {
  countUnreadToday,
  filterNotificationHistory,
  formatNotificationWhen,
  getTodayNotifications,
  markAllReadToday,
  NOTIFICATION_ROLES,
} from "../utils/notificationStore";

function CategoryIcon({ category }) {
  if (category === "warning") {
    return (
      <span className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
        <AlertTriangle size={16} />
      </span>
    );
  }
  if (category === "success") {
    return (
      <span className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
        <CheckCircle2 size={16} />
      </span>
    );
  }
  return (
    <span className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
      <Info size={16} />
    </span>
  );
}

function NotificationRow({ item, dense = false }) {
  return (
    <div
      className={`flex items-start gap-3 px-4 ${dense ? "py-3" : "py-3.5"} border-b border-gray-50 last:border-0 ${
        !item.read ? "bg-purple-50/20" : ""
      }`}
    >
      <CategoryIcon category={item.category} />
      <div className="flex-1 min-w-0 text-left">
        <p className="text-xs font-bold text-gray-900 leading-snug">{item.title}</p>
        <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{item.description}</p>
        <p className="text-[9px] text-gray-400 mt-1.5 font-medium">
          {formatNotificationWhen(item.createdAt)}
          <span className="mx-1">·</span>
          {item.userName}
          {item.userRole ? ` (${ROLE_LABELS[item.userRole] || item.userRole})` : ""}
        </p>
      </div>
    </div>
  );
}

export function NotificationPanel({
  open,
  onClose,
  notifications,
  setNotifications,
  user,
  onMarkAllRead,
  anchor = "right",
}) {
  const [view, setView] = useState("feed");
  const [historyDateFrom, setHistoryDateFrom] = useState("");
  const [historyDateTo, setHistoryDateTo] = useState("");
  const [historyTimeFrom, setHistoryTimeFrom] = useState("");
  const [historyTimeTo, setHistoryTimeTo] = useState("");
  const [historyRole, setHistoryRole] = useState("All");

  const isAdmin = user?.role === "Admin";
  const todayFeed = useMemo(() => getTodayNotifications(notifications), [notifications]);
  const unreadToday = useMemo(() => countUnreadToday(notifications), [notifications]);

  useEffect(() => {
    if (!open) setView("feed");
  }, [open]);

  const historyItems = useMemo(
    () =>
      filterNotificationHistory(notifications, {
        dateFrom: historyDateFrom,
        dateTo: historyDateTo,
        timeFrom: historyTimeFrom,
        timeTo: historyTimeTo,
        role: isAdmin ? historyRole : "All",
      }),
    [
      notifications,
      historyDateFrom,
      historyDateTo,
      historyTimeFrom,
      historyTimeTo,
      historyRole,
      isAdmin,
    ]
  );

  if (!open) return null;

  const handleMarkAllRead = () => {
    if (onMarkAllRead) {
      onMarkAllRead();
      return;
    }
    setNotifications((prev) => markAllReadToday(prev));
  };

  const panelPosition =
    anchor === "right" ? "right-0 top-10" : "left-0 top-10";

  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div
        className={`absolute ${panelPosition} w-[min(24rem,calc(100vw-1.5rem))] bg-white border border-gray-200 rounded-2xl shadow-2xl z-40 overflow-hidden flex flex-col max-h-[min(32rem,calc(100vh-6rem))]`}
      >
        {view === "feed" ? (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Bell size={15} className="text-gray-400 shrink-0" />
                <p className="text-xs font-bold text-gray-900">Activity Feed</p>
                {unreadToday > 0 && (
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">
                    {unreadToday} new
                  </span>
                )}
              </div>
              {unreadToday > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500 hover:text-gray-800 cursor-pointer shrink-0"
                >
                  <Check size={12} />
                  Mark all read
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1 min-h-0">
              {todayFeed.length === 0 ? (
                <p className="text-center py-10 text-gray-400 text-xs px-4">
                  No activity recorded for today yet.
                </p>
              ) : (
                todayFeed.map((n) => <NotificationRow key={n.id} item={n} />)
              )}
            </div>

            <button
              type="button"
              onClick={() => setView("history")}
              className="flex items-center justify-center gap-2 px-4 py-3 border-t border-gray-100 text-[11px] font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer shrink-0"
            >
              <History size={13} className="text-gray-400" />
              Notification History
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                {notifications.length}
              </span>
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0">
              <button
                type="button"
                onClick={() => setView("feed")}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800 hover:text-gray-600 cursor-pointer"
              >
                <ArrowLeft size={14} />
                Notification History
              </button>
              <span className="text-[10px] text-gray-400 font-semibold">
                {historyItems.length} items
              </span>
            </div>

            <div className="px-4 py-3 border-b border-gray-100 space-y-2 shrink-0 bg-gray-50/40">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">
                    From Date
                  </label>
                  <DateFilter
                    variant="field"
                    value={historyDateFrom}
                    onChange={setHistoryDateFrom}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">
                    To Date
                  </label>
                  <DateFilter
                    variant="field"
                    value={historyDateTo}
                    onChange={setHistoryDateTo}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={10} /> From Time
                    </span>
                  </label>
                  <input
                    type="time"
                    value={historyTimeFrom}
                    onChange={(e) => setHistoryTimeFrom(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-[10px] outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={10} /> To Time
                    </span>
                  </label>
                  <input
                    type="time"
                    value={historyTimeTo}
                    onChange={(e) => setHistoryTimeTo(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-[10px] outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={10} /> Role
                    </span>
                  </label>
                  <select
                    value={historyRole}
                    onChange={(e) => setHistoryRole(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-[10px] outline-none focus:border-amber-400 cursor-pointer font-semibold text-gray-600"
                  >
                    <option value="All">All Roles</option>
                    {NOTIFICATION_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role] || role}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="overflow-y-auto flex-1 min-h-0">
              {historyItems.length === 0 ? (
                <p className="text-center py-10 text-gray-400 text-xs px-4">
                  No notifications match your filters.
                </p>
              ) : (
                historyItems.map((n) => <NotificationRow key={n.id} item={n} dense />)
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
