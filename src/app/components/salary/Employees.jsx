import { useOutletContext } from "react-router";
import { DataPage } from "./DataPage";
import { fmtSalary } from "../../data/salaryMockData";

const columns = [
  { key: "employee_code", label: "Code" },
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "department", label: "Department" },
  { key: "position", label: "Position" },
  { key: "status", label: "Status" },
  { key: "employment_type", label: "Type" },
  { key: "basic_salary", label: "Basic Salary" },
];

export function Employees() {
  const { store, updateStore } = useOutletContext();
  const deptMap = Object.fromEntries((store.departments || []).map((d) => [d.id, d.name]));
  const posMap = Object.fromEntries((store.positions || []).map((p) => [p.id, p.title]));

  const formFields = [
    { name: "employee_code", label: "Employee Code", required: true, placeholder: "EMP-001" },
    { name: "first_name", label: "First Name", required: true },
    { name: "last_name", label: "Last Name", required: true },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "nic", label: "NIC Number" },
    {
      name: "gender",
      label: "Gender",
      type: "select",
      options: [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "other", label: "Other" },
      ],
    },
    { name: "hire_date", label: "Hire Date", type: "date", required: true },
    {
      name: "employment_type",
      label: "Employment Type",
      type: "select",
      options: [
        { value: "permanent", label: "Permanent" },
        { value: "contract", label: "Contract" },
        { value: "probation", label: "Probation" },
        { value: "intern", label: "Intern" },
      ],
    },
    {
      name: "department_id",
      label: "Department",
      type: "select",
      options: (store.departments || []).map((d) => ({ value: d.id, label: d.name })),
    },
    {
      name: "position_id",
      label: "Position",
      type: "select",
      options: (store.positions || []).map((p) => ({ value: p.id, label: p.title })),
    },
    { name: "basic_salary", label: "Basic Salary (LKR)", type: "number", placeholder: "0.00" },
  ];

  return (
    <DataPage
      title="Employees"
      subtitle="Manage employee records and profiles"
      rows={store.employees || []}
      columns={columns}
      formFields={formFields}
      searchKeys={["employee_code", "first_name", "last_name", "email", "nic"]}
      createTitle="Add Employee"
      editTitle="Edit Employee"
      formatCell={(row, key) => {
        if (key === "name") return `${row.first_name || ""} ${row.last_name || ""}`.trim();
        if (key === "department") return deptMap[row.department_id] || "—";
        if (key === "position") return posMap[row.position_id] || "—";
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
        if (key === "employment_type") {
          return (
            <span className="inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold bg-blue-50 text-blue-600 border border-blue-100 capitalize">
              {row.employment_type || "—"}
            </span>
          );
        }
        if (key === "basic_salary") return fmtSalary(row.basic_salary);
        return undefined;
      }}
      onCreate={(form) =>
        updateStore("employees", (prev) => [
          {
            id: `e${Date.now()}`,
            status: "active",
            ...form,
            basic_salary: Number(form.basic_salary || 0),
          },
          ...prev,
        ])
      }
      onUpdate={(item) =>
        updateStore("employees", (prev) =>
          prev.map((e) =>
            e.id === item.id ? { ...item, basic_salary: Number(item.basic_salary || 0) } : e
          )
        )
      }
      onDelete={(item) => updateStore("employees", (prev) => prev.filter((e) => e.id !== item.id))}
    />
  );
}
