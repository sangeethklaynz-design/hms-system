import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, Search, X, AlertCircle, Pencil, Save, Mail, Phone, Calendar, ChevronDown, AlertTriangle } from "lucide-react";
import { createEmployeeSchema } from "../../validations/employeesSchema";
import { useAuth } from "../context/AuthContext";
import { useOutletContext } from "react-router";
import { ActionMenu } from "./ActionMenu";

const departments = ["All", "Front Office", "Housekeeping", "Finance", "Management", "Guest Services", "Maintenance"];
const roles = [
  "General Manager", "Front Desk Manager", "Receptionist", "Night Auditor",
  "Executive Housekeeper", "Housekeeper", "Concierge", "Bellboy",
  "Finance Director", "Maintenance Engineer"
];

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

const resetAddLoginState = (setters) => {
  setters.setCreateLogin(false);
  setters.setPassword("");
  setters.setConfirmPassword("");
  setters.setLoginError("");
};

export function Employees() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const { employeeList, setEmployeeList, triggerToast } = useOutletContext();
  
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [markedToday, setMarkedToday] = useState({});
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [createLogin, setCreateLogin] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const emps = employeeList;

  // Calculate KPIs
  const totalEmployeesCount = emps.length;
  const activeCount = emps.filter((e) => getDirectoryStatus(e, markedToday) === "active").length;
  const monthlyPayrollVal = emps.reduce((sum, e) => sum + e.salary, 0);
  const avgAttendanceVal = Math.round(emps.reduce((sum, e) => sum + e.attendancePercent, 0) / Math.max(emps.length, 1));

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      salary: 40000,
      salaryType: "monthly",
      salaryAdvance: 0,
      department: "Front Office",
      role: "Receptionist",
      hireDate: new Date().toISOString().slice(0, 10),
      status: "active",
    },
  });

  const filtered = emps.filter((e) => {
    const directoryStatus = getDirectoryStatus(e, markedToday);
    const matchDept = deptFilter === "All" || e.department.toLowerCase() === deptFilter.toLowerCase();
    const matchStatus =
      statusFilter === "All" ||
      (statusFilter === "active" ? directoryStatus === "active" : directoryStatus !== "active");
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.role.toLowerCase().includes(search.toLowerCase());
    return matchDept && matchStatus && matchSearch;
  });

  const onSubmit = (data) => {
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

    const newEmp = {
      id: `e-${Date.now()}`,
      name: data.name,
      email: data.email,
      phone: data.phone,
      salary: Number(data.salary || 0),
      salaryType: data.salaryType || "monthly",
      salaryAdvance: Number(data.salaryAdvance || 0),
      department: data.department,
      role: data.role,
      hireDate: data.hireDate,
      joinDate: data.hireDate,
      status: data.status,
      attendancePercent: 100,
      daysWorked: 0,
      totalDays: 0,
      leaveDaysPerMonth: 2,
      hasLogin: createLogin,
    };

    setEmployeeList((prev) => [...prev, newEmp]);
    setShowAdd(false);
    reset();
    resetAddLoginState({ setCreateLogin, setPassword, setConfirmPassword, setLoginError });
    triggerToast(
      "booking",
      "Employee Added",
      createLogin
        ? `Added ${data.name} with login access.`
        : `Added ${data.name} to employee directory.`
    );
  };

  const openEdit = (emp) => {
    setEditing(true);
    setEditForm({
      id: emp.id,
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      salary: emp.salary,
      salaryType: emp.salaryType || "monthly",
      salaryAdvance: emp.salaryAdvance || 0,
      department: emp.department,
      role: emp.role,
      hireDate: emp.hireDate || "",
      status: emp.status,
    });
    setEditErrors({});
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

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editForm) return;

    // validation
    const parsed = createEmployeeSchema.safeParse({
      ...editForm,
      salary: Number(editForm.salary || 0),
      salaryAdvance: Number(editForm.salaryAdvance || 0),
    });

    if (!parsed.success) {
      const errorsMap = {};
      parsed.error.errors.forEach((err) => {
        errorsMap[err.path[0]] = err.message;
      });
      setEditErrors(errorsMap);
      return;
    }

    setEmployeeList((prev) => prev.map((emp) => {
      if (emp.id === editForm.id) {
        const updated = {
          ...emp,
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone,
          salary: Number(editForm.salary),
          salaryType: editForm.salaryType,
          salaryAdvance: Number(editForm.salaryAdvance),
          department: editForm.department,
          role: editForm.role,
          hireDate: editForm.hireDate,
          status: editForm.status,
        };
        setSelected(updated);
        return updated;
      }
      return emp;
    }));

    setEditing(false);
    setEditForm(null);
    triggerToast("booking", "Employee Updated", `Updated details for ${editForm.name}`);
  };

  const handleMarkAttendance = (empId, status) => {
    const prevStatus = markedToday[empId] || "";

    setEmployeeList((prev) =>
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

    if (status) {
      const label = attendanceMarkOptions.find((o) => o.value === status)?.label || status;
      triggerToast("booking", "Attendance Updated", `Marked employee as ${label}.`);
    }
  };

  const handleDeleteEmployee = (emp) => {
    if (!isAdmin) return;
    setEmployeeToDelete({ id: emp.id, name: emp.name });
    setActiveMenuId(null);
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

  const activeBadgeColors = {
    active: "text-emerald-700 bg-emerald-50 border-emerald-200",
    inactive: "text-gray-600 bg-gray-100 border-gray-200",
    "on-leave": "text-blue-700 bg-blue-50 border-blue-200",
  };

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
        
        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Total Staff</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{totalEmployeesCount}</p>
            </div>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Active Staff</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{activeCount}</p>
            </div>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Monthly Payroll</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{fmtCurrency(monthlyPayrollVal)}</p>
            </div>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Avg Attendance</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{avgAttendanceVal}%</p>
            </div>
          </div>
        </div>

        {/* Filter controls row */}
        {/* Header bar container resembling the screenshot */}
        <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-gray-900 text-sm font-bold">Employee Directory</h2>
            <p className="text-[10px] text-gray-400 font-medium mt-0.5">Manage departments, roles, salaries, and personnel files</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search bar inside view */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
              <input 
                type="text" 
                placeholder="Search staff..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-48 shadow-sm transition-all"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer"
              >
                {statusFilterOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown size={10} />
              </div>
            </div>

            <div className="relative">
              <select 
                value={deptFilter} 
                onChange={(e) => setDeptFilter(e.target.value)}
                className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 focus:bg-white focus:border-amber-400 appearance-none cursor-pointer"
              >
                {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-400">
                <ChevronDown size={10} />
              </div>
            </div>

            {isAdmin && (
              <button 
                onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
              >
                <Plus size={11} /> Add Staff
              </button>
            )}
          </div>
        </div>

        {/* Staff table */}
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
                    <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-center font-bold text-gray-900">{emp.name}</td>
                      <td className="py-3.5 px-4 text-gray-500 text-[10px]">{emp.role}</td>
                      <td className="py-3.5 px-4 text-gray-500 text-[10px]">{emp.department}</td>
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
                        <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${activeBadgeColors[directoryStatus] || activeBadgeColors.inactive}`}>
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
                          onEdit={isAdmin ? () => { setSelected(null); openEdit(emp); setActiveMenuId(null); } : undefined}
                          onDelete={isAdmin ? () => handleDeleteEmployee(emp) : undefined}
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

      {/* Employee Details Modal Overlay */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setSelected(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Employee Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Employee ID: #{selected.id}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Profile Card */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50/30 border border-blue-100/50 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  {selected.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-900 leading-snug">{selected.name}</h4>
                  <p className="text-[10px] text-gray-500 font-semibold mt-0.5">{selected.role} · {selected.department}</p>
                  <span className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[8px] font-bold border capitalize ${activeBadgeColors[getDirectoryStatus(selected, markedToday)]}`}>
                    {getDirectoryStatus(selected, markedToday)}
                  </span>
                </div>
              </div>

              {/* Grid Contact Details */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs font-medium">
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Phone Number</p>
                  <p className="text-gray-800 mt-1 flex items-center gap-1 font-sans">
                    <Phone size={11} className="text-gray-400 shrink-0" />
                    <span>{selected.phone}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Email Address</p>
                  <p className="text-gray-800 mt-1 flex items-center gap-1 font-sans">
                    <Mail size={11} className="text-gray-400 shrink-0" />
                    <span className="truncate max-w-[120px]">{selected.email || "No email on record"}</span>
                  </p>
                </div>
                <div className="col-span-2 border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Available Leave (per month)</p>
                  <p className="text-gray-800 mt-1 font-bold">
                    {getLeaveDays(selected)} day{getLeaveDays(selected) === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="col-span-2 border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Join Date</p>
                  <p className="text-gray-800 mt-1 flex items-center gap-1 font-sans">
                    <Calendar size={12} className="text-gray-400 shrink-0" />
                    <span>{selected.joinDate || "—"}</span>
                  </p>
                </div>
              </div>

              {/* Payroll & Attendance */}
              <div className="space-y-3 bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">Basic Salary:</span>
                  <span className="font-bold text-gray-900">
                    {fmtCurrency(selected.salary)}<span className="text-[10px] font-normal text-gray-400">/{getSalarySuffix(selected.salaryType)}</span>
                  </span>
                </div>
                
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-gray-450">
                    <span>Attendance Rate:</span>
                    <span className={`font-semibold ${attendancePercentClass(selected.attendancePercent)}`}>
                      {selected.attendancePercent}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-md shadow-purple-600/10"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal Overlay */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => { setShowAdd(false); resetAddLoginState({ setCreateLogin, setPassword, setConfirmPassword, setLoginError }); }} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Add Employee Entry</h3>
              <button onClick={() => { setShowAdd(false); resetAddLoginState({ setCreateLogin, setPassword, setConfirmPassword, setLoginError }); }} className="text-gray-400 hover:text-gray-600"><X size={15} /></button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Full Name</label>
                <input
                  type="text"
                  {...register("name")}
                  placeholder="e.g. Priyantha Senanayake"
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${errors.name ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.name && <p className="text-[9px] text-red-500 mt-1">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
                <input
                  type="email"
                  {...register("email")}
                  placeholder="name@hotella.com"
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${errors.email ? "border-red-400" : "border-gray-200"}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Phone Number</label>
                  <input
                    type="text"
                    {...register("phone")}
                    placeholder="+94 77 123 4567"
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${errors.phone ? "border-red-400" : "border-gray-200"}`}
                  />
                  {errors.phone && <p className="text-[9px] text-red-500 mt-1">{errors.phone.message}</p>}
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Hire Date</label>
                  <input
                    type="text"
                    {...register("hireDate")}
                    placeholder="YYYY-MM-DD"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Department</label>
                  <select
                    {...register("department")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {departments.slice(1).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Job Role</label>
                  <select
                    {...register("role")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {roles.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Amount</label>
                  <input
                    type="number"
                    {...register("salary", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white ${errors.salary ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Pay Cycle</label>
                  <select
                    {...register("salaryType")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {salaryTypes.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="border border-gray-100 rounded-xl p-3 bg-gray-50/50 space-y-3">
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
                    className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${createLogin ? "bg-blue-500" : "bg-gray-200"}`}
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
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Confirm Password</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setLoginError(""); }}
                        placeholder="Re-enter password"
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}
                {loginError && <p className="text-[9px] text-red-500 font-medium">{loginError}</p>}
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => { setShowAdd(false); resetAddLoginState({ setCreateLogin, setPassword, setConfirmPassword, setLoginError }); }}
                  className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-md"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee Modal Overlay */}
      {editing && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={closeEdit} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Edit Employee Entry</h3>
              <button onClick={closeEdit} className="text-gray-400 hover:text-gray-600"><X size={15} /></button>
            </div>
            
            <form onSubmit={saveEdit} className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Full Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => updateEditField("name", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 transition-all ${editErrors.name ? "border-red-400" : "border-gray-200"}`}
                />
                {editErrors.name && <p className="text-[9px] text-red-500 mt-1">{editErrors.name}</p>}
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => updateEditField("email", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${editErrors.email ? "border-red-400" : "border-gray-200"}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => updateEditField("phone", e.target.value)}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 ${editErrors.phone ? "border-red-400" : "border-gray-200"}`}
                  />
                  {editErrors.phone && <p className="text-[9px] text-red-500 mt-1">{editErrors.phone}</p>}
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Hire Date</label>
                  <input
                    type="text"
                    value={editForm.hireDate}
                    onChange={(e) => updateEditField("hireDate", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Department</label>
                  <select
                    value={editForm.department}
                    onChange={(e) => updateEditField("department", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {departments.slice(1).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Job Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => updateEditField("role", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {roles.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Amount</label>
                  <input
                    type="number"
                    value={editForm.salary}
                    onChange={(e) => updateEditField("salary", e.target.value)}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white ${editErrors.salary ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Pay Cycle</label>
                  <select
                    value={editForm.salaryType}
                    onChange={(e) => updateEditField("salaryType", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                  >
                    {salaryTypes.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => updateEditField("status", e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white"
                >
                  {statusOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Warning Confirmation Modal */}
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
              <button
                type="button"
                onClick={() => setEmployeeToDelete(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmployeeList((prev) =>
                    prev.map((e) =>
                      e.id === employeeToDelete.id ? { ...e, status: "inactive" } : e
                    )
                  );
                  setSelected(null);
                  triggerToast("stock", "Employee Deleted", `${employeeToDelete.name} has been removed from active staff.`);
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

    </div>
  );
}
