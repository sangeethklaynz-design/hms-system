import { useOutletContext } from "react-router";
import { useState } from "react";
import { DataPage } from "./DataPage";
import { fmtSalary } from "../../data/salaryMockData";

export function SalaryComponents() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Salary Components"
      subtitle="Earnings and deduction definitions"
      rows={store.components || []}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Name" },
        { key: "type", label: "Type" },
        { key: "is_taxable", label: "Taxable" },
        { key: "is_active", label: "Status" },
      ]}
      formFields={[
        { name: "code", label: "Code", required: true },
        { name: "name", label: "Name", required: true },
        {
          name: "type",
          label: "Type",
          type: "select",
          options: [
            { value: "earning", label: "Earning" },
            { value: "deduction", label: "Deduction" },
          ],
        },
        {
          name: "is_taxable",
          label: "Taxable",
          type: "select",
          defaultValue: "true",
          options: [
            { value: "true", label: "Yes" },
            { value: "false", label: "No" },
          ],
        },
      ]}
      searchKeys={["code", "name", "type"]}
      createTitle="Add Component"
      editTitle="Edit Component"
      formatCell={(row, key) => {
        if (key === "type") {
          return (
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${
                row.type === "earning"
                  ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                  : "bg-rose-50 text-rose-600 border-rose-100"
              }`}
            >
              {row.type}
            </span>
          );
        }
        if (key === "is_taxable") return row.is_taxable === true || row.is_taxable === "true" ? "Yes" : "No";
        if (key === "is_active") {
          return (
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                row.is_active !== false
                  ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                  : "bg-rose-50 text-rose-600 border-rose-100"
              }`}
            >
              {row.is_active !== false ? "Active" : "Inactive"}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("components", (prev) => [
          {
            id: `c${Date.now()}`,
            is_active: true,
            ...form,
            is_taxable: form.is_taxable === "true" || form.is_taxable === true,
          },
          ...prev,
        ])
      }
      onUpdate={(item) =>
        updateStore("components", (prev) =>
          prev.map((c) =>
            c.id === item.id
              ? { ...item, is_taxable: item.is_taxable === "true" || item.is_taxable === true }
              : c
          )
        )
      }
      onDelete={(item) => updateStore("components", (prev) => prev.filter((c) => c.id !== item.id))}
    />
  );
}

export function SalaryGrades() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Salary Grades"
      subtitle="Pay bands and grade ranges"
      rows={store.grades || []}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Grade" },
        { key: "min_salary", label: "Min Salary" },
        { key: "max_salary", label: "Max Salary" },
        { key: "is_active", label: "Status" },
      ]}
      formFields={[
        { name: "code", label: "Code", required: true },
        { name: "name", label: "Grade Name", required: true },
        { name: "min_salary", label: "Min Salary", type: "number" },
        { name: "max_salary", label: "Max Salary", type: "number" },
      ]}
      searchKeys={["code", "name"]}
      createTitle="Add Grade"
      editTitle="Edit Grade"
      formatCell={(row, key) => {
        if (key === "min_salary" || key === "max_salary") return fmtSalary(row[key]);
        if (key === "is_active") {
          return (
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                row.is_active !== false
                  ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                  : "bg-rose-50 text-rose-600 border-rose-100"
              }`}
            >
              {row.is_active !== false ? "Active" : "Inactive"}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("grades", (prev) => [
          {
            id: `g${Date.now()}`,
            is_active: true,
            ...form,
            min_salary: Number(form.min_salary || 0),
            max_salary: Number(form.max_salary || 0),
          },
          ...prev,
        ])
      }
      onUpdate={(item) =>
        updateStore("grades", (prev) =>
          prev.map((g) =>
            g.id === item.id
              ? {
                  ...item,
                  min_salary: Number(item.min_salary || 0),
                  max_salary: Number(item.max_salary || 0),
                }
              : g
          )
        )
      }
      onDelete={(item) => updateStore("grades", (prev) => prev.filter((g) => g.id !== item.id))}
    />
  );
}

export function UsersPage() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Users"
      subtitle="System user accounts and roles"
      rows={store.users || []}
      columns={[
        { key: "username", label: "Username" },
        { key: "email", label: "Email" },
        { key: "role", label: "Role" },
        { key: "status", label: "Status" },
      ]}
      formFields={[
        { name: "username", label: "Username", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        {
          name: "role",
          label: "Role",
          type: "select",
          options: [
            { value: "admin", label: "Admin" },
            { value: "hr_manager", label: "HR Manager" },
            { value: "accountant", label: "Accountant" },
            { value: "approver", label: "Approver" },
            { value: "employee", label: "Employee" },
          ],
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          defaultValue: "active",
          options: [
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
          ],
        },
      ]}
      searchKeys={["username", "email", "role"]}
      createTitle="Add User"
      editTitle="Edit User"
      formatCell={(row, key) => {
        if (key === "role") {
          return (
            <span className="inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold bg-[#01052a]/5 text-[#01052a] border border-[#01052a]/10 capitalize">
              {String(row.role || "").replace("_", " ")}
            </span>
          );
        }
        if (key === "status") {
          return (
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                row.status === "active"
                  ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                  : "bg-rose-50 text-rose-600 border-rose-100"
              }`}
            >
              {row.status}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) => updateStore("users", (prev) => [{ id: `u${Date.now()}`, ...form }, ...prev])}
      onUpdate={(item) => updateStore("users", (prev) => prev.map((u) => (u.id === item.id ? item : u)))}
      onDelete={(item) => updateStore("users", (prev) => prev.filter((u) => u.id !== item.id))}
    />
  );
}

