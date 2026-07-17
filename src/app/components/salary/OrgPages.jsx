import { useOutletContext } from "react-router";
import { DataPage } from "./DataPage";

export function Departments() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Departments"
      subtitle="Organizational department management"
      rows={store.departments || []}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Department Name" },
        { key: "description", label: "Description" },
        { key: "is_active", label: "Status" },
      ]}
      formFields={[
        { name: "code", label: "Department Code", required: true, placeholder: "e.g. HR" },
        { name: "name", label: "Department Name", required: true },
        { name: "description", label: "Description", type: "textarea" },
      ]}
      searchKeys={["code", "name"]}
      createTitle="Add Department"
      editTitle="Edit Department"
      formatCell={(row, key) => {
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
        updateStore("departments", (prev) => [{ id: `d${Date.now()}`, is_active: true, ...form }, ...prev])
      }
      onUpdate={(item) => updateStore("departments", (prev) => prev.map((d) => (d.id === item.id ? item : d)))}
      onDelete={(item) => updateStore("departments", (prev) => prev.filter((d) => d.id !== item.id))}
    />
  );
}

export function Positions() {
  const { store, updateStore } = useOutletContext();
  const deptMap = Object.fromEntries((store.departments || []).map((d) => [d.id, d.name]));

  return (
    <DataPage
      title="Positions"
      subtitle="Job titles and role definitions"
      rows={store.positions || []}
      columns={[
        { key: "code", label: "Code" },
        { key: "title", label: "Title" },
        { key: "department", label: "Department" },
        { key: "is_active", label: "Status" },
      ]}
      formFields={[
        { name: "code", label: "Position Code", required: true },
        { name: "title", label: "Title", required: true },
        {
          name: "department_id",
          label: "Department",
          type: "select",
          options: (store.departments || []).map((d) => ({ value: d.id, label: d.name })),
        },
      ]}
      searchKeys={["code", "title"]}
      createTitle="Add Position"
      editTitle="Edit Position"
      formatCell={(row, key) => {
        if (key === "department") return deptMap[row.department_id] || "—";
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
        updateStore("positions", (prev) => [{ id: `p${Date.now()}`, is_active: true, ...form }, ...prev])
      }
      onUpdate={(item) => updateStore("positions", (prev) => prev.map((p) => (p.id === item.id ? item : p)))}
      onDelete={(item) => updateStore("positions", (prev) => prev.filter((p) => p.id !== item.id))}
    />
  );
}

export function Locations() {
  const { store, updateStore } = useOutletContext();

  return (
    <DataPage
      title="Locations"
      subtitle="Work sites and branches"
      rows={store.locations || []}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Location" },
        { key: "address", label: "Address" },
        { key: "is_active", label: "Status" },
      ]}
      formFields={[
        { name: "code", label: "Location Code", required: true },
        { name: "name", label: "Name", required: true },
        { name: "address", label: "Address", type: "textarea" },
      ]}
      searchKeys={["code", "name", "address"]}
      createTitle="Add Location"
      editTitle="Edit Location"
      formatCell={(row, key) => {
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
        updateStore("locations", (prev) => [{ id: `l${Date.now()}`, is_active: true, ...form }, ...prev])
      }
      onUpdate={(item) => updateStore("locations", (prev) => prev.map((l) => (l.id === item.id ? item : l)))}
      onDelete={(item) => updateStore("locations", (prev) => prev.filter((l) => l.id !== item.id))}
    />
  );
}
