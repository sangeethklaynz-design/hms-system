export const DAILY_TASK_CAPACITY = 8;

export const HOUSEKEEPING_CLEANERS = [
  "Kumari Fernando",
  "Chamari Jayawardena",
  "Sanduni Peiris",
  "Nimali Perera",
  "Tharushi Wickramasinghe",
  "Dilani Gunasekara",
  "Ishara Mendis",
  "Ruwan Silva",
];

export const HOUSEKEEPING_STAFF_ROLES = {
  "Chamari Jayawardena": "Executive Housekeeper",
};

export function normalizeRoomNumber(room) {
  const raw = String(room || "").trim();
  if (!raw) return "";
  if (/^Room-/i.test(raw)) return raw.replace(/\s+/g, " ").trim();
  const parts = raw.split(/\s+/);
  const code = parts[parts.length - 1];
  return `Room- ${code}`;
}

export function normalizeRoomKey(room) {
  return normalizeRoomNumber(room).replace(/\s+/g, "").toLowerCase();
}

export function guessFloor(roomNumber) {
  const digits = String(roomNumber).replace(/\D/g, "");
  if (!digits) return "1st";
  const n = Number(digits);
  if (n >= 500) return "5th";
  if (n >= 400) return "4th";
  if (n >= 300) return "3rd";
  if (n >= 200) return "2nd";
  return "1st";
}

export function cleanerAt(index) {
  return HOUSEKEEPING_CLEANERS[Math.abs(index) % HOUSEKEEPING_CLEANERS.length];
}

export function dummyAssigneesForStatus(status, seed = 0) {
  if (status === "Ready") return undefined;
  if (status === "Cleaning in Progress") {
    return `${cleanerAt(seed)}, ${cleanerAt(seed + 1)}`;
  }
  return cleanerAt(seed + 2);
}

export function countDailyTasks(tasks, cleanerName, dueDate) {
  return (tasks || []).filter(
    (t) =>
      t.assignedTo === cleanerName &&
      t.dueDate === dueDate &&
      t.status !== "Completed"
  ).length;
}

export function canAssignTaskToCleaner(tasks, cleanerName, dueDate) {
  return countDailyTasks(tasks, cleanerName, dueDate) < DAILY_TASK_CAPACITY;
}

export function pickAvailableCleaner(tasks, dueDate, seed = 0) {
  const available = HOUSEKEEPING_CLEANERS.filter((name) =>
    canAssignTaskToCleaner(tasks, name, dueDate)
  );
  if (available.length === 0) return null;
  return available[Math.abs(seed) % available.length];
}

/** @deprecated Use pickAvailableCleaner — kept for simple fallbacks */
export function pickCleaner(seed = 0) {
  return cleanerAt(seed);
}

export function getRoomAssignees(roomNumber, tasks) {
  const key = normalizeRoomKey(roomNumber);
  const names = (tasks || [])
    .filter((t) => t.status !== "Completed" && normalizeRoomKey(t.roomNumber) === key)
    .map((t) => t.assignedTo);
  return [...new Set(names)].join(", ") || "—";
}

export function getStatusRoomAssignees(roomItem, tasks) {
  if (!roomItem || roomItem.status === "Ready") return "—";
  const fromTasks = getRoomAssignees(roomItem.roomNumber, tasks);
  if (fromTasks !== "—") return fromTasks;
  return roomItem.assignedCleaners || "—";
}

export function formatHkTimestamp(date = new Date()) {
  return (
    date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
    " · " +
    date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  );
}

/** On guest check-out: start cleaning immediately + auto-assign departure task. */
export function applyCheckoutCleaning({
  roomLabel,
  setHousekeepingList,
  setHousekeepingTasks,
  onCapacityFull,
}) {
  const roomNumber = normalizeRoomNumber(roomLabel);
  const now = new Date();
  const dueDate = now.toISOString().slice(0, 10);
  const dueTime = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  setHousekeepingList((prev) => {
    const key = normalizeRoomKey(roomNumber);
    const existing = prev.find((h) => normalizeRoomKey(h.roomNumber) === key);
    const assignees = dummyAssigneesForStatus("Cleaning in Progress", roomNumber.length);
    if (existing) {
      return prev.map((h) =>
        normalizeRoomKey(h.roomNumber) === key
          ? {
              ...h,
              status: "Cleaning in Progress",
              reservationStatus: "Checked-Out",
              priority: "No Priority",
              assignedCleaners: assignees,
            }
          : h
      );
    }
    return [
      {
        id: `hk-${Date.now()}`,
        roomType: "Standard",
        roomNumber,
        floor: guessFloor(roomNumber),
        status: "Cleaning in Progress",
        reservationStatus: "Checked-Out",
        priority: "No Priority",
        assignedCleaners: assignees,
        notes: "Cleaning started automatically after guest check-out.",
      },
      ...prev,
    ];
  });

  setHousekeepingTasks((prev) => {
    const cleaner = pickAvailableCleaner(prev, dueDate, roomNumber.length + Date.now());
    if (!cleaner) {
      onCapacityFull?.();
      return prev;
    }
    return [
      {
        id: `ht-${Date.now()}`,
        roomNumber,
        taskType: "Departure Clean",
        assignedTo: cleaner,
        dueDate,
        dueTime,
        priority: "Medium",
        status: "In Progress",
        notes: "Auto-assigned on guest check-out",
        source: "checkout",
      },
      ...prev,
    ];
  });
}

/** Guest add-on housekeeping request → task assignment. */
export function applyGuestHousekeepingRequest({
  roomNumber,
  priority,
  notes,
  setHousekeepingList,
  setHousekeepingTasks,
  onCapacityFull,
}) {
  const normalized = normalizeRoomNumber(roomNumber);
  const now = new Date();
  const dueDate = now.toISOString().slice(0, 10);
  const assignees = dummyAssigneesForStatus("Need Cleaning", normalized.length);

  setHousekeepingList((prev) => {
    const key = normalizeRoomKey(normalized);
    const existing = prev.find((h) => normalizeRoomKey(h.roomNumber) === key);
    if (existing) {
      return prev.map((h) =>
        normalizeRoomKey(h.roomNumber) === key
          ? {
              ...h,
              status: "Need Cleaning",
              priority,
              assignedCleaners: assignees,
              notes: notes || h.notes,
            }
          : h
      );
    }
    return [
      {
        id: `hk-${Date.now()}`,
        roomType: "Standard",
        roomNumber: normalized,
        floor: guessFloor(normalized),
        status: "Need Cleaning",
        reservationStatus: "Checked-In",
        priority,
        assignedCleaners: assignees,
        notes: notes || "Guest housekeeping request",
      },
      ...prev,
    ];
  });

  setHousekeepingTasks((prev) => {
    const cleaner = pickAvailableCleaner(prev, dueDate, normalized.length);
    if (!cleaner) {
      onCapacityFull?.();
      return prev;
    }
    return [
      {
        id: `ht-${Date.now()}`,
        roomNumber: normalized,
        taskType: "Stayover Service",
        assignedTo: cleaner,
        dueDate,
        dueTime: now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
        priority,
        status: "Pending",
        notes: notes || "Guest add-on housekeeping request",
        source: "guest-addon",
      },
      ...prev,
    ];
  });
}