export function AuditLogs() {
  const { store } = useOutletContext();

  return (
    <DataPage
      title="Audit Logs"
      subtitle="System activity trail"
      rows={store.auditLogs || []}
      columns={[
        { key: "at", label: "When" },
        { key: "user", label: "User" },
        { key: "action", label: "Action" },
        { key: "detail", label: "Detail" },
      ]}
      formFields={[]}
      searchKeys={["user", "action", "detail"]}
      canCreate={false}
      canEdit={false}
      canDelete={false}
      formatCell={(row, key) => {
        if (key === "at") {
          try {
            return new Date(row.at).toLocaleString();
          } catch {
            return row.at;
          }
        }
        if (key === "action") {
          return (
            <span className="inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold bg-gray-100 text-gray-600 border border-gray-200">
              {row.action}
            </span>
          );
        }
        return undefined;
      }}
    />
  );
}

export function MyPayslips() {
  const { store } = useOutletContext();
  return (
    <DataPage
      title="My Payslips"
      subtitle="Your personal payslip history"
      rows={store.payslips || []}
      columns={[
        { key: "period", label: "Period" },
        { key: "gross", label: "Gross" },
        { key: "net", label: "Net" },
        { key: "status", label: "Status" },
      ]}
      formFields={[]}
      canCreate={false}
      canEdit={false}
      canDelete={false}
      formatCell={(row, key) => {
        if (key === "gross" || key === "net") return fmtSalary(row[key]);
        return undefined;
      }}
    />
  );
}

export function MyRequests() {
  const { store, updateStore } = useOutletContext();
  return (
    <DataPage
      title="My Requests"
      subtitle="Submit and track your requests"
      rows={store.approvals || []}
      columns={[
        { key: "type", label: "Type" },
        { key: "submitted", label: "Submitted" },
        { key: "status", label: "Status" },
      ]}
      formFields={[
        { name: "type", label: "Request Type", required: true, placeholder: "e.g. Leave Request" },
        { name: "submitted", label: "Date", type: "date", required: true },
      ]}
      createTitle="New Request"
      canEdit={false}
      searchKeys={["type", "status"]}
      formatCell={(row, key) => {
        if (key === "status") {
          return (
            <span className="inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border uppercase bg-amber-50 text-amber-600 border-amber-100">
              {row.status}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("approvals", (prev) => [
          { id: `ap${Date.now()}`, requester: "Self", status: "pending", ...form },
          ...prev,
        ])
      }
      onDelete={(item) => updateStore("approvals", (prev) => prev.filter((a) => a.id !== item.id))}
    />
  );
}

export function Reports() {
  const { store } = useOutletContext();
  const totalEmployees = store.employees?.length || 0;
  const totalGross = (store.payroll || []).reduce((s, p) => s + (p.total_gross || 0), 0);
  const totalNet = (store.payroll || []).reduce((s, p) => s + (p.total_net || 0), 0);
  const pending = (store.approvals || []).filter((a) => a.status === "pending").length;

  return (
    <div className="p-5 space-y-5">
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm">
        <h2 className="text-gray-900 text-sm font-bold">Reports & Analytics</h2>
        <p className="text-[10px] text-gray-400 font-medium mt-0.5">
          Payroll summaries and workforce overview
        </p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "Employees", value: totalEmployees },
          { label: "Gross Payroll (all runs)", value: fmtSalary(totalGross) },
          { label: "Net Payroll (all runs)", value: fmtSalary(totalNet) },
          { label: "Pending Approvals", value: pending },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{s.label}</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Payroll Run History</h3>
        </div>
        <table className="w-full text-center text-xs">
          <thead>
            <tr className="bg-gray-100/75 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Period</th>
              <th className="py-3 px-4">Employees</th>
              <th className="py-3 px-4">Gross</th>
              <th className="py-3 px-4">Net</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(store.payroll || []).map((run) => (
              <tr key={run.id} className="hover:bg-gray-50/50">
                <td className="py-3.5 px-4 font-semibold text-gray-800">{run.period}</td>
                <td className="py-3.5 px-4">{run.employee_count}</td>
                <td className="py-3.5 px-4">{fmtSalary(run.total_gross)}</td>
                <td className="py-3.5 px-4 font-bold">{fmtSalary(run.total_net)}</td>
                <td className="py-3.5 px-4 capitalize text-gray-500">{run.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { store, updateStore } = useOutletContext();
  const [form, setForm] = useState({ ...store.settings });
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateStore("settings", {
      ...form,
      epf_employee_rate: Number(form.epf_employee_rate),
      epf_employer_rate: Number(form.epf_employer_rate),
      etf_rate: Number(form.etf_rate),
      pay_day: Number(form.pay_day),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-5">
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm max-w-xl mx-auto overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-gray-900 text-sm font-bold">System Settings</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Payroll and company configuration</p>
        </div>
        <form onSubmit={handleSave} className="p-6 space-y-4">
          {[
            { name: "company_name", label: "Company Name", type: "text" },
            { name: "currency", label: "Currency", type: "text" },
            { name: "epf_employee_rate", label: "EPF Employee %", type: "number" },
            { name: "epf_employer_rate", label: "EPF Employer %", type: "number" },
            { name: "etf_rate", label: "ETF %", type: "number" },
            { name: "pay_day", label: "Pay Day (of month)", type: "number" },
          ].map((field) => (
            <div key={field.name}>
              <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">
                {field.label}
              </label>
              <input
                type={field.type}
                value={form[field.name] ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, [field.name]: e.target.value }))}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400"
              />
            </div>
          ))}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#01052a] text-white text-xs font-semibold cursor-pointer hover:bg-[#01052a]/90"
          >
            {saved ? "Saved ✓" : "Save Settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
