/** Seed data for Billfy Salary Manager (local demo store). */

export const fmtSalary = (n) =>
  `LKR\u00a0${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const salaryDepartments = [
  { id: "d1", code: "HR", name: "Human Resources", description: "People operations", is_active: true },
  { id: "d2", code: "FIN", name: "Finance", description: "Accounting & payroll", is_active: true },
  { id: "d3", code: "OPS", name: "Operations", description: "Front of house & ops", is_active: true },
  { id: "d4", code: "KIT", name: "Kitchen", description: "Culinary staff", is_active: true },
];

export const salaryPositions = [
  { id: "p1", code: "MGR", title: "Manager", department_id: "d1", is_active: true },
  { id: "p2", code: "ACC", title: "Accountant", department_id: "d2", is_active: true },
  { id: "p3", code: "WTR", title: "Waiter", department_id: "d3", is_active: true },
  { id: "p4", code: "CHF", title: "Chef", department_id: "d4", is_active: true },
  { id: "p5", code: "REC", title: "Receptionist", department_id: "d3", is_active: true },
];

export const salaryLocations = [
  { id: "l1", code: "COL", name: "Colombo HQ", address: "Galle Road, Colombo 03", is_active: true },
  { id: "l2", code: "KDY", name: "Kandy Branch", address: "Peradeniya Road, Kandy", is_active: true },
];

export const salaryEmployees = [
  {
    id: "e1",
    employee_code: "EMP-001",
    first_name: "Priya",
    last_name: "Senanayake",
    email: "priya@billfy.com",
    phone: "+94 77 234 5678",
    nic: "905678123V",
    gender: "female",
    hire_date: "2023-01-15",
    employment_type: "permanent",
    status: "active",
    department_id: "d3",
    position_id: "p3",
    basic_salary: 55000,
  },
  {
    id: "e2",
    employee_code: "EMP-002",
    first_name: "Nuwan",
    last_name: "Perera",
    email: "nuwan@billfy.com",
    phone: "+94 71 345 6789",
    nic: "912345678V",
    gender: "male",
    hire_date: "2023-06-01",
    employment_type: "permanent",
    status: "active",
    department_id: "d3",
    position_id: "p3",
    basic_salary: 42000,
  },
  {
    id: "e3",
    employee_code: "EMP-003",
    first_name: "Kumari",
    last_name: "Fernando",
    email: "kumari@billfy.com",
    phone: "+94 76 456 7890",
    nic: "928765432V",
    gender: "female",
    hire_date: "2024-02-10",
    employment_type: "permanent",
    status: "active",
    department_id: "d2",
    position_id: "p2",
    basic_salary: 75000,
  },
  {
    id: "e4",
    employee_code: "EMP-004",
    first_name: "Roshan",
    last_name: "Silva",
    email: "roshan@billfy.com",
    phone: "+94 75 111 2222",
    nic: "887654321V",
    gender: "male",
    hire_date: "2022-08-20",
    employment_type: "permanent",
    status: "active",
    department_id: "d4",
    position_id: "p4",
    basic_salary: 85000,
  },
];

export const salaryComponents = [
  { id: "c1", code: "BASIC", name: "Basic Salary", type: "earning", is_taxable: true, is_active: true },
  { id: "c2", code: "TRA", name: "Transport Allowance", type: "earning", is_taxable: true, is_active: true },
  { id: "c3", code: "EPF", name: "EPF Employee", type: "deduction", is_taxable: false, is_active: true },
  { id: "c4", code: "ETF", name: "ETF Employer", type: "deduction", is_taxable: false, is_active: true },
  { id: "c5", code: "OT", name: "Overtime", type: "earning", is_taxable: true, is_active: true },
];

export const salaryGrades = [
  { id: "g1", code: "G1", name: "Grade 1 — Entry", min_salary: 35000, max_salary: 50000, is_active: true },
  { id: "g2", code: "G2", name: "Grade 2 — Mid", min_salary: 50000, max_salary: 80000, is_active: true },
  { id: "g3", code: "G3", name: "Grade 3 — Senior", min_salary: 80000, max_salary: 150000, is_active: true },
];

export const salaryPayrollRuns = [
  {
    id: "pr1",
    period: "June 2026",
    status: "completed",
    employee_count: 4,
    total_gross: 257000,
    total_net: 231300,
    run_date: "2026-06-28",
  },
  {
    id: "pr2",
    period: "July 2026",
    status: "draft",
    employee_count: 4,
    total_gross: 257000,
    total_net: 231300,
    run_date: "2026-07-17",
  },
];

export const salaryAttendance = [
  { id: "a1", employee_code: "EMP-001", employee_name: "Priya Senanayake", date: "2026-07-16", status: "present", hours: 8 },
  { id: "a2", employee_code: "EMP-002", employee_name: "Nuwan Perera", date: "2026-07-16", status: "present", hours: 8 },
  { id: "a3", employee_code: "EMP-003", employee_name: "Kumari Fernando", date: "2026-07-16", status: "leave", hours: 0 },
  { id: "a4", employee_code: "EMP-004", employee_name: "Roshan Silva", date: "2026-07-16", status: "present", hours: 9 },
];

export const salaryApprovals = [
  { id: "ap1", type: "Leave Request", requester: "Kumari Fernando", submitted: "2026-07-14", status: "pending" },
  { id: "ap2", type: "Salary Advance", requester: "Nuwan Perera", submitted: "2026-07-12", status: "pending" },
  { id: "ap3", type: "Overtime Claim", requester: "Roshan Silva", submitted: "2026-07-10", status: "approved" },
];

export const salaryPayslips = [
  { id: "ps1", employee_code: "EMP-001", employee_name: "Priya Senanayake", period: "June 2026", gross: 55000, net: 49500, status: "paid" },
  { id: "ps2", employee_code: "EMP-002", employee_name: "Nuwan Perera", period: "June 2026", gross: 42000, net: 37800, status: "paid" },
  { id: "ps3", employee_code: "EMP-003", employee_name: "Kumari Fernando", period: "June 2026", gross: 75000, net: 67500, status: "paid" },
  { id: "ps4", employee_code: "EMP-004", employee_name: "Roshan Silva", period: "June 2026", gross: 85000, net: 76500, status: "paid" },
];

export const salaryUsers = [
  { id: "u1", username: "admin", role: "admin", email: "admin@billfy.com", status: "active" },
  { id: "u2", username: "hr.manager", role: "hr_manager", email: "hr@billfy.com", status: "active" },
  { id: "u3", username: "accountant", role: "accountant", email: "accounts@billfy.com", status: "active" },
];

export const salaryAuditLogs = [
  { id: "al1", action: "LOGIN", user: "admin", detail: "Successful login", at: "2026-07-17T08:01:00" },
  { id: "al2", action: "PAYROLL_RUN", user: "accountant", detail: "Created July 2026 draft run", at: "2026-07-17T09:12:00" },
  { id: "al3", action: "EMPLOYEE_UPDATE", user: "hr.manager", detail: "Updated EMP-002 phone", at: "2026-07-16T14:22:00" },
];

export const salarySettings = {
  company_name: "Billfy Hospitality",
  currency: "LKR",
  epf_employee_rate: 8,
  epf_employer_rate: 12,
  etf_rate: 3,
  pay_day: 28,
};

const STORE_KEY = "billfy.salary.store.v1";

const defaultStore = () => ({
  departments: salaryDepartments,
  positions: salaryPositions,
  locations: salaryLocations,
  employees: salaryEmployees,
  components: salaryComponents,
  grades: salaryGrades,
  payroll: salaryPayrollRuns,
  attendance: salaryAttendance,
  approvals: salaryApprovals,
  payslips: salaryPayslips,
  users: salaryUsers,
  auditLogs: salaryAuditLogs,
  settings: salarySettings,
});

export function loadSalaryStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultStore();
    return { ...defaultStore(), ...JSON.parse(raw) };
  } catch {
    return defaultStore();
  }
}

export function saveSalaryStore(store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn("[salary] Failed to persist store", e);
  }
}
