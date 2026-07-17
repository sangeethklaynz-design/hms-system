import { useOutletContext } from "react-router";
import { DataPage } from "./DataPage";
import { fmtSalary } from "../../data/salaryMockData";

export function Payroll() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Payroll Runs"
      subtitle="Create and manage payroll processing cycles"
      rows={store.payroll || []}
      columns={[
        { key: "period", label: "Period" },
        { key: "run_date", label: "Run Date" },
        { key: "employee_count", label: "Employees" },
        { key: "total_gross", label: "Gross" },
        { key: "total_net", label: "Net" },
        { key: "status", label: "Status" },
      ]}
      formFields={[
        { name: "period", label: "Period", required: true, placeholder: "e.g. August 2026" },
        { name: "run_date", label: "Run Date", type: "date", required: true },
        { name: "employee_count", label: "Employee Count", type: "number", defaultValue: "0" },
        { name: "total_gross", label: "Total Gross", type: "number", defaultValue: "0" },
        { name: "total_net", label: "Total Net", type: "number", defaultValue: "0" },
        {
          name: "status",
          label: "Status",
          type: "select",
          defaultValue: "draft",
          options: [
            { value: "draft", label: "Draft" },
            { value: "processing", label: "Processing" },
            { value: "completed", label: "Completed" },
          ],
        },
      ]}
      searchKeys={["period", "status"]}
      createTitle="New Payroll Run"
      editTitle="Edit Payroll Run"
      formatCell={(row, key) => {
        if (key === "total_gross" || key === "total_net") return fmtSalary(row[key]);
        if (key === "status") {
          const cls =
            row.status === "completed"
              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
              : row.status === "processing"
                ? "bg-blue-50 text-blue-600 border-blue-100"
                : "bg-amber-50 text-amber-600 border-amber-100";
          return (
            <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border uppercase ${cls}`}>
              {row.status}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("payroll", (prev) => [
          {
            id: `pr${Date.now()}`,
            ...form,
            employee_count: Number(form.employee_count || 0),
            total_gross: Number(form.total_gross || 0),
            total_net: Number(form.total_net || 0),
          },
          ...prev,
        ])
      }
      onUpdate={(item) =>
        updateStore("payroll", (prev) =>
          prev.map((p) =>
            p.id === item.id
              ? {
                  ...item,
                  employee_count: Number(item.employee_count || 0),
                  total_gross: Number(item.total_gross || 0),
                  total_net: Number(item.total_net || 0),
                }
              : p
          )
        )
      }
      onDelete={(item) => updateStore("payroll", (prev) => prev.filter((p) => p.id !== item.id))}
    />
  );
}

export function Attendance() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Attendance"
      subtitle="Daily attendance and leave tracking"
      rows={store.attendance || []}
      columns={[
        { key: "date", label: "Date" },
        { key: "employee_code", label: "Code" },
        { key: "employee_name", label: "Employee" },
        { key: "status", label: "Status" },
        { key: "hours", label: "Hours" },
      ]}
      formFields={[
        { name: "date", label: "Date", type: "date", required: true },
        { name: "employee_code", label: "Employee Code", required: true },
        { name: "employee_name", label: "Employee Name", required: true },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: [
            { value: "present", label: "Present" },
            { value: "absent", label: "Absent" },
            { value: "leave", label: "Leave" },
            { value: "half-day", label: "Half Day" },
          ],
        },
        { name: "hours", label: "Hours", type: "number", defaultValue: "8" },
      ]}
      searchKeys={["employee_code", "employee_name", "status"]}
      createTitle="Add Attendance"
      editTitle="Edit Attendance"
      formatCell={(row, key) => {
        if (key === "status") {
          const cls =
            row.status === "present"
              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
              : row.status === "leave"
                ? "bg-amber-50 text-amber-600 border-amber-100"
                : "bg-rose-50 text-rose-600 border-rose-100";
          return (
            <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${cls}`}>
              {row.status}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("attendance", (prev) => [
          { id: `a${Date.now()}`, ...form, hours: Number(form.hours || 0) },
          ...prev,
        ])
      }
      onUpdate={(item) =>
        updateStore("attendance", (prev) =>
          prev.map((a) => (a.id === item.id ? { ...item, hours: Number(item.hours || 0) } : a))
        )
      }
      onDelete={(item) => updateStore("attendance", (prev) => prev.filter((a) => a.id !== item.id))}
    />
  );
}

