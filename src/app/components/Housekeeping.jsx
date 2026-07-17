import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { useAuth } from "../context/AuthContext";
import {
  Search,
  X,
  ChevronDown,
  Filter,
  Sparkles,
  AlertTriangle,
  Plus,
  Bed,
  CalendarDays,
  ClipboardList,
  Wrench,
  Users,
  Clock,
} from "lucide-react";
import {
  buildHousekeepingSchedules,
  maintenanceRequests,
} from "../data/mockData";
import { DateFilter } from "./DateFilter";
import { ActionMenu } from "./ActionMenu";
import {
  getStatusRoomAssignees,
  formatHkTimestamp,
  normalizeRoomKey,
  HOUSEKEEPING_CLEANERS,
  HOUSEKEEPING_STAFF_ROLES,
  DAILY_TASK_CAPACITY,
  canAssignTaskToCleaner,
  countDailyTasks,
  dummyAssigneesForStatus,
} from "../utils/housekeepingHelpers";

const STORAGE_KEYS = {
  schedules: "hms.hk.schedules.v3",
  maintenance: "hms.hk.maintenance.v1",
};

function normalizeSchedule(item) {
  if (item.assignedCleaner1 && item.assignedCleaner2) {
    const { assignedTo: _legacy, ...rest } = item;
    return rest;
  }
  if (item.assignedTo) {
    const parts = String(item.assignedTo)
      .split(",")
      .map((p) => p.trim());
    const { assignedTo: _legacy, ...rest } = item;
    return {
      ...rest,
      assignedCleaner1: parts[0] || HOUSEKEEPING_CLEANERS[0],
      assignedCleaner2: parts[1] || HOUSEKEEPING_CLEANERS[1],
    };
  }
  return {
    ...item,
    assignedCleaner1: HOUSEKEEPING_CLEANERS[0],
    assignedCleaner2: HOUSEKEEPING_CLEANERS[1],
  };
}

function scheduleHasCleaner(schedule, name) {
  return schedule.assignedCleaner1 === name || schedule.assignedCleaner2 === name;
}

const HK_TABS = [
  { id: "status", label: "Room Status", icon: Bed },
  { id: "schedules", label: "Schedules", icon: CalendarDays },
  { id: "tasks", label: "Task Assignments", icon: ClipboardList },
  { id: "maintenance", label: "Maintenance", icon: Wrench },
  { id: "workload", label: "Staff Workload", icon: Users },
];

const HOUSEKEEPING_STAFF = HOUSEKEEPING_CLEANERS;

const TASK_TYPES = [
  "Departure Clean",
  "Stayover Service",
  "Deep Clean",
  "Turndown",
  "Inspection",
];

const MAINTENANCE_CATEGORIES = ["Plumbing", "Electrical", "HVAC", "Furniture", "Other"];

