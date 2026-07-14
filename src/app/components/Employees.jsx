import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { Plus, Search, X, AlertCircle, Pencil, Save, Trash2, Mail, Phone, Calendar, ClipboardList, ChevronDown, Users, CheckCircle2, Banknote, AlertTriangle, Eye } from "lucide-react";
import { createEmployeeSchema } from "../../validations/employeesSchema";
import { useAuth } from "../context/AuthContext";
import { useOutletContext } from "react-router";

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
  const { employeeList, setEmployeeList, triggerToast } = useOutletContext();
  
  const [deptFilter, setDeptFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [employeeToDelete, setEmployeeToDelete] = useState(null);
  const [markedToday, setMarkedToday] = useState({});

  const emps = employeeList;

  // Calculate KPIs
  const totalEmployeesCount = emps.length;
  const activeCount = emps.filter(e => e.status === "active").length;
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
    const matchDept = deptFilter === "All" || e.department.toLowerCase() === deptFilter.toLowerCase();
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.role.toLowerCase().includes(search.toLowerCase());
    return matchDept && matchSearch;
  });

  const onSubmit = (data) => {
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
      status: data.status,
      attendancePercent: 100, // New employees start with perfect attendance
      daysWorked: 0,
      totalDays: 0,
    };

    setEmployeeList((prev) => [...prev, newEmp]);
    setShowAdd(false);
    reset();
    triggerToast("booking", "Employee Added", `Added ${data.name} to employee directory.`);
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
    const prevStatus = markedToday[empId];
    
    setEmployeeList((prev) => prev.map((emp) => {
      if (emp.id === empId) {
        let newDaysWorked = emp.daysWorked || 0;
        let newTotalDays = emp.totalDays || 0;
        
        if (!prevStatus) {
          newTotalDays += 1;
          if (status === "present") {
            newDaysWorked += 1;
          }
        } else if (prevStatus === "present" && status === "absent") {
          newDaysWorked = Math.max(0, newDaysWorked - 1);
        } else if (prevStatus === "absent" && status === "present") {
          newDaysWorked += 1;
        }
        
        const newPercent = newTotalDays > 0 ? Math.round((newDaysWorked / newTotalDays) * 100) : 100;
        
        const updated = {
          ...emp,
          daysWorked: newDaysWorked,
          totalDays: newTotalDays,
          attendancePercent: newPercent
        };
        
        if (selected && selected.id === empId) {
          setSelected(updated);
        }
        
        return updated;
      }
      return emp;
    }));
    
    setMarkedToday((prev) => ({ ...prev, [empId]: status }));
    triggerToast("booking", "Attendance Updated", `Marked employee as ${status === "present" ? "Present" : "Absent"}.`);
  };

  const handleDelete = (id, name) => {
    if (!isAdmin) return;
    setEmployeeToDelete({ id, name });
  };

  const activeBadgeColors = {
    active: "bg-emerald-50 text-emerald-600 border-emerald-200",
    inactive: "bg-gray-50 text-gray-400 border-gray-200",
    "on-leave": "bg-yellow-50 text-yellow-600 border-yellow-200",
  };

  return (
    <div className="p-5 flex flex-col xl:flex-row gap-5 h-full overflow-hidden bg-gray-50/50">
      
      {/* Left panel - Employees Directory */}
      <div className="flex-1 flex flex-col min-w-0 space-y-4 overflow-hidden">
        
        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-655 flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Total Staff</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{totalEmployeesCount}</p>
            </div>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Active Staff</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{activeCount}</p>
            </div>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-655 flex items-center justify-center shrink-0">
              <Banknote size={18} />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Monthly Payroll</p>
              <p className="text-xl font-bold text-gray-900 mt-0.5">{fmtCurrency(monthlyPayrollVal)}</p>
            </div>
          </div>
          <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Calendar size={18} />
            </div>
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

            {/* Department Dropdown */}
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

        {/* Staff Cards Grid */}
        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
            {filtered.map((emp) => {
              const initials = emp.name.split(" ").map(w => w[0]).join("").slice(0, 2);
              const isSelected = selected?.id === emp.id;
              
              return (
                <div 
                  key={emp.id} 
                  className="bg-white border border-gray-100 hover:border-gray-200 p-4 rounded-2xl shadow-sm transition-all flex gap-3 relative"
                >
                  <span className={`absolute top-4 right-4 inline-block px-2 py-0.5 rounded text-[8px] font-bold border capitalize ${activeBadgeColors[emp.status]}`}>
                    {emp.status}
                  </span>

                  {/* Avatar Initials bubble */}
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 font-bold flex items-center justify-center text-xs shrink-0 shadow-inner">
                    {initials}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 truncate">{emp.name}</h4>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">{emp.role}</p>
                    <p className="text-[9px] text-gray-400 font-normal">{emp.department}</p>
                    
                    <div className="mt-2 pt-2 border-t border-gray-50 flex justify-between items-center">
                      <div>
                        <span className="text-[9px] text-gray-400">Attendance:</span>
                        <span className="text-[10px] font-bold text-gray-700 ml-1">{emp.attendancePercent}%</span>
                      </div>
                      <button
                        onClick={() => setSelected(emp)}
                        className="p-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-100 hover:border-gray-200 text-gray-500 hover:text-gray-900 rounded-xl transition-all cursor-pointer flex items-center justify-center"
                        title="View Details"
                      >
                        <Eye size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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
                  <span className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[8px] font-bold border capitalize ${activeBadgeColors[selected.status]}`}>
                    {selected.status}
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
                    <span className="font-semibold text-gray-700">{selected.attendancePercent}%</span>
                  </div>
                  <AttendanceBar pct={selected.attendancePercent} />
                </div>
              </div>

              {/* Daily Attendance marking section */}
              <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs space-y-2.5">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Today's Attendance</span>
                <div className="flex items-center gap-3">
                  {markedToday[selected.id] ? (
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        {markedToday[selected.id] === "present" ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-600 px-3 py-1.5 rounded-full text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Marked Present
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 text-rose-600 px-3 py-1.5 rounded-full text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Marked Absent
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleMarkAttendance(selected.id, markedToday[selected.id] === "present" ? "absent" : "present")}
                        className="border border-blue-150 bg-blue-50 hover:bg-blue-100 text-blue-605 font-semibold text-[10px] px-3.5 py-1.5 rounded-full transition-all cursor-pointer shadow-sm hover:-translate-y-0.5 active:translate-y-0"
                      >
                        Change Status
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2 w-full">
                      <button
                        type="button"
                        onClick={() => handleMarkAttendance(selected.id, "present")}
                        className="flex-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100/80 border border-emerald-200 font-semibold py-2 rounded-full text-xs transition-all cursor-pointer text-center"
                      >
                        Mark Present
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkAttendance(selected.id, "absent")}
                        className="flex-1 bg-rose-50 text-rose-600 hover:bg-rose-100/80 border border-rose-200 font-semibold py-2 rounded-full text-xs transition-all cursor-pointer text-center"
                      >
                        Mark Absent
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        handleDelete(selected.id, selected.name);
                        setSelected(null);
                      }}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 font-semibold px-5 py-2.5 rounded-full text-xs flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openEdit(selected);
                        setSelected(null);
                      }}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-100 font-semibold px-5 py-2.5 rounded-full text-xs flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <Pencil size={11} /> Edit
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2.5 rounded-full text-xs transition-all shadow-md shadow-blue-500/10 cursor-pointer"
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
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Add Employee Entry</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={15} /></button>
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

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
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
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setEmployeeToDelete(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 transform transition-all duration-300 scale-100 animate-slide-up text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-gray-900 text-sm font-bold">Delete Employee</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">Warning Action Confirmation</p>
            </div>

            <p className="text-xs text-gray-605 leading-relaxed my-5 font-semibold">
              Are you sure you want to remove <span className="font-bold text-gray-900">{employeeToDelete.name}</span> from active staff records? 
              This will permanently delete their files. This action cannot be undone.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4 mt-5">
              <button 
                type="button" 
                onClick={() => setEmployeeToDelete(null)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-550 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  setEmployeeList(prev => prev.filter(e => e.id !== employeeToDelete.id));
                  setSelected(null);
                  triggerToast("stock", "Employee Removed", `Removed ${employeeToDelete.name} from employees list`);
                  setEmployeeToDelete(null);
                }}
                className="flex-1 bg-red-500 hover:bg-red-655 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-red-500/10 cursor-pointer"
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
