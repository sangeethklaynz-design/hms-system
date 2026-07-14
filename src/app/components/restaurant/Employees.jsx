import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, Search, X, AlertCircle, Pencil, Save } from "lucide-react";
import { createEmployeeSchema } from "../../../validations/employeesSchema";
import { employeesAPI } from "../../../services/api";
import { useAuth } from "../../context/AuthContext";

const departments = ["All", "kitchen", "service", "management", "admin"];
const roles = ["Head Waiter", "Waiter", "Head Chef", "Sous Chef", "Bartender", "Cashier", "Accountant", "Delivery Driver", "Kitchen Helper", "Manager"];

// ─── Demo fallback data (used when backend is unavailable) ───────────────────
const DEMO_EMPLOYEES = [
  { id: "re1",  name: "Ashan Perera",      role: "Head Chef",      department: "kitchen",    salary: 95000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2022-03-10", status: "active",   attendancePercent: 97, daysWorked: 26, totalDays: 27 },
  { id: "re2",  name: "Kumari Silva",      role: "Sous Chef",      department: "kitchen",    salary: 72000,  salaryType: "monthly", salaryAdvance: 5000,  hireDate: "2023-01-15", status: "active",   attendancePercent: 93, daysWorked: 25, totalDays: 27 },
  { id: "re3",  name: "Nuwan Fernando",    role: "Head Waiter",    department: "service",    salary: 55000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2023-06-01", status: "active",   attendancePercent: 100,daysWorked: 27, totalDays: 27 },
  { id: "re4",  name: "Dilani Rajapaksa",  role: "Waiter",         department: "service",    salary: 42000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2024-02-20", status: "active",   attendancePercent: 89, daysWorked: 24, totalDays: 27 },
  { id: "re5",  name: "Roshan Bandara",    role: "Bartender",      department: "service",    salary: 48000,  salaryType: "monthly", salaryAdvance: 3000,  hireDate: "2023-09-05", status: "active",   attendancePercent: 85, daysWorked: 23, totalDays: 27 },
  { id: "re6",  name: "Tharushi Wickrama", role: "Cashier",        department: "admin",      salary: 45000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2024-01-10", status: "active",   attendancePercent: 96, daysWorked: 26, totalDays: 27 },
  { id: "re7",  name: "Malith Gunaratne",  role: "Accountant",     department: "admin",      salary: 80000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2022-11-01", status: "active",   attendancePercent: 100,daysWorked: 27, totalDays: 27 },
  { id: "re8",  name: "Chamara Dissanayake",role: "Kitchen Helper",department: "kitchen",    salary: 35000,  salaryType: "monthly", salaryAdvance: 0,     hireDate: "2025-01-20", status: "inactive", attendancePercent: 70, daysWorked: 19, totalDays: 27 },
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

function AttendanceBar({ pct }) {
  const color = pct >= 95 ? "bg-emerald-500" : pct >= 80 ? "bg-amber-400" : "bg-red-400";
  const textColor = pct >= 95 ? "text-emerald-600" : pct >= 80 ? "text-amber-600" : "text-red-600";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`text-[10px] font-medium ${textColor}`}>{pct}%</span>
    </div>
  );
}

export function Employees() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const [empList, setEmpList] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, active: 0, payroll: 0, avgAttendance: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deptFilter, setDeptFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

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
    const matchDept = deptFilter === "All" || e.department === deptFilter;
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.role.toLowerCase().includes(search.toLowerCase());
    return matchDept && matchSearch;
  });

  const onSubmit = async (data) => {
    try {
      const empData = toEmployeePayload(data);
      const response = await employeesAPI.create(empData);
      const created = response.data || empData;
      setEmpList((prev) => [...prev, mapEmployee(created, { attendancePercent: 100, status: data.status })]);
      setShowAdd(false);
      reset();
      fetchEmployees();
    } catch (err) {
      console.error('Error creating employee:', err);
      setError('Failed to create employee');
    }
  };

  const openEdit = () => {
    if (!selected) return;
    setEditForm({
      name: selected.name || "",
      email: selected.email || "",
      phone: selected.phone || "",
      role: selected.role || "",
      department: selected.department || "kitchen",
      salary: selected.salary || 0,
      salaryType: selected.salaryType || "monthly",
      salaryAdvance: selected.salaryAdvance || 0,
      hireDate: selected.hireDate || new Date().toISOString().slice(0, 10),
      status: selected.status || "active",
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
          { label: "Active",          value: kpis.active,                                                     color: "text-emerald-600" },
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input placeholder="Search staff..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-gray-200 rounded-xl pl-7 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 w-44 shadow-sm" />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {departments.map((d) => (
              <button key={d} onClick={() => setDeptFilter(d)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${deptFilter === d ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
          <Plus size={13} />Add Staff
        </button>
      </div>

      {/* Employee grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map((emp) => (
          <button key={emp.id} onClick={() => setSelected(emp)}
            className={`bg-white border rounded-2xl p-4 text-left hover:border-gray-200 transition-all shadow-sm ${selected?.id === emp.id ? "border-amber-300" : "border-gray-100"} ${emp.status === "inactive" ? "opacity-50" : ""}`}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-100 to-indigo-100 flex items-center justify-center">
                <span className="text-sm text-violet-600 font-semibold">{emp.name.split(" ").map((n) => n[0]).join("")}</span>
              </div>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${emp.status === "active" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-gray-100 text-gray-400"}`}>
                {emp.status}
              </span>
            </div>
            <p className="text-xs text-gray-800 font-medium">{emp.name}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">{emp.role}</p>
            <p className="text-[9px] text-gray-400 mb-2">{emp.department}</p>
            <AttendanceBar pct={emp.attendancePercent} />
            <div className="flex justify-between mt-2 pt-2 border-t border-gray-100">
              <span className="text-[10px] text-gray-400">{emp.daysWorked}/{emp.totalDays} days</span>
              <span className="text-[10px] text-amber-600">{fmtCurrency(emp.salary)}/{getSalarySuffix(emp.salaryType)}</span>
            </div>
            {emp.salaryAdvance > 0 && (
              <p className="text-[9px] text-red-400 mt-1">Advance {fmtCurrency(emp.salaryAdvance)}</p>
            )}
          </button>
        ))}
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-y-0 right-0 w-80 bg-white border-l border-gray-100 z-40 flex flex-col overflow-y-auto shadow-xl">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="text-gray-800 text-sm font-semibold">Employee Details</h3>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button onClick={openEdit} className="flex items-center gap-1 px-2 py-1 rounded-lg border border-gray-200 text-[10px] text-gray-500 hover:text-amber-600 hover:border-amber-200">
                  <Pencil size={12} />Edit
                </button>
              )}
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 flex items-center justify-center">
                <span className="text-lg text-violet-600 font-semibold">{selected.name.split(" ").map((n) => n[0]).join("")}</span>
              </div>
              <div>
                <p className="text-sm text-gray-800 font-medium">{selected.name}</p>
                <p className="text-xs text-gray-500">{selected.role}</p>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full mt-1 inline-block ${selected.status === "active" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-gray-100 text-gray-400"}`}>{selected.status}</span>
              </div>
            </div>

            {[
              { label: "Department",      value: selected.department },
              { label: "Phone",           value: selected.phone },
              { label: "Join Date",       value: selected.hireDate },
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
              <AttendanceBar pct={selected.attendancePercent} />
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
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Amount (Rs.) *</label>
                <input type="number" value={editForm.salary} onChange={(e) => updateEditField("salary", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.salary ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.salary && <p className="text-[9px] text-red-500 mt-1">{editErrors.salary}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Advance (Rs.)</label>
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
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Amount (Rs.) *</label>
                <input type="number" placeholder="0"
                  {...register("salary", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.salary ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.salary && <p className="text-[9px] text-red-500 mt-1">{errors.salary.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Salary Advance (Rs.)</label>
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
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={() => {
                  setShowAdd(false);
                  reset();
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
        </>
      )}
    </div>
  );
}