function readHkState(key, fallback) {
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function formatDisplayDate(value) {
  if (!value) return "";
  const raw = String(value).includes("T") ? String(value) : `${value}T12:00:00`;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const priorityBadgeColors = {
  High: "bg-red-50 text-red-600 border-red-100",
  Medium: "bg-yellow-50 text-yellow-600 border-yellow-100",
  Low: "bg-blue-50 text-blue-600 border-blue-100",
  Urgent: "bg-rose-50 text-rose-700 border-rose-200",
};

const TAB_META = {
  status: {
    title: "Room Cleaning Status",
    subtitle: "Track and update cleanliness status for every room in real time",
  },
  schedules: {
    title: "Room Cleaning Schedules",
    subtitle: "Plan daily cleaning windows, shifts, and staff coverage by room",
  },
  tasks: {
    title: "Housekeeping Task Assignments",
    subtitle: "Assign, prioritize, and monitor individual cleaning tasks",
  },
  maintenance: {
    title: "Maintenance Requests",
    subtitle: "Log room issues, track repairs, and coordinate with maintenance staff",
  },
  workload: {
    title: "Staff Workload Management",
    subtitle: "Overview of task distribution and capacity across the housekeeping team",
  },
};

export function Housekeeping() {
  const { user } = useAuth();
  const isReception = user?.role === "Reception";
  const {
    housekeepingList,
    setHousekeepingList,
    housekeepingTasks: tasks,
    setHousekeepingTasks: setTasks,
    triggerToast,
  } = useOutletContext();

  const [activeTab, setActiveTab] = useState("status");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [roomTypeFilter, setRoomTypeFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));

  const [schedules, setSchedules] = useState(() => {
    const saved = readHkState(STORAGE_KEYS.schedules, null);
    if (Array.isArray(saved) && saved.length >= 20) {
      return saved.map(normalizeSchedule);
    }
    return buildHousekeepingSchedules().map(normalizeSchedule);
  });
  const [maintenance, setMaintenance] = useState(() =>
    readHkState(STORAGE_KEYS.maintenance, maintenanceRequests)
  );

  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  const [viewItem, setViewItem] = useState(null);
  const [viewType, setViewType] = useState(null);

  const [editMaintenance, setEditMaintenance] = useState(null);
  const [editSchedule, setEditSchedule] = useState(null);

  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    roomNumber: "",
    roomType: "Standard",
    floor: "1st",
    scheduledDate: new Date().toISOString().slice(0, 10),
    timeSlot: "08:00 AM – 10:00 AM",
    shift: "Morning",
    assignedCleaner1: HOUSEKEEPING_STAFF[0],
    assignedCleaner2: HOUSEKEEPING_STAFF[1],
    notes: "",
  });

  const [showAddTask, setShowAddTask] = useState(false);
  const [taskForm, setTaskForm] = useState({
    roomNumber: "",
    taskType: "Departure Clean",
    assignedTo: HOUSEKEEPING_STAFF[0],
    dueDate: new Date().toISOString().slice(0, 10),
    dueTime: "10:00 AM",
    priority: "Medium",
    notes: "",
  });

  const [showAddMaintenance, setShowAddMaintenance] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState({
    roomNumber: "",
    floor: "1st",
    issue: "",
    category: "Plumbing",
    priority: "Medium",
    reportedBy: user?.name || "Front Desk",
    notes: "",
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.schedules, JSON.stringify(schedules));
  }, [schedules]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.maintenance, JSON.stringify(maintenance));
  }, [maintenance]);

  const kpiStats = useMemo(
    () => ({
      ready: housekeepingList.filter((h) => h.status === "Ready").length,
      needCleaning: housekeepingList.filter((h) => h.status === "Need Cleaning").length,
      inProgress: housekeepingList.filter(
        (h) => h.status === "Cleaning in Progress" || h.status === "Needs Inspection"
      ).length,
      openMaintenance: maintenance.filter((m) => m.status === "Open" || m.status === "In Progress").length,
    }),
    [housekeepingList, maintenance]
  );

  const filteredRooms = useMemo(() => {
    return housekeepingList.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        item.roomNumber.toLowerCase().includes(q) ||
        item.roomType.toLowerCase().includes(q) ||
        (item.assignedCleaners || "").toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || item.status === statusFilter;
      const matchesRoomType =
        roomTypeFilter === "All" ||
        item.roomType.toLowerCase().includes(roomTypeFilter.toLowerCase());
      return matchesSearch && matchesStatus && matchesRoomType;
    });
  }, [housekeepingList, searchQuery, statusFilter, roomTypeFilter]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return schedules.filter((s) => {
      const matchesSearch =
        s.roomNumber.toLowerCase().includes(q) ||
        s.assignedCleaner1.toLowerCase().includes(q) ||
        s.assignedCleaner2.toLowerCase().includes(q) ||
        (s.notes || "").toLowerCase().includes(q);
      const matchesDate = !dateFilter || s.scheduledDate === dateFilter;
      const matchesStatus = statusFilter === "All" || s.status === statusFilter;
      return matchesSearch && matchesDate && matchesStatus;
    });
  }, [schedules, searchQuery, dateFilter, statusFilter]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return tasks.filter((t) => {
      const matchesSearch =
        t.roomNumber.toLowerCase().includes(q) ||
        t.assignedTo.toLowerCase().includes(q) ||
        t.taskType.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || t.status === statusFilter;
      const matchesPriority = priorityFilter === "All" || t.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const filteredMaintenance = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return maintenance.filter((m) => {
      const matchesSearch =
        m.roomNumber.toLowerCase().includes(q) ||
        m.issue.toLowerCase().includes(q) ||
        m.reportedBy.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || m.status === statusFilter;
      const matchesPriority = priorityFilter === "All" || m.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [maintenance, searchQuery, statusFilter, priorityFilter]);

  const staffWorkload = useMemo(() => {
    return HOUSEKEEPING_STAFF.map((name) => {
      const tasksForDay = tasks.filter(
        (t) => t.assignedTo === name && t.dueDate === dateFilter
      );
      const assignedSchedules = schedules.filter(
        (s) => scheduleHasCleaner(s, name) && s.scheduledDate === dateFilter
      );
      const roomsAssigned = tasks.filter(
        (t) =>
          t.assignedTo === name &&
          t.status !== "Completed" &&
          t.dueDate === dateFilter
      ).length;
      const pending = tasksForDay.filter((t) => t.status === "Pending").length;
      const inProgress = tasksForDay.filter((t) => t.status === "In Progress").length;
      const completed = tasksForDay.filter((t) => t.status === "Completed").length;
      const activeLoad = pending + inProgress;
      const capacity = DAILY_TASK_CAPACITY;
      const loadPercent = Math.min(100, Math.round((activeLoad / capacity) * 100));
      const atCapacity = activeLoad >= capacity;
      return {
        name,
        role: HOUSEKEEPING_STAFF_ROLES[name] || "Housekeeper",
        pending,
        inProgress,
        completed,
        schedulesToday: assignedSchedules.length,
        roomsAssigned,
        activeLoad,
        capacity,
        loadPercent,
        atCapacity,
      };
    });
  }, [tasks, schedules, dateFilter]);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setRoomTypeFilter("All");
    setDateFilter(new Date().toISOString().slice(0, 10));
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    resetFilters();
    setActiveMenuId(null);
  };

  const handleStatusChange = (id, newStatus) => {
    const item = housekeepingList.find((hk) => hk.id === id);
    const roomKey = item ? normalizeRoomKey(item.roomNumber) : "";

    setHousekeepingList((prev) =>
      prev.map((hk) => {
        if (hk.id !== id) return hk;
        if (newStatus === "Ready") {
          return {
            ...hk,
            status: newStatus,
            priority: "No Priority",
            lastCleaned: formatHkTimestamp(),
            assignedCleaners: undefined,
          };
        }
        return {
          ...hk,
          status: newStatus,
          priority: hk.priority === "No Priority" ? "Medium" : hk.priority,
          assignedCleaners:
            hk.assignedCleaners || dummyAssigneesForStatus(newStatus, hk.roomNumber.length),
        };
      })
    );

    if (newStatus === "Ready" && roomKey) {
      setTasks((prev) =>
        prev.map((t) =>
          normalizeRoomKey(t.roomNumber) === roomKey && t.status !== "Completed"
            ? { ...t, status: "Completed" }
            : t
        )
      );
    }

    triggerToast(
      "housekeeping",
      "Cleanliness Status Updated",
      `Room ${item?.roomNumber || ""} set to "${newStatus}"`
    );
  };

  const handleTaskPriorityChange = (id, newPriority) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, priority: newPriority } : t))
    );
    const item = tasks.find((t) => t.id === id);
    triggerToast(
      "housekeeping",
      "Task Priority Updated",
      `${item?.roomNumber || "Task"} priority set to "${newPriority}"`
    );
  };

  const handleOpenEditMaintenance = (item) => {
    setEditMaintenance({ ...item });
    setViewItem(null);
    setViewType(null);
  };

  const handleOpenEditSchedule = (item) => {
    setEditSchedule(normalizeSchedule({ ...item }));
    setViewItem(null);
    setViewType(null);
  };

  const handleSaveEditMaintenance = (e) => {
    e.preventDefault();
    if (!editMaintenance) return;
    setMaintenance((prev) =>
      prev.map((m) => (m.id === editMaintenance.id ? { ...editMaintenance } : m))
    );
    triggerToast("housekeeping", "Request Updated", `${editMaintenance.roomNumber} maintenance saved`);
    setEditMaintenance(null);
  };

  const handleSaveEditSchedule = (e) => {
    e.preventDefault();
    if (!editSchedule) return;
    setSchedules((prev) =>
      prev.map((s) => (s.id === editSchedule.id ? normalizeSchedule(editSchedule) : s))
    );
    triggerToast("housekeeping", "Schedule Updated", `${editSchedule.roomNumber} schedule saved`);
    setEditSchedule(null);
  };

  const handleAddSchedule = (e) => {
    e.preventDefault();
    if (!scheduleForm.roomNumber.trim()) return;
    const newItem = normalizeSchedule({
      id: `sch-${Date.now()}`,
      ...scheduleForm,
      roomNumber: scheduleForm.roomNumber.trim(),
      status: "Scheduled",
    });
    setSchedules((prev) => [newItem, ...prev]);
    setShowAddSchedule(false);
    setScheduleForm({
      roomNumber: "",
      roomType: "Standard",
      floor: "1st",
      scheduledDate: new Date().toISOString().slice(0, 10),
      timeSlot: "08:00 AM – 10:00 AM",
      shift: "Morning",
      assignedCleaner1: HOUSEKEEPING_STAFF[0],
      assignedCleaner2: HOUSEKEEPING_STAFF[1],
      notes: "",
    });
    triggerToast("housekeeping", "Schedule Added", `Cleaning scheduled for ${newItem.roomNumber}`);
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!taskForm.roomNumber.trim()) return;
    if (
      !canAssignTaskToCleaner(tasks, taskForm.assignedTo, taskForm.dueDate)
    ) {
      triggerToast(
        "housekeeping",
        "Daily Capacity Reached",
        `${taskForm.assignedTo} already has ${DAILY_TASK_CAPACITY} active tasks for this day`
      );
      return;
    }
    const newItem = {
      id: `ht-${Date.now()}`,
      ...taskForm,
      roomNumber: taskForm.roomNumber.trim(),
      status: "Pending",
      source: "manual",
    };
    setTasks((prev) => [newItem, ...prev]);
    setShowAddTask(false);
    setTaskForm({
      roomNumber: "",
      taskType: "Departure Clean",
      assignedTo: HOUSEKEEPING_STAFF[0],
      dueDate: new Date().toISOString().slice(0, 10),
      dueTime: "10:00 AM",
      priority: "Medium",
      notes: "",
    });
    triggerToast("housekeeping", "Task Assigned", `${newItem.taskType} assigned to ${newItem.assignedTo}`);
  };

  const handleAddMaintenance = (e) => {
    e.preventDefault();
    if (!maintenanceForm.roomNumber.trim() || !maintenanceForm.issue.trim()) return;
    const newItem = {
      id: `mr-${Date.now()}`,
      ...maintenanceForm,
      roomNumber: maintenanceForm.roomNumber.trim(),
      issue: maintenanceForm.issue.trim(),
      status: "Open",
      reportedAt: `Jul 17, 2026 · ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
    };
    setMaintenance((prev) => [newItem, ...prev]);
    setShowAddMaintenance(false);
    setMaintenanceForm({
      roomNumber: "",
      floor: "1st",
      issue: "",
      category: "Plumbing",
      priority: "Medium",
      reportedBy: user?.name || "Front Desk",
      notes: "",
    });
    triggerToast("housekeeping", "Maintenance Logged", `Request opened for ${newItem.roomNumber}`);
  };

  const openMenu = (e, id) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({ top: rect.top + rect.height / 2, left: rect.left });
    setActiveMenuId((prev) => (prev === id ? null : id));
  };

  const renderStatusSelect = (value, options, onChange, colorMap) => (
    <div className="inline-block relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`text-center pl-5 pr-7 py-0.5 rounded-lg text-[10px] font-bold border transition-all appearance-none cursor-pointer outline-none bg-white select-none ${
          colorMap[value] || "text-gray-600 border-gray-200"
        }`}
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-white text-gray-800 font-sans font-semibold text-[10px]">
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown size={8} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 text-gray-400" />
    </div>
  );

  const meta = TAB_META[activeTab];

  return (
    <div className="p-5 space-y-6 w-full bg-gray-50/50 h-full overflow-y-auto">
      {/* KPI overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Rooms Ready", value: kpiStats.ready, valColor: "text-emerald-600" },
          { label: "Need Cleaning", value: kpiStats.needCleaning, valColor: "text-red-600" },
          { label: "In Progress / Inspection", value: kpiStats.inProgress, valColor: "text-blue-600" },
          { label: "Open Maintenance", value: kpiStats.openMaintenance, valColor: "text-amber-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className={`text-base font-semibold ${s.valColor}`}>{s.value}</p>
            <p className="text-[10px] text-gray-400 font-medium mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Sub-tabs */}
      <div className="bg-white border border-gray-100 rounded-2xl p-1.5 flex gap-1 shadow-sm w-fit max-w-full overflow-x-auto">
        {HK_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-purple-50 border border-purple-100/50 text-purple-600 shadow-sm"
                  : "border border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Header card */}
      <div className={`bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4 w-full ${activeTab === "workload" ? "overflow-visible" : ""}`}>
        <div>
          <h2 className="text-gray-900 text-sm font-bold">{meta.title}</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder={
                activeTab === "status"
                  ? "Search room or staff..."
                  : activeTab === "schedules"
                    ? "Search schedule..."
                    : activeTab === "tasks"
                      ? "Search task..."
                      : activeTab === "maintenance"
                        ? "Search request..."
                        : "Search staff..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-44 shadow-sm transition-all placeholder-gray-400"
            />
          </div>

          {(activeTab === "schedules" || activeTab === "workload") && (
            <DateFilter
              variant="field"
              value={dateFilter}
              onChange={setDateFilter}
              popoverAlign="start"
              className="w-44"
            />
          )}

          {activeTab !== "workload" && (
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-7 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer shadow-sm transition-all"
              >
                <option value="All">All Statuses</option>
                {activeTab === "status" && (
                  <>
                    <option value="Ready">Ready</option>
                    <option value="Cleaning in Progress">Cleaning in Progress</option>
                    <option value="Need Cleaning">Need Cleaning</option>
                    <option value="Needs Inspection">Needs Inspection</option>
                  </>
                )}
                {activeTab === "schedules" && (
                  <>
                    <option value="Scheduled">Scheduled</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Skipped">Skipped</option>
                  </>
                )}
                {activeTab === "tasks" && (
                  <>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </>
                )}
                {activeTab === "maintenance" && (
                  <>
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="On Hold">On Hold</option>
                  </>
                )}
              </select>
              <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={10} />
              <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          )}

          {(activeTab === "tasks" || activeTab === "maintenance") && (
            <div className="relative">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer shadow-sm transition-all"
              >
                <option value="All">All Priorities</option>
                {activeTab === "maintenance" ? (
                  <>
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </>
                ) : (
                  <>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </>
                )}
              </select>
              <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          )}

          {activeTab === "status" && (
            <div className="relative">
              <select
                value={roomTypeFilter}
                onChange={(e) => setRoomTypeFilter(e.target.value)}
                className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer shadow-sm transition-all"
              >
                <option value="All">All Room Types</option>
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Suite">Suite</option>
              </select>
              <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          )}

          {activeTab === "schedules" && !isReception && (
            <button
              type="button"
              onClick={() => setShowAddSchedule(true)}
              className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4 py-2.5 rounded-full shadow-md shadow-purple-600/10 transition-all cursor-pointer"
            >
              <Plus size={12} /> Add Schedule
            </button>
          )}

          {activeTab === "tasks" && !isReception && (
            <button
              type="button"
              onClick={() => {
                const today = new Date().toISOString().slice(0, 10);
                const available = HOUSEKEEPING_STAFF.find((s) =>
                  canAssignTaskToCleaner(tasks, s, today)
                );
                setTaskForm((p) => ({
                  ...p,
                  dueDate: today,
                  assignedTo: available || HOUSEKEEPING_STAFF[0],
                }));
                setShowAddTask(true);
              }}
              className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4 py-2.5 rounded-full shadow-md shadow-purple-600/10 transition-all cursor-pointer"
            >
              <Plus size={12} /> Assign Task
            </button>
          )}

          {activeTab === "maintenance" && (
            <button
              type="button"
              onClick={() => setShowAddMaintenance(true)}
              className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4 py-2.5 rounded-full shadow-md shadow-purple-600/10 transition-all cursor-pointer"
            >
              <Plus size={12} /> New Request
            </button>
          )}
        </div>
      </div>

      {/* Room Status tab */}
      {activeTab === "status" && (
        <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden w-full">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Room</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Floor</th>
                  <th className="py-3.5 px-4">Cleaning Status</th>
                  <th className="py-3.5 px-4">Room Status</th>
                  <th className="py-3.5 px-4">Assigned Cleaners</th>
                  <th className="py-3.5 px-4">Last Cleaned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700">
                {filteredRooms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-gray-400">
                      No rooms match filter criteria
                    </td>
                  </tr>
                ) : (
                  filteredRooms.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-4 font-bold text-gray-900">{item.roomNumber}</td>
                      <td className="py-4 px-4 font-semibold text-gray-500">{item.roomType}</td>
                      <td className="py-4 px-4 text-gray-500">{item.floor}</td>
                      <td className="py-4 px-4">
                        {renderStatusSelect(
                          item.status,
                          ["Ready", "Cleaning in Progress", "Need Cleaning", "Needs Inspection"],
                          (v) => handleStatusChange(item.id, v),
                          {
                            Ready: "text-emerald-600 border-emerald-200",
                            "Cleaning in Progress": "text-blue-600 border-blue-200",
                            "Needs Inspection": "text-yellow-600 border-yellow-200",
                            "Need Cleaning": "text-red-600 border-red-200",
                          }
                        )}
                      </td>
                      <td className="py-4 px-4 font-semibold text-gray-500">{item.reservationStatus}</td>
                      <td className="py-4 px-4 text-gray-600 font-medium text-[10px]">
                        {getStatusRoomAssignees(item, tasks)}
                      </td>
                      <td className="py-4 px-4 text-[10px] text-gray-500 font-medium">
                        {item.lastCleaned || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Schedules tab */}
      {activeTab === "schedules" && (
        <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden w-full">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Time Slot</th>
                  <th className="py-3.5 px-4">Shift</th>
                  <th className="py-3.5 px-4">Room</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Assigned Cleaner</th>
                  <th className="py-3.5 px-4">Assigned Cleaner</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700">
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-gray-400">
                      No schedules for selected filters
                    </td>
                  </tr>
                ) : (
                  filteredSchedules.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-4 font-semibold text-gray-700">
                        {formatDisplayDate(item.scheduledDate)}
                      </td>
                      <td className="py-4 px-4 text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} className="text-gray-400" />
                          {item.timeSlot}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-gray-500">{item.shift}</td>
                      <td className="py-4 px-4 font-bold text-gray-900">{item.roomNumber}</td>
                      <td className="py-4 px-4 text-gray-500">{item.roomType}</td>
                      <td className="py-4 px-4 font-medium text-gray-600">{item.assignedCleaner1}</td>
                      <td className="py-4 px-4 font-medium text-gray-600">{item.assignedCleaner2}</td>
                      <td className="py-4 px-4">
                        {renderStatusSelect(
                          item.status,
                          ["Scheduled", "In Progress", "Completed", "Skipped"],
                          (v) => {
                            setSchedules((prev) =>
                              prev.map((s) => (s.id === item.id ? { ...s, status: v } : s))
                            );
                            triggerToast("housekeeping", "Schedule Updated", `${item.roomNumber} marked ${v}`);
                          },
                          {
                            Scheduled: "text-indigo-600 border-indigo-200",
                            "In Progress": "text-blue-600 border-blue-200",
                            Completed: "text-emerald-600 border-emerald-200",
                            Skipped: "text-slate-500 border-slate-200",
                          }
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <ActionMenu
                          open={activeMenuId === `sch-${item.id}`}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => openMenu(e, `sch-${item.id}`)}
                          onView={() => {
                            setViewType("schedule");
                            setViewItem(item);
                          }}
                          onEdit={
                            !isReception ? () => handleOpenEditSchedule(item) : undefined
                          }
                          onDelete={
                            !isReception
                              ? () => {
                                  setSchedules((prev) => prev.filter((s) => s.id !== item.id));
                                  triggerToast("housekeeping", "Schedule Removed", `${item.roomNumber} schedule deleted`);
                                }
                              : undefined
                          }
                          deleteLabel="Remove"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Task Assignments tab */}
      {activeTab === "tasks" && (
        <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden w-full">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Room</th>
                  <th className="py-3.5 px-4">Task Type</th>
                  <th className="py-3.5 px-4">Assigned To</th>
                  <th className="py-3.5 px-4">Due</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-gray-400">
                      No tasks match filter criteria
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-4 font-bold text-gray-900">{item.roomNumber}</td>
                      <td className="py-4 px-4 text-gray-600 font-medium">{item.taskType}</td>
                      <td className="py-4 px-4 text-gray-600">{item.assignedTo}</td>
                      <td className="py-4 px-4 text-gray-500">
                        {formatDisplayDate(item.dueDate)} · {item.dueTime}
                      </td>
                      <td className="py-4 px-4">
                        {renderStatusSelect(
                          item.priority,
                          ["Low", "Medium", "High"],
                          (v) => handleTaskPriorityChange(item.id, v),
                          {
                            High: "text-red-600 border-red-200",
                            Medium: "text-yellow-600 border-yellow-200",
                            Low: "text-blue-600 border-blue-200",
                          }
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {renderStatusSelect(
                          item.status,
                          ["Pending", "In Progress", "Completed"],
                          (v) => {
                            setTasks((prev) =>
                              prev.map((t) => (t.id === item.id ? { ...t, status: v } : t))
                            );
                            triggerToast("housekeeping", "Task Updated", `${item.taskType} — ${v}`);
                          },
                          {
                            Pending: "text-amber-600 border-amber-200",
                            "In Progress": "text-blue-600 border-blue-200",
                            Completed: "text-emerald-600 border-emerald-200",
                          }
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <ActionMenu
                          open={activeMenuId === `task-${item.id}`}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => openMenu(e, `task-${item.id}`)}
                          onView={() => {
                            setViewType("task");
                            setViewItem(item);
                          }}
                          onDelete={
                            !isReception
                              ? () => {
                                  setTasks((prev) => prev.filter((t) => t.id !== item.id));
                                  triggerToast("housekeeping", "Task Removed", `Task for ${item.roomNumber} deleted`);
                                }
                              : undefined
                          }
                          deleteLabel="Remove"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Maintenance tab */}
      {activeTab === "maintenance" && (
        <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden w-full">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Room / Area</th>
                  <th className="py-3.5 px-4">Issue</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Reported</th>
                  <th className="py-3.5 px-4">Assigned To</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700">
                {filteredMaintenance.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-gray-400">
                      No maintenance requests match filter criteria
                    </td>
                  </tr>
                ) : (
                  filteredMaintenance.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-4 font-bold text-gray-900">{item.roomNumber}</td>
                      <td className="py-4 px-4 text-left max-w-[200px] truncate text-gray-600" title={item.issue}>
                        {item.issue}
                      </td>
                      <td className="py-4 px-4 text-gray-500">{item.category}</td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider border ${
                            priorityBadgeColors[item.priority]
                          }`}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-[10px] text-gray-400">{item.reportedAt}</td>
                      <td className="py-4 px-4 text-gray-500">{item.assignedTo || "—"}</td>
                      <td className="py-4 px-4">
                        {renderStatusSelect(
                          item.status,
                          ["Open", "In Progress", "Resolved", "On Hold"],
                          (v) => {
                            setMaintenance((prev) =>
                              prev.map((m) => (m.id === item.id ? { ...m, status: v } : m))
                            );
                            triggerToast("housekeeping", "Request Updated", `${item.roomNumber} — ${v}`);
                          },
                          {
                            Open: "text-red-600 border-red-200",
                            "In Progress": "text-blue-600 border-blue-200",
                            Resolved: "text-emerald-600 border-emerald-200",
                            "On Hold": "text-amber-600 border-amber-200",
                          }
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <ActionMenu
                          open={activeMenuId === `mr-${item.id}`}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => openMenu(e, `mr-${item.id}`)}
                          onView={() => {
                            setViewType("maintenance");
                            setViewItem(item);
                          }}
                          onEdit={() => handleOpenEditMaintenance(item)}
                          onDelete={() => {
                            setMaintenance((prev) => prev.filter((m) => m.id !== item.id));
                            triggerToast("housekeeping", "Request Removed", `Maintenance request deleted`);
                          }}
                          deleteLabel="Remove"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Staff Workload tab */}
      {activeTab === "workload" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {staffWorkload
            .filter((s) => !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()))
            .map((staff) => (
              <div
                key={staff.name}
                className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{staff.name}</h3>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">{staff.role}</p>
                  </div>
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${
                      staff.atCapacity
                        ? "text-red-600 bg-red-50 border-red-100"
                        : staff.loadPercent >= 85
                          ? "text-red-600 bg-red-50 border-red-100"
                          : staff.loadPercent >= 60
                            ? "text-amber-600 bg-amber-50 border-amber-100"
                            : "text-emerald-600 bg-emerald-50 border-emerald-100"
                    }`}
                  >
                    {staff.atCapacity ? "At capacity" : `${staff.loadPercent}% load`}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-gray-400 font-semibold mb-1.5">
                    <span>Workload capacity</span>
                    <span>
                      {staff.activeLoad} / {staff.capacity} tasks
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        staff.loadPercent >= 85
                          ? "bg-red-500"
                          : staff.loadPercent >= 60
                            ? "bg-amber-400"
                            : "bg-emerald-500"
                      }`}
                      style={{ width: `${staff.loadPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { label: "Pending", value: staff.pending, color: "text-amber-600" },
                    { label: "In Progress", value: staff.inProgress, color: "text-blue-600" },
                    { label: "Completed", value: staff.completed, color: "text-emerald-600" },
                    { label: "Schedules Today", value: staff.schedulesToday, color: "text-indigo-600" },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-gray-50/80 border border-gray-100 rounded-xl px-3 py-2.5">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">{stat.label}</p>
                      <p className={`font-bold mt-1 ${stat.color}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-50 pt-3 flex items-center justify-between text-[10px] text-gray-400">
                  <span className="inline-flex items-center gap-1">
                    <Bed size={11} /> {staff.roomsAssigned} rooms assigned
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Sparkles size={11} /> {formatDisplayDate(dateFilter)}
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* View detail modal */}
      {viewItem && viewType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => { setViewItem(null); setViewType(null); }} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    {viewType === "status" && "Room Cleaning Details"}
                    {viewType === "schedule" && "Cleaning Schedule"}
                    {viewType === "task" && "Task Assignment"}
                    {viewType === "maintenance" && "Maintenance Request"}
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    {viewType === "status" && viewItem.roomNumber}
                    {viewType === "schedule" && viewItem.roomNumber}
                    {viewType === "task" && viewItem.taskType}
                    {viewType === "maintenance" && viewItem.roomNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setViewItem(null); setViewType(null); }}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-3 text-xs">
              {viewType === "status" && (
                <>
                  {[
                    ["Room Type", viewItem.roomType],
                    ["Floor", viewItem.floor],
                    ["Cleaning Status", viewItem.status],
                    ["Room Status", viewItem.reservationStatus],
                    ["Assigned Cleaners", getStatusRoomAssignees(viewItem, tasks)],
                    ["Last Cleaned", viewItem.lastCleaned || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 py-1.5 border-b border-gray-50">
                      <span className="text-gray-400 font-semibold">{label}</span>
                      <span className="text-gray-800 font-bold text-right">{value}</span>
                    </div>
                  ))}
                  {viewItem.notes && (
                    <div className="pt-2">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">Notes</p>
                      <p className="text-gray-600 leading-relaxed">{viewItem.notes}</p>
                    </div>
                  )}
                </>
              )}
              {viewType === "schedule" && (
                <>
                  {[
                    ["Date", formatDisplayDate(viewItem.scheduledDate)],
                    ["Time Slot", viewItem.timeSlot],
                    ["Shift", viewItem.shift],
                    ["Room", viewItem.roomNumber],
                    ["Type", viewItem.roomType],
                    ["Assigned Cleaner 1", viewItem.assignedCleaner1],
                    ["Assigned Cleaner 2", viewItem.assignedCleaner2],
                    ["Status", viewItem.status],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 py-1.5 border-b border-gray-50">
                      <span className="text-gray-400 font-semibold">{label}</span>
                      <span className="text-gray-800 font-bold text-right">{value}</span>
                    </div>
                  ))}
                  {viewItem.notes && (
                    <div className="pt-2">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">Notes</p>
                      <p className="text-gray-600 leading-relaxed">{viewItem.notes}</p>
                    </div>
                  )}
                </>
              )}
              {viewType === "task" && (
                <>
                  {[
                    ["Room", viewItem.roomNumber],
                    ["Task Type", viewItem.taskType],
                    ["Assigned To", viewItem.assignedTo],
                    ["Due", `${formatDisplayDate(viewItem.dueDate)} · ${viewItem.dueTime}`],
                    ["Priority", viewItem.priority],
                    ["Status", viewItem.status],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 py-1.5 border-b border-gray-50">
                      <span className="text-gray-400 font-semibold">{label}</span>
                      <span className="text-gray-800 font-bold text-right">{value}</span>
                    </div>
                  ))}
                  {viewItem.notes && (
                    <div className="pt-2">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">Notes</p>
                      <p className="text-gray-600 leading-relaxed">{viewItem.notes}</p>
                    </div>
                  )}
                </>
              )}
              {viewType === "maintenance" && (
                <>
                  {[
                    ["Room / Area", viewItem.roomNumber],
                    ["Floor", viewItem.floor],
                    ["Category", viewItem.category],
                    ["Priority", viewItem.priority],
                    ["Status", viewItem.status],
                    ["Reported By", viewItem.reportedBy],
                    ["Reported At", viewItem.reportedAt],
                    ["Assigned To", viewItem.assignedTo || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 py-1.5 border-b border-gray-50">
                      <span className="text-gray-400 font-semibold">{label}</span>
                      <span className="text-gray-800 font-bold text-right">{value}</span>
                    </div>
                  ))}
                  <div className="pt-2">
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">Issue</p>
                    <p className="text-gray-600 leading-relaxed">{viewItem.issue}</p>
                  </div>
                  {viewItem.notes && (
                    <div className="pt-2">
                      <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">Notes</p>
                      <p className="text-gray-600 leading-relaxed">{viewItem.notes}</p>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => { setViewItem(null); setViewType(null); }}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit maintenance modal */}
      {editMaintenance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setEditMaintenance(null)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 flex justify-between items-start">
              <div>
                <h3 className="text-gray-900 text-base font-bold">Edit Maintenance Request</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">{editMaintenance.roomNumber}</p>
              </div>
              <button type="button" onClick={() => setEditMaintenance(null)} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveEditMaintenance} className="px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room / Area</label>
                  <input value={editMaintenance.roomNumber} onChange={(e) => setEditMaintenance((p) => ({ ...p, roomNumber: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" required />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Floor</label>
                  <input value={editMaintenance.floor} onChange={(e) => setEditMaintenance((p) => ({ ...p, floor: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Issue Description</label>
                <textarea value={editMaintenance.issue} onChange={(e) => setEditMaintenance((p) => ({ ...p, issue: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Category</label>
                  <select value={editMaintenance.category} onChange={(e) => setEditMaintenance((p) => ({ ...p, category: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {MAINTENANCE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Priority</label>
                  <select value={editMaintenance.priority} onChange={(e) => setEditMaintenance((p) => ({ ...p, priority: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Urgent</option><option>High</option><option>Medium</option><option>Low</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Status</label>
                  <select value={editMaintenance.status} onChange={(e) => setEditMaintenance((p) => ({ ...p, status: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Open</option><option>In Progress</option><option>Resolved</option><option>On Hold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned To</label>
                  <input value={editMaintenance.assignedTo || ""} onChange={(e) => setEditMaintenance((p) => ({ ...p, assignedTo: e.target.value }))} placeholder="Tharaka Dias" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Notes</label>
                <textarea value={editMaintenance.notes || ""} onChange={(e) => setEditMaintenance((p) => ({ ...p, notes: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" />
              </div>
              <div className="border-t border-gray-50 pt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setEditMaintenance(null)} className="px-4 py-2 text-xs text-gray-500 rounded-full cursor-pointer">Cancel</button>
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit schedule modal */}
      {editSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setEditSchedule(null)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 flex justify-between items-start">
              <div>
                <h3 className="text-gray-900 text-base font-bold">Edit Cleaning Schedule</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">{editSchedule.roomNumber}</p>
              </div>
              <button type="button" onClick={() => setEditSchedule(null)} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveEditSchedule} className="px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Number</label>
                  <input value={editSchedule.roomNumber} onChange={(e) => setEditSchedule((p) => ({ ...p, roomNumber: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" required />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Type</label>
                  <select value={editSchedule.roomType} onChange={(e) => setEditSchedule((p) => ({ ...p, roomType: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Standard</option><option>Deluxe</option><option>Suite</option><option>Single</option><option>Family</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Date</label>
                  <DateFilter variant="field" value={editSchedule.scheduledDate} onChange={(d) => setEditSchedule((p) => ({ ...p, scheduledDate: d }))} />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Shift</label>
                  <select value={editSchedule.shift} onChange={(e) => setEditSchedule((p) => ({ ...p, shift: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Morning</option><option>Afternoon</option><option>Evening</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Time Slot</label>
                  <input value={editSchedule.timeSlot} onChange={(e) => setEditSchedule((p) => ({ ...p, timeSlot: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Status</label>
                  <select value={editSchedule.status} onChange={(e) => setEditSchedule((p) => ({ ...p, status: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Scheduled</option><option>In Progress</option><option>Completed</option><option>Skipped</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned Cleaner 1</label>
                  <select value={editSchedule.assignedCleaner1} onChange={(e) => setEditSchedule((p) => ({ ...p, assignedCleaner1: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {HOUSEKEEPING_STAFF.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned Cleaner 2</label>
                  <select value={editSchedule.assignedCleaner2} onChange={(e) => setEditSchedule((p) => ({ ...p, assignedCleaner2: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {HOUSEKEEPING_STAFF.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Notes</label>
                <textarea value={editSchedule.notes || ""} onChange={(e) => setEditSchedule((p) => ({ ...p, notes: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" />
              </div>
              <div className="border-t border-gray-50 pt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setEditSchedule(null)} className="px-4 py-2 text-xs text-gray-500 rounded-full cursor-pointer">Cancel</button>
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowAddSchedule(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 flex justify-between items-start">
              <div>
                <h3 className="text-gray-900 text-base font-bold">Add Cleaning Schedule</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Plan a room cleaning window and assign staff</p>
              </div>
              <button type="button" onClick={() => setShowAddSchedule(false)} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddSchedule} className="px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Number</label>
                  <input value={scheduleForm.roomNumber} onChange={(e) => setScheduleForm((p) => ({ ...p, roomNumber: e.target.value }))} placeholder="Room- 110" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" required />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Type</label>
                  <select value={scheduleForm.roomType} onChange={(e) => setScheduleForm((p) => ({ ...p, roomType: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Standard</option><option>Deluxe</option><option>Suite</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Date</label>
                  <DateFilter variant="field" value={scheduleForm.scheduledDate} onChange={(d) => setScheduleForm((p) => ({ ...p, scheduledDate: d }))} />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Shift</label>
                  <select value={scheduleForm.shift} onChange={(e) => setScheduleForm((p) => ({ ...p, shift: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Morning</option><option>Afternoon</option><option>Evening</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Time Slot</label>
                  <input value={scheduleForm.timeSlot} onChange={(e) => setScheduleForm((p) => ({ ...p, timeSlot: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned Cleaner 1</label>
                  <select value={scheduleForm.assignedCleaner1} onChange={(e) => setScheduleForm((p) => ({ ...p, assignedCleaner1: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {HOUSEKEEPING_STAFF.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned Cleaner 2</label>
                  <select value={scheduleForm.assignedCleaner2} onChange={(e) => setScheduleForm((p) => ({ ...p, assignedCleaner2: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {HOUSEKEEPING_STAFF.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Notes</label>
                <textarea value={scheduleForm.notes} onChange={(e) => setScheduleForm((p) => ({ ...p, notes: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" />
              </div>
              <div className="border-t border-gray-50 pt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddSchedule(false)} className="px-4 py-2 text-xs text-gray-500 rounded-full cursor-pointer">Cancel</button>
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer">Save Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add task modal */}
      {showAddTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowAddTask(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 flex justify-between items-start">
              <div>
                <h3 className="text-gray-900 text-base font-bold">Assign Housekeeping Task</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Create a task and assign it to a team member</p>
              </div>
              <button type="button" onClick={() => setShowAddTask(false)} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddTask} className="px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Number</label>
                  <input value={taskForm.roomNumber} onChange={(e) => setTaskForm((p) => ({ ...p, roomNumber: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" required />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Task Type</label>
                  <select value={taskForm.taskType} onChange={(e) => setTaskForm((p) => ({ ...p, taskType: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {TASK_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Due Date</label>
                  <DateFilter variant="field" value={taskForm.dueDate} onChange={(d) => setTaskForm((p) => ({ ...p, dueDate: d }))} />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Due Time</label>
                  <input value={taskForm.dueTime} onChange={(e) => setTaskForm((p) => ({ ...p, dueTime: e.target.value }))} placeholder="10:00 AM" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned To</label>
                  <select
                    value={taskForm.assignedTo}
                    onChange={(e) => setTaskForm((p) => ({ ...p, assignedTo: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {HOUSEKEEPING_STAFF.map((s) => {
                      const load = countDailyTasks(tasks, s, taskForm.dueDate);
                      const full = load >= DAILY_TASK_CAPACITY;
                      return (
                        <option key={s} value={s} disabled={full}>
                          {s} ({load}/{DAILY_TASK_CAPACITY}){full ? " — Full" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Priority</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Low</option><option>Medium</option><option>High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Notes</label>
                <textarea value={taskForm.notes} onChange={(e) => setTaskForm((p) => ({ ...p, notes: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" />
              </div>
              <div className="border-t border-gray-50 pt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddTask(false)} className="px-4 py-2 text-xs text-gray-500 rounded-full cursor-pointer">Cancel</button>
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer">Assign Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add maintenance modal */}
      {showAddMaintenance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowAddMaintenance(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 flex justify-between items-start">
              <div>
                <h3 className="text-gray-900 text-base font-bold">Log Maintenance Request</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Report a room or facility issue for repair</p>
              </div>
              <button type="button" onClick={() => setShowAddMaintenance(false)} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddMaintenance} className="px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room / Area</label>
                  <input value={maintenanceForm.roomNumber} onChange={(e) => setMaintenanceForm((p) => ({ ...p, roomNumber: e.target.value }))} placeholder="Room- 209" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" required />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Floor</label>
                  <input value={maintenanceForm.floor} onChange={(e) => setMaintenanceForm((p) => ({ ...p, floor: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Issue Description</label>
                <textarea value={maintenanceForm.issue} onChange={(e) => setMaintenanceForm((p) => ({ ...p, issue: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Category</label>
                  <select value={maintenanceForm.category} onChange={(e) => setMaintenanceForm((p) => ({ ...p, category: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    {MAINTENANCE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Priority</label>
                  <select value={maintenanceForm.priority} onChange={(e) => setMaintenanceForm((p) => ({ ...p, priority: e.target.value }))} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-amber-400 cursor-pointer">
                    <option>Urgent</option><option>High</option><option>Medium</option><option>Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Notes</label>
                <textarea value={maintenanceForm.notes} onChange={(e) => setMaintenanceForm((p) => ({ ...p, notes: e.target.value }))} rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 resize-none" />
              </div>
              <div className="border-t border-gray-50 pt-4 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddMaintenance(false)} className="px-4 py-2 text-xs text-gray-500 rounded-full cursor-pointer">Cancel</button>
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
