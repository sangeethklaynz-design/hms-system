import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, Search, X, AlertCircle, Pencil, Save, ChevronDown, AlertTriangle } from "lucide-react";
import { createEmployeeSchema } from "../../../validations/employeesSchema";
import { employeesAPI } from "../../../services/api";
import { useAuth } from "../../context/AuthContext";
import { ActionMenu } from "../ActionMenu";

const departments = ["All", "kitchen", "service", "management", "admin"];
const roles = ["Head Waiter", "Waiter", "Head Chef", "Sous Chef", "Bartender", "Cashier", "Accountant", "Delivery Driver", "Kitchen Helper", "Manager"];

// ─── Demo fallback data (used when backend is unavailable) ───────────────────
const DEMO_EMPLOYEES = [
  { id: "re1",  name: "Ashan Perera",      role: "Head Chef",      department: "kitchen",    salary: 95000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2022-03-10", status: "active",   attendancePercent: 97, daysWorked: 26, totalDays: 27, leaveDaysPerMonth: 2, hasLogin: true },
  { id: "re2",  name: "Kumari Silva",      role: "Sous Chef",      department: "kitchen",    salary: 72000,  salaryType: "monthly", salaryAdvance: 5000,  hireDate: "2023-01-15", status: "active",   attendancePercent: 93, daysWorked: 25, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "re3",  name: "Nuwan Fernando",    role: "Head Waiter",    department: "service",    salary: 55000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2023-06-01", status: "active",   attendancePercent: 100,daysWorked: 27, totalDays: 27, leaveDaysPerMonth: 2, hasLogin: true },
  { id: "re4",  name: "Dilani Rajapaksa",  role: "Waiter",         department: "service",    salary: 42000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2024-02-20", status: "active",   attendancePercent: 89, daysWorked: 24, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "re5",  name: "Roshan Bandara",    role: "Bartender",      department: "service",    salary: 48000,  salaryType: "monthly", salaryAdvance: 3000,  hireDate: "2023-09-05", status: "active",   attendancePercent: 85, daysWorked: 23, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "re6",  name: "Tharushi Wickrama", role: "Cashier",        department: "admin",      salary: 45000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2024-01-10", status: "active",   attendancePercent: 96, daysWorked: 26, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "re7",  name: "Malith Gunaratne",  role: "Accountant",     department: "admin",      salary: 80000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2022-11-01", status: "active",   attendancePercent: 100,daysWorked: 27, totalDays: 27, leaveDaysPerMonth: 3, hasLogin: true },
  { id: "re8",  name: "Chamara Dissanayake",role: "Kitchen Helper",department: "kitchen",    salary: 35000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2025-01-20", status: "inactive", attendancePercent: 70, daysWorked: 19, totalDays: 27, leaveDaysPerMonth: 2 },
];

const applyKpis = (mapped, setKpis) => {
  const active = mapped.filter(e => e.status === "active").length;
  const payroll = mapped.filter(e => e.status === "active").reduce((s, e) => s + e.salary, 0);
  const avgAtt = Math.round(mapped.reduce((s, e) => s + e.attendancePercent, 0) / (mapped.length || 1));
  setKpis({ total: mapped.length, active, payroll, avgAttendance: avgAtt });
};
const salaryTypes = [
  { value: "monthly", label: "Monthly", suffix: "mo" },
  { value: "daily", label: "Daily", suffix: "day" },
  { value: "hourly", label: "Hourly", suffix: "hr" },
];

const getSalarySuffix = (salaryType = "monthly") => salaryTypes.find((type) => type.value === salaryType)?.suffix || "mo";
const getSalaryLabel = (salaryType = "monthly") => salaryTypes.find((type) => type.value === salaryType)?.label || "Monthly";
const statusOptions = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "on-leave", label: "On Leave" },
];

const statusFromApi = (status = "Active") => status.toLowerCase().replace(/\s+/g, "-");

const mapEmployee = (emp, fallback = {}) => ({
  id: emp.id || fallback.id || `e${Date.now()}`,
  name: emp.name || "",
  email: emp.email || "",
  phone: emp.phone || "",
  salary: Number(emp.salary || 0),
  salaryType: emp.salary_type || emp.salaryType || fallback.salaryType || "monthly",
  salaryAdvance: Number(emp.salary_advance || emp.salaryAdvance || 0),
  department: emp.department || "",
  role: emp.role || "",
  hireDate: emp.hire_date || emp.hireDate || "",
  status: statusFromApi(emp.status || fallback.status),
  attendancePercent: parseFloat(emp.attendance_percentage || emp.attendancePercent || fallback.attendancePercent || 0) || 0,
  leaveDaysPerMonth: emp.leave_days_per_month ?? emp.leaveDaysPerMonth ?? fallback.leaveDaysPerMonth ?? 2,
  hasLogin: emp.has_login ?? emp.hasLogin ?? fallback.hasLogin ?? false,
});

const toEmployeePayload = (data) => ({
  name: data.name,
  email: data.email,
  phone: data.phone,
  salary: Number(data.salary || 0),
  salary_type: data.salaryType,
  salary_advance: Number(data.salaryAdvance || 0),
  department: data.department,
  role: data.role,
  hire_date: data.hireDate,
  status: data.status,
});

const statusFilterOptions = [
  { value: "All", label: "All Statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const attendanceMarkOptions = [
  { value: "", label: "Not Marked" },
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "on-leave", label: "On Leave" },
];

function attendanceMarkClass(mark) {
  if (mark === "present") return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (mark === "absent") return "text-red-700 bg-red-50 border-red-200";
  if (mark === "on-leave") return "text-blue-700 bg-blue-50 border-blue-200";
  return "text-gray-600 bg-gray-100 border-gray-200";
}

function attendancePercentClass(pct) {
  if (pct >= 95) return "text-emerald-700";
  if (pct >= 80) return "text-amber-600";
  return "text-red-600";
}

const getLeaveDays = (emp) => emp.leaveDaysPerMonth ?? 2;

function getDirectoryStatus(emp, markedToday) {
  return markedToday[emp.id] === "present" ? "active" : "inactive";
}

export function Employees() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const [empList, setEmpList] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, active: 0, payroll: 0, avgAttendance: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [markedToday, setMarkedToday] = useState({});
  const [createLogin, setCreateLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Fetch employees on mount
  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await employeesAPI.getAll();
      if (response.success || (response.data && Array.isArray(response.data))) {
        const empData = Array.isArray(response.data) ? response.data : response.data || [];
        if (empData.length > 0) {
          const mapped = empData.map(mapEmployee);
          setEmpList(mapped);
          applyKpis(mapped, setKpis);
          return;
        }
      }
      // API returned empty — use demo data
      setEmpList(DEMO_EMPLOYEES);
      applyKpis(DEMO_EMPLOYEES, setKpis);
    } catch (err) {
      console.warn('API unavailable, using demo employee data:', err.message);
      // Fallback to demo data on error
      setEmpList(DEMO_EMPLOYEES);
      applyKpis(DEMO_EMPLOYEES, setKpis);
      setError(null); // clear error — demo data loaded
    } finally {
      setLoading(false);
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      salary: 0,
      salaryType: "monthly",
      salaryAdvance: 0,
      department: "kitchen",
      role: "",
      hireDate: new Date().toISOString().slice(0, 10),
      status: "active",
    },
  });

  const filtered = empList.filter((e) => {
    const directoryStatus = getDirectoryStatus(e, markedToday);
    const matchDept = deptFilter === "All" || e.department === deptFilter;
    const matchStatus =
      statusFilter === "All" ||
      (statusFilter === "active" ? directoryStatus === "active" : directoryStatus !== "active");
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.role.toLowerCase().includes(search.toLowerCase());
    return matchDept && matchStatus && matchSearch;
  });

  const directoryActiveCount = empList.filter((e) => getDirectoryStatus(e, markedToday) === "active").length;

  const onSubmit = async (data) => {
    if (createLogin) {
      if (!data.email?.trim()) {
        setLoginError("Email is required to create a login account.");
        return;
      }
      if (!password || password.length < 6) {
        setLoginError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setLoginError("Passwords do not match.");
        return;
      }
    }
    setLoginError("");

    try {
      const empData = {
        ...toEmployeePayload(data),
        has_login: createLogin,
        leave_days_per_month: 2,
      };
      const response = await employeesAPI.create(empData);
      const created = response.data || empData;
      setEmpList((prev) => [...prev, mapEmployee(created, { attendancePercent: 100, status: data.status, leaveDaysPerMonth: 2, hasLogin: createLogin })]);
      setShowAdd(false);
      reset();
      setCreateLogin(false);
      setPassword("");
      setConfirmPassword("");
      fetchEmployees();
    } catch (err) {
      console.error('Error creating employee:', err);
      const newEmp = mapEmployee(toEmployeePayload(data), {
        attendancePercent: 100,
        status: data.status,
        leaveDaysPerMonth: 2,
        hasLogin: createLogin,
      });
      setEmpList((prev) => [...prev, newEmp]);
      setShowAdd(false);
      reset();
      setCreateLogin(false);
      setPassword("");
      setConfirmPassword("");
      applyKpis([...empList, newEmp], setKpis);
    }
  };

  const openEdit = (emp = selected) => {
    if (!emp) return;
    setSelected(emp);
    setEditForm({
      name: emp.name || "",
      email: emp.email || "",
      phone: emp.phone || "",
      role: emp.role || "",
      department: emp.department || "kitchen",
      salary: emp.salary || 0,
      salaryType: emp.salaryType || "monthly",
      salaryAdvance: emp.salaryAdvance || 0,
      hireDate: emp.hireDate || new Date().toISOString().slice(0, 10),
      status: emp.status || "active",
    });
    setEditErrors({});
    setEditing(true);
  };

  const closeEdit = () => {
    setEditing(false);
    setEditForm(null);
    setEditErrors({});
  };

  const updateEditField = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
    setEditErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!selected || !editForm) return;

    const parsed = createEmployeeSchema.safeParse({
      ...editForm,
      salary: Number(editForm.salary || 0),
      salaryAdvance: Number(editForm.salaryAdvance || 0),
    });

    if (!parsed.success) {
      const fieldErrors = {};
      parsed.error.errors.forEach((err) => {
        fieldErrors[err.path[0]] = err.message;
      });
      setEditErrors(fieldErrors);
      return;
    }

    try {
      setSavingEdit(true);
      const payload = toEmployeePayload(parsed.data);
      const response = await employeesAPI.update(selected.id, payload);
      const updated = mapEmployee(response.data || payload, {
        ...selected,
        id: selected.id,
        status: parsed.data.status,
        attendancePercent: selected.attendancePercent,
      });
      setEmpList((prev) => prev.map((emp) => (emp.id === selected.id ? updated : emp)));
      setSelected(updated);
      closeEdit();
      fetchEmployees();
    } catch (err) {
      console.error('Error updating employee:', err);
      setError(err.message || 'Failed to update employee');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleMarkAttendance = (empId, status) => {
    const prevStatus = markedToday[empId] || "";

    setEmpList((prev) =>
      prev.map((emp) => {
        if (emp.id !== empId) return emp;

        let newDaysWorked = emp.daysWorked || 0;
        let newTotalDays = emp.totalDays || 0;

        if (prevStatus) {
          if (prevStatus === "present") newDaysWorked = Math.max(0, newDaysWorked - 1);
          newTotalDays = Math.max(0, newTotalDays - 1);
        }

        if (status) {
          newTotalDays += 1;
          if (status === "present") newDaysWorked += 1;
        }

        const newPercent = newTotalDays > 0 ? Math.round((newDaysWorked / newTotalDays) * 100) : emp.attendancePercent;

        const updated = {
          ...emp,
          daysWorked: newDaysWorked,
          totalDays: newTotalDays,
          attendancePercent: newPercent,
          status: status === "present" ? "active" : "inactive",
        };

        if (selected?.id === empId) setSelected(updated);
        return updated;
      })
    );

    setMarkedToday((prev) => {
      const next = { ...prev };
      if (status) next[empId] = status;
      else delete next[empId];
      return next;
    });
  };

  const handleMenuToggle = (e, id) => {
    if (activeMenuId === id) {
      setActiveMenuId(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPosition({ top: rect.top + rect.height / 2, left: rect.left });
    setActiveMenuId(id);
  };

  const statusBadge = (status) => {
    if (status === "active") return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (status === "on-leave") return "text-blue-700 bg-blue-50 border-blue-200";
    return "text-gray-600 bg-gray-100 border-gray-200";
  };

  return (
    <div className="p-5 space-y-4">
      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-red-600 text-xs">
          <AlertCircle size={14} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center text-gray-400 text-sm">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mb-2"></div>
            <p>Loading employees...</p>
          </div>
        </div>
      ) : (
        <>
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Staff",     value: kpis.total,                                                      color: "text-gray-800" },
          { label: "Active",          value: directoryActiveCount,                                            color: "text-emerald-600" },
          { label: "Monthly Payroll", value: fmtCurrency(kpis.payroll),                                       color: "text-amber-600" },
          { label: "Avg Attendance",  value: `${kpis.avgAttendance}%`,                                        color: kpis.avgAttendance >= 90 ? "text-emerald-600" : "text-yellow-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Employee Directory</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Manage restaurant staff, roles, and payroll</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              placeholder="Search staff..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-gray-50 border border-gray-100 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 w-44 shadow-sm"
            />
          </div>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 appearance-none cursor-pointer focus:border-amber-400"
            >
              {statusFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <ChevronDown size={10} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          <div className="relative">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 appearance-none cursor-pointer focus:border-amber-400"
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <ChevronDown size={10} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-purple-600/10"
          >
            <Plus size={13} /> Add Staff
          </button>
        </div>
      </div>

      {/* Employee table */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 text-center">Employee Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Attendance</th>
                <th className="py-3 px-4">Mark Attendance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-gray-400">No employees found</td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const todayMark = markedToday[emp.id] || "";
                  const directoryStatus = getDirectoryStatus(emp, markedToday);
                  return (
                  <tr key={emp.id} className={`hover:bg-gray-50/50 transition-colors ${directoryStatus === "inactive" ? "opacity-60" : ""}`}>
                    <td className="py-3.5 px-4 text-center font-bold text-gray-900">{emp.name}</td>
                    <td className="py-3.5 px-4 text-gray-500 text-[10px] capitalize">{emp.role}</td>
                    <td className="py-3.5 px-4 text-gray-500 text-[10px] capitalize">{emp.department}</td>
                    <td className="py-3.5 px-4">
                      <span className={`font-bold ${attendancePercentClass(emp.attendancePercent)}`}>
                        {emp.attendancePercent}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="relative inline-block">
                        <select
                          value={todayMark}
                          onChange={(e) => handleMarkAttendance(emp.id, e.target.value)}
                          className={`appearance-none cursor-pointer pl-2.5 pr-6 py-0.5 rounded-lg text-[9px] font-bold border outline-none focus:ring-1 focus:ring-amber-300 ${attendanceMarkClass(todayMark)}`}
                        >
                          {attendanceMarkOptions.map((opt) => (
                            <option key={opt.value || "none"} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                        <ChevronDown size={9} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 opacity-60" />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${statusBadge(directoryStatus)}`}>
                        {directoryStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <ActionMenu
                        open={activeMenuId === emp.id}
                        position={menuPosition}
                        onClose={() => setActiveMenuId(null)}
                        onToggle={(e) => handleMenuToggle(e, emp.id)}
                        onView={() => setSelected(emp)}
                        onEdit={isAdmin ? () => { openEdit(emp); setActiveMenuId(null); } : undefined}
                        onDelete={isAdmin ? () => { setEmployeeToDelete(emp); setActiveMenuId(null); } : undefined}
                      />
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-y-0 right-0 w-80 bg-white border-l border-gray-100 z-40 flex flex-col overflow-y-auto shadow-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-gray-800 text-sm font-semibold">Employee Details</h3>
            <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
          </div>
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 flex items-center justify-center">
                <span className="text-lg text-violet-600 font-semibold">{selected.name.split(" ").map((n) => n[0]).join("")}</span>
              </div>
              <div>
                <p className="text-sm text-gray-800 font-medium">{selected.name}</p>
                <p className="text-xs text-gray-500">{selected.role}</p>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full mt-1 inline-block ${getDirectoryStatus(selected, markedToday) === "active" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-gray-100 text-gray-400"}`}>{getDirectoryStatus(selected, markedToday)}</span>
              </div>
            </div>

            {[
              { label: "Department",      value: selected.department },
              { label: "Phone",           value: selected.phone },
              { label: "Join Date",       value: selected.hireDate },
              { label: "Available Leave (per month)", value: `${getLeaveDays(selected)} day${getLeaveDays(selected) === 1 ? "" : "s"}` },
              { label: "Salary Type",     value: getSalaryLabel(selected.salaryType) },
              { label: "Salary Amount",   value: `${fmtCurrency(selected.salary)}/${getSalarySuffix(selected.salaryType)}` },
              { label: "Salary Advance",  value: fmtCurrency(selected.salaryAdvance || 0) },
            ].map((r) => (
              <div key={r.label} className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-[11px] text-gray-400">{r.label}</span>
                <span className="text-xs text-gray-700">{r.value}</span>
              </div>
            ))}

            <div>
              <p className="text-[10px] text-gray-400 mb-2">Attendance this month</p>
              <p className={`text-sm font-bold ${attendancePercentClass(selected.attendancePercent)}`}>
                {selected.attendancePercent}%
              </p>
              <p className="text-[10px] text-gray-400 mt-1">{selected.daysWorked} of {selected.totalDays} working days</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <p className="text-[10px] text-gray-400 mb-2">Payroll Calculation</p>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Base Salary</span>
                  <span className="text-gray-700">{fmtCurrency(selected.salary)}/{getSalarySuffix(selected.salaryType)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Attendance ({selected.attendancePercent}%)</span>
                  <span className="text-gray-700">{fmtCurrency(Math.round(selected.salary * selected.attendancePercent / 100))}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Salary Advance</span>
                  <span className="text-red-500">-{fmtCurrency(selected.salaryAdvance || 0)}</span>
                </div>
                <div className="flex justify-between text-xs border-t border-gray-100 pt-1.5">
                  <span className="text-gray-600">Net Payable</span>
                  <span className="text-amber-600 font-semibold">{fmtCurrency(Math.max(0, Math.round(selected.salary * selected.attendancePercent / 100) - (selected.salaryAdvance || 0)))}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {editing && editForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Edit Staff Member</h3>
              <button type="button" onClick={closeEdit} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <form onSubmit={saveEdit} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Full Name *</label>
                <input value={editForm.name} onChange={(e) => updateEditField("name", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.name ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.name && <p className="text-[9px] text-red-500 mt-1">{editErrors.name}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email</label>
                <input value={editForm.email} onChange={(e) => updateEditField("email", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.email ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.email && <p className="text-[9px] text-red-500 mt-1">{editErrors.email}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Phone *</label>
                <input value={editForm.phone} onChange={(e) => updateEditField("phone", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.phone ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.phone && <p className="text-[9px] text-red-500 mt-1">{editErrors.phone}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Role *</label>
                <input value={editForm.role} onChange={(e) => updateEditField("role", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.role ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.role && <p className="text-[9px] text-red-500 mt-1">{editErrors.role}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Department</label>
                <select value={editForm.department} onChange={(e) => updateEditField("department", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.department ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {departments.slice(1).map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                {editErrors.department && <p className="text-[9px] text-red-500 mt-1">{editErrors.department}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Type *</label>
                <select value={editForm.salaryType} onChange={(e) => updateEditField("salaryType", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.salaryType ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {salaryTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
                {editErrors.salaryType && <p className="text-[9px] text-red-500 mt-1">{editErrors.salaryType}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Amount (LKR) *</label>
                <input type="number" value={editForm.salary} onChange={(e) => updateEditField("salary", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.salary ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.salary && <p className="text-[9px] text-red-500 mt-1">{editErrors.salary}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Advance (LKR)</label>
                <input type="number" value={editForm.salaryAdvance} onChange={(e) => updateEditField("salaryAdvance", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.salaryAdvance ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.salaryAdvance && <p className="text-[9px] text-red-500 mt-1">{editErrors.salaryAdvance}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Hire Date *</label>
                <input type="date" value={editForm.hireDate} onChange={(e) => updateEditField("hireDate", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.hireDate ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.hireDate && <p className="text-[9px] text-red-500 mt-1">{editErrors.hireDate}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Status</label>
                <select value={editForm.status} onChange={(e) => updateEditField("status", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.status ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                </select>
                {editErrors.status && <p className="text-[9px] text-red-500 mt-1">{editErrors.status}</p>}
              </div>
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={closeEdit} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
                <button type="submit" disabled={savingEdit}
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs disabled:opacity-40 flex items-center justify-center gap-1.5">
                  <Save size={13} />{savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Add Staff Member</h3>
              <button type="button" onClick={() => {
                setShowAdd(false);
                reset();
              }} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Full Name *</label>
                <input placeholder="e.g. Kasun Perera"
                  {...register("name")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.name ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.name && <p className="text-[9px] text-red-500 mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email</label>
                <input placeholder="email@example.com"
                  {...register("email")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.email ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.email && <p className="text-[9px] text-red-500 mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Phone *</label>
                <input placeholder="+94 77 000 0000"
                  {...register("phone")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.phone ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.phone && <p className="text-[9px] text-red-500 mt-1">{errors.phone.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Role *</label>
                <input placeholder="e.g. Waiter"
                  {...register("role")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.role ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.role && <p className="text-[9px] text-red-500 mt-1">{errors.role.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Department</label>
                <select {...register("department")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.department ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {departments.slice(1).map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.department && <p className="text-[9px] text-red-500 mt-1">{errors.department.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Type *</label>
                <select {...register("salaryType")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.salaryType ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {salaryTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
                {errors.salaryType && <p className="text-[9px] text-red-500 mt-1">{errors.salaryType.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Amount (LKR) *</label>
                <input type="number" placeholder="0"
                  {...register("salary", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.salary ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.salary && <p className="text-[9px] text-red-500 mt-1">{errors.salary.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Advance (LKR)</label>
                <input type="number" placeholder="0"
                  {...register("salaryAdvance", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.salaryAdvance ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.salaryAdvance && <p className="text-[9px] text-red-500 mt-1">{errors.salaryAdvance.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Hire Date *</label>
                <input type="date"
                  {...register("hireDate")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.hireDate ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.hireDate && <p className="text-[9px] text-red-500 mt-1">{errors.hireDate.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Status</label>
                <select {...register("status")}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 outline-none focus:border-amber-400">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="on-leave">On Leave</option>
                </select>
              </div>
              <div className="col-span-2 border border-gray-100 rounded-xl p-3 bg-gray-50/50 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-[10px] text-gray-600 uppercase tracking-wider font-bold">Create login for employee</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={createLogin}
                    onClick={() => {
                      setCreateLogin((prev) => !prev);
                      setLoginError("");
                      if (createLogin) {
                        setPassword("");
                        setConfirmPassword("");
                      }
                    }}
                    className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${createLogin ? "bg-purple-600" : "bg-gray-200"}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${createLogin ? "translate-x-5" : ""}`} />
                  </button>
                </label>
                {createLogin && (
                  <div className="grid grid-cols-1 gap-3 pt-1 border-t border-gray-100">
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Password</label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setLoginError(""); }}
                        placeholder="Enter password"
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Confirm Password</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setLoginError(""); }}
                        placeholder="Re-enter password"
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                )}
                {loginError && <p className="text-[9px] text-red-500 font-medium">{loginError}</p>}
              </div>
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={() => {
                  setShowAdd(false);
                  reset();
                  setCreateLogin(false);
                  setPassword("");
                  setConfirmPassword("");
                  setLoginError("");
                }} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
                <button type="submit" disabled={isSubmitting}
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs disabled:opacity-40">
                  {isSubmitting ? "Adding..." : "Add Staff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {employeeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setEmployeeToDelete(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm flex flex-col p-6 text-center text-gray-700 animate-slide-up">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-gray-900 text-sm font-bold">Delete Employee Record</h3>
            <p className="text-[10px] text-gray-400 mt-0.5">Warning action confirmation</p>
            <p className="text-xs text-gray-600 leading-relaxed my-5 font-medium">
              Are you sure you want to delete <span className="font-bold text-gray-900">{employeeToDelete.name}</span>?
              Their status will be set to inactive and they will no longer appear as active staff.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setEmployeeToDelete(null)} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmpList((prev) =>
                    prev.map((e) =>
                      e.id === employeeToDelete.id ? { ...e, status: "inactive" } : e
                    )
                  );
                  setSelected(null);
                  setEmployeeToDelete(null);
                }}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-md shadow-red-500/10"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
