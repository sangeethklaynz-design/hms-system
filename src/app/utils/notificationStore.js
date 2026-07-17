import { ROLE_LABELS } from "../context/AuthContext";

export const NOTIFICATION_STORAGE_KEY = "billfy.activity.v2";
export const NOTIFICATION_SEED_VERSION = "activity-v2-scoped-2026-07-17";
export const NOTIFICATION_SEED_FLAG = "billfy.activity.seed.v2";

export const NOTIFICATION_SCOPES = {
  HMS: "hms",
  RMS: "rms",
  SALARY: "salary",
};

const MAX_STORED = 500;

export const NOTIFICATION_ROLES = [
  "Admin",
  "Reception",
  "HMSAccountant",
  "Housekeeping",
  "Accountant",
  "Cashier",
  "Waiter",
  "Chef",
];

function parseDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isSameCalendarDay(iso, ref = new Date()) {
  const d = parseDate(iso);
  if (!d) return false;
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export function formatNotificationWhen(iso) {
  const d = parseDate(iso);
  if (!d) return "";
  return d.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function displayActorName(user) {
  if (!user) return "System";
  return user.name || ROLE_LABELS[user.role] || user.role || "Staff";
}

export function mapTypeToCategory(type) {
  if (type === "stock" || type === "maintenance") return "warning";
  if (type === "booking" || type === "order" || type === "kot") return "success";
  return "info";
}

export function createNotificationEntry({ type, title, description, user, category, scope }) {
  const now = new Date();
  return {
    id: `n-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    type: type || "default",
    title: title || "Activity",
    description: description || "",
    createdAt: now.toISOString(),
    userName: displayActorName(user),
    userRole: user?.role || "System",
    read: false,
    category: category || mapTypeToCategory(type),
    scope: scope || NOTIFICATION_SCOPES.HMS,
  };
}

function storageKey(scope) {
  return `${NOTIFICATION_STORAGE_KEY}.${scope || NOTIFICATION_SCOPES.HMS}`;
}

function seedFlagKey(scope) {
  return `${NOTIFICATION_SEED_FLAG}.${scope || NOTIFICATION_SCOPES.HMS}`;
}

export function loadNotifications(scope = NOTIFICATION_SCOPES.HMS) {
  try {
    const seedOk = window.localStorage.getItem(seedFlagKey(scope)) === NOTIFICATION_SEED_VERSION;
    const raw = window.localStorage.getItem(storageKey(scope));
    const saved = raw ? JSON.parse(raw) : [];
    if (Array.isArray(saved) && saved.length > 0) {
      if (!seedOk) {
        const seeded = buildSeedNotifications(scope);
        const merged = [...saved];
        seeded.forEach((item) => {
          if (!merged.some((m) => m.id === item.id)) merged.push(item);
        });
        merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        saveNotifications(merged, scope);
        window.localStorage.setItem(seedFlagKey(scope), NOTIFICATION_SEED_VERSION);
        return merged;
      }
      return saved;
    }
  } catch (error) {
    console.warn("[notifications] Failed to load:", error);
  }
  const seed = buildSeedNotifications(scope);
  saveNotifications(seed, scope);
  try {
    window.localStorage.setItem(seedFlagKey(scope), NOTIFICATION_SEED_VERSION);
  } catch (_) { /* ignore */ }
  return seed;
}

export function saveNotifications(list, scope = NOTIFICATION_SCOPES.HMS) {
  try {
    window.localStorage.setItem(
      storageKey(scope),
      JSON.stringify((list || []).slice(0, MAX_STORED))
    );
  } catch (error) {
    console.warn("[notifications] Failed to save:", error);
  }
}

export function getTodayNotifications(list, ref = new Date()) {
  return (list || []).filter((n) => isSameCalendarDay(n.createdAt, ref));
}

export function countUnreadToday(list, ref = new Date()) {
  return getTodayNotifications(list, ref).filter((n) => !n.read).length;
}

export function markAllReadToday(list, ref = new Date()) {
  return (list || []).map((n) =>
    isSameCalendarDay(n.createdAt, ref) ? { ...n, read: true } : n
  );
}

export function appendNotification(list, entry, scope = entry?.scope || NOTIFICATION_SCOPES.HMS) {
  const next = [entry, ...(list || [])].slice(0, MAX_STORED);
  saveNotifications(next, scope);
  return next;
}

function atDayOffset(daysAgo, hour, minute) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function buildSeedNotifications(scope = NOTIFICATION_SCOPES.HMS) {
  if (scope !== NOTIFICATION_SCOPES.HMS) return [];
  return [
    {
      id: "seed-n-1",
      type: "booking",
      title: "New Sale: INV-2026-004",
      description:
        "Reception Staff completed a sale for LKR 141,740. Items: Deluxe Room Stay (5 nights), Extra Pillow, Mini-bar Soft Drink.",
      createdAt: atDayOffset(0, 15, 2),
      userName: "Reception Staff",
      userRole: "Reception",
      read: false,
      category: "success",
    },
    {
      id: "seed-n-2",
      type: "stock",
      title: "New Product Created",
      description:
        'Product "Premium Linen Set" (SKU: LN-2026-0142) has been added to the inventory.',
      createdAt: atDayOffset(0, 14, 30),
      userName: "Admin User",
      userRole: "Admin",
      read: false,
      category: "success",
    },
    {
      id: "seed-n-3",
      type: "booking",
      title: "Room Booking: LG-B00340",
      description:
        "Reception Staff booked Family 401 for Amaya Silva · 3 nights · Pending.",
      createdAt: atDayOffset(0, 11, 15),
      userName: "Reception Staff",
      userRole: "Reception",
      read: true,
      category: "success",
    },
    {
      id: "seed-n-4",
      type: "housekeeping",
      title: "Housekeeping Task Assigned",
      description: "Departure Clean assigned to Kumari Fernando for Room- DX02 · Medium priority.",
      createdAt: atDayOffset(0, 9, 45),
      userName: "Reception Staff",
      userRole: "Reception",
      read: true,
      category: "info",
    },
    {
      id: "seed-n-5",
      type: "booking",
      title: "Guest Checked Out",
      description: "James Chen · Deluxe 303 finalized. Invoice INV-2026-004 marked paid.",
      createdAt: atDayOffset(0, 8, 10),
      userName: "Reception Staff",
      userRole: "Reception",
      read: true,
      category: "success",
    },
    {
      id: "seed-n-6",
      type: "stock",
      title: "Expense Recorded",
      description: "Laundry supplies restock · LKR 12,400 recorded by Admin User.",
      createdAt: atDayOffset(1, 16, 20),
      userName: "Admin User",
      userRole: "Admin",
      read: true,
      category: "info",
    },
    {
      id: "seed-n-7",
      type: "booking",
      title: "New Sale: INV-2026-002",
      description:
        "Admin User completed a sale for LKR 110,745. Items: Suite Room (2 nights), Room Service Breakfast, Airport Transfer.",
      createdAt: atDayOffset(2, 20, 2),
      userName: "Admin User",
      userRole: "Admin",
      read: true,
      category: "success",
    },
    {
      id: "seed-n-8",
      type: "maintenance",
      title: "Exchange Processed",
      description: "Exchange recorded against bill INV-2026-042. New bill: EXC-000004.",
      createdAt: atDayOffset(16, 20, 33),
      userName: "Admin User",
      userRole: "Admin",
      read: true,
      category: "warning",
    },
    {
      id: "seed-n-9",
      type: "booking",
      title: "Service Booking: PO01",
      description: "Reception Staff booked Pool PO01 for 4 guests · 2 hours.",
      createdAt: atDayOffset(3, 13, 5),
      userName: "Reception Staff",
      userRole: "Reception",
      read: true,
      category: "success",
    },
    {
      id: "seed-n-10",
      type: "housekeeping",
      title: "Room Status Updated",
      description: "Room- ST04 set to Cleaning in Progress after guest check-out.",
      createdAt: atDayOffset(4, 10, 0),
      userName: "Housekeeping Staff",
      userRole: "Housekeeping",
      read: true,
      category: "info",
    },
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function filterNotificationHistory(
  list,
  { dateFrom = "", dateTo = "", timeFrom = "", timeTo = "", role = "All" } = {}
) {
  return (list || []).filter((n) => {
    const d = parseDate(n.createdAt);
    if (!d) return false;

    if (role && role !== "All" && n.userRole !== role) return false;

    if (dateFrom) {
      const from = new Date(`${dateFrom}T00:00:00`);
      if (d < from) return false;
    }
    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59`);
      if (d > to) return false;
    }

    if (timeFrom) {
      const [fh, fm] = timeFrom.split(":").map(Number);
      if (d.getHours() < fh || (d.getHours() === fh && d.getMinutes() < (fm || 0))) return false;
    }
    if (timeTo) {
      const [th, tm] = timeTo.split(":").map(Number);
      if (d.getHours() > th || (d.getHours() === th && d.getMinutes() > (tm || 0))) return false;
    }

    return true;
  });
}