export function Approvals() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Approvals"
      subtitle="Review leave, advances, and overtime requests"
      rows={store.approvals || []}
      columns={[
        { key: "type", label: "Type" },
        { key: "requester", label: "Requester" },
        { key: "submitted", label: "Submitted" },
        { key: "status", label: "Status" },
      ]}
      formFields={[
        { name: "type", label: "Request Type", required: true },
        { name: "requester", label: "Requester", required: true },
        { name: "submitted", label: "Submitted Date", type: "date", required: true },
        {
          name: "status",
          label: "Status",
          type: "select",
          defaultValue: "pending",
          options: [
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
          ],
        },
      ]}
      searchKeys={["type", "requester", "status"]}
      createTitle="Add Request"
      editTitle="Update Approval"
      formatCell={(row, key) => {
        if (key === "status") {
          const cls =
            row.status === "approved"
              ? "bg-emerald-50 text-emerald-600 border-emerald-100"
              : row.status === "rejected"
                ? "bg-rose-50 text-rose-600 border-rose-100"
                : "bg-amber-50 text-amber-600 border-amber-100";
          return (
            <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border uppercase ${cls}`}>
              {row.status}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("approvals", (prev) => [{ id: `ap${Date.now()}`, ...form }, ...prev])
      }
      onUpdate={(item) => updateStore("approvals", (prev) => prev.map((a) => (a.id === item.id ? item : a)))}
      onDelete={(item) => updateStore("approvals", (prev) => prev.filter((a) => a.id !== item.id))}
    />
  );
}

export function Payslips() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Payslips"
      subtitle="Generated employee payslips"
      rows={store.payslips || []}
      columns={[
        { key: "period", label: "Period" },
        { key: "employee_code", label: "Code" },
        { key: "employee_name", label: "Employee" },
        { key: "gross", label: "Gross" },
        { key: "net", label: "Net" },
        { key: "status", label: "Status" },
      ]}
      formFields={[
        { name: "period", label: "Period", required: true },
        { name: "employee_code", label: "Employee Code", required: true },
        { name: "employee_name", label: "Employee Name", required: true },
        { name: "gross", label: "Gross", type: "number" },
        { name: "net", label: "Net", type: "number" },
        {
          name: "status",
          label: "Status",
          type: "select",
          defaultValue: "paid",
          options: [
            { value: "draft", label: "Draft" },
            { value: "paid", label: "Paid" },
          ],
        },
      ]}
      searchKeys={["employee_code", "employee_name", "period"]}
      createTitle="Add Payslip"
      editTitle="Edit Payslip"
      formatCell={(row, key) => {
        if (key === "gross" || key === "net") return fmtSalary(row[key]);
        if (key === "status") {
          return (
            <span
              className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border uppercase ${
                row.status === "paid"
                  ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                  : "bg-gray-100 text-gray-600 border-gray-200"
              }`}
            >
              {row.status}
            </span>
          );
        }
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("payslips", (prev) => [
          {
            id: `ps${Date.now()}`,
            ...form,
            gross: Number(form.gross || 0),
            net: Number(form.net || 0),
          },
          ...prev,
        ])
      }
      onUpdate={(item) =>
        updateStore("payslips", (prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...item, gross: Number(item.gross || 0), net: Number(item.net || 0) } : p
          )
        )
      }
      onDelete={(item) => updateStore("payslips", (prev) => prev.filter((p) => p.id !== item.id))}
    />
  );
}
