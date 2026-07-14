import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Settings as SettingsIcon, Store, Printer, Percent, Bell, Shield, Check, X, AlertCircle } from "lucide-react";
import { settingsSchema } from "../../validations/settingsSchema";

const tabs = [
  { id: "general",       label: "General",             icon: Store },
  { id: "tax",           label: "Tax & Billing",        icon: Percent },
  { id: "roles",         label: "Roles & Permissions",  icon: Shield },
  { id: "notifications", label: "Notifications",        icon: Bell },
  { id: "printer",       label: "Printer",              icon: Printer },
];

const rolePermissions = [
  { role: "Admin",         permissions: ["Dashboard","Guests","Rooms","Reservations","Calendar","Housekeeping","Inventory","Billing","Expenses","Employees","Reports","Settings"] },
  { role: "Reception",    permissions: ["Dashboard","Guests","Rooms","Reservations","Calendar","Housekeeping"] },
  { role: "HMSAccountant",permissions: ["Billing","Expenses"] },
  { role: "Housekeeping", permissions: ["Housekeeping"] },
];

const allModules = ["Dashboard","Guests","Rooms","Reservations","Calendar","Housekeeping","Inventory","Billing","Expenses","Employees","Reports","Settings"];

function Toggle({ value, onChange }) {
  return (
    <button onClick={() => onChange(!value)}
      className={`relative w-9 h-5 rounded-full transition-all ${value ? "bg-amber-500" : "bg-gray-200"}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${value ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

const inputCls = "w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-amber-400";
const labelCls = "block text-[10px] text-gray-500 uppercase tracking-wider mb-1";

const rolePermissionsMap = {
  Admin: {
    Dashboard: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Guests: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Rooms: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Reservations: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Calendar: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Housekeeping: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Inventory: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Billing: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Expenses: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Employees: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Reports: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
    Settings: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: true },
  },
  Reception: {
    Dashboard: { Access: true, Create: false, Update: false, View: true, Add: false, Delete: false },
    Guests: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: false },
    Rooms: { Access: true, Create: false, Update: false, View: true, Add: false, Delete: false },
    Reservations: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: false },
    Calendar: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: false },
    Housekeeping: { Access: true, Create: false, Update: true, View: true, Add: false, Delete: false },
    Inventory: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Billing: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Expenses: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Employees: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Reports: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Settings: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
  },
  HMSAccountant: {
    Dashboard: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Guests: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Rooms: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Reservations: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Calendar: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Housekeeping: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Inventory: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Billing: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: false },
    Expenses: { Access: true, Create: true, Update: true, View: true, Add: true, Delete: false },
    Employees: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Reports: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Settings: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
  },
  Housekeeping: {
    Dashboard: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Guests: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Rooms: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Reservations: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Calendar: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Housekeeping: { Access: true, Create: false, Update: true, View: true, Add: false, Delete: false },
    Inventory: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Billing: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Expenses: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Employees: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Reports: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
    Settings: { Access: false, Create: false, Update: false, View: false, Add: false, Delete: false },
  }
};

export function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const [saved, setSaved] = useState(false);
  const [selectedRole, setSelectedRole] = useState("Admin");
  
  const [rolePermissionsState, setRolePermissionsState] = useState(() => {
    const state = {};
    for (const r of ["Admin", "Reception", "HMSAccountant", "Housekeeping"]) {
      state[r] = {};
      for (const mod of allModules) {
        state[r][mod] = {
          Access: rolePermissionsMap[r]?.[mod]?.Access ?? false,
          Create: rolePermissionsMap[r]?.[mod]?.Create ?? false,
          Update: rolePermissionsMap[r]?.[mod]?.Update ?? false,
          View: rolePermissionsMap[r]?.[mod]?.View ?? false,
          Add: rolePermissionsMap[r]?.[mod]?.Add ?? false,
          Delete: rolePermissionsMap[r]?.[mod]?.Delete ?? false,
        };
      }
    }
    return state;
  });

  const handleTogglePermission = (role, moduleName, actionName) => {
    setRolePermissionsState((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [moduleName]: {
          ...prev[role][moduleName],
          [actionName]: !prev[role][moduleName][actionName],
        },
      },
    }));
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      restaurantName: "Billify Kitchen",
      restaurantPhone: "+94 11 234 5678",
      restaurantEmail: "info@billifykitchen.lk",
      restaurantAddress: "No. 15, Galle Road, Colombo 03, Sri Lanka",
      taxRate: 15,
      serviceCharge: 0,
      currency: "LKR",
      openingTime: "11:00",
      closingTime: "23:00",
      maxCover: 50,
      enableLoyalty: false,
      enableReservations: true,
      enableKiosk: false,
    },
  });

  const [tax, setTax] = useState({
    taxRate: "15",
    taxName: "VAT",
    taxInclusive: false,
    enableDiscount: true,
    maxDiscount: "20",
    enableServiceCharge: false,
    serviceChargeRate: "5",
    receiptFooter: "Thank you for dining with us! · Billify",
  });

  const [notifications, setNotifications] = useState({
    newOrder: true, orderReady: true, lowStock: true,
    reservation: true, dailyReport: false, smsAlerts: false, emailReports: true,
  });

  const [printer, setPrinter] = useState({
    printerName: "Epson TM-T88VI",
    paperSize: "80mm",
    autoPrintKOT: true,
    autoPrintBill: false,
    showLogo: true,
    copies: "1",
  });

  const onGeneralSubmit = (data) => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-5 space-y-6 h-full overflow-y-auto bg-gray-50/50">
      
      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">System Settings</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Configure general hotel details, billing, permissions, and alerts</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 shrink-0">
            Active
          </span>
        </div>
      </div>

      <div className="flex gap-4">
        {/* Sidebar */}
        <div className="w-48 shrink-0 space-y-0.5">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold tracking-wide transition-all ${activeTab === id ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
            {/* General */}
            {activeTab === "general" && (
              <form onSubmit={handleSubmit(onGeneralSubmit)}>
                <h2 className="text-gray-800 text-sm mb-5">Restaurant Configuration</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Restaurant Name *</label>
                    <input type="text"
                      {...register("restaurantName")}
                      className={`${inputCls} ${errors.restaurantName ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.restaurantName && <p className="text-[9px] text-red-500 mt-1">{errors.restaurantName.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Phone *</label>
                    <input type="tel"
                      {...register("restaurantPhone")}
                      className={`${inputCls} ${errors.restaurantPhone ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.restaurantPhone && <p className="text-[9px] text-red-500 mt-1">{errors.restaurantPhone.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Email *</label>
                    <input type="email"
                      {...register("restaurantEmail")}
                      className={`${inputCls} ${errors.restaurantEmail ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.restaurantEmail && <p className="text-[9px] text-red-500 mt-1">{errors.restaurantEmail.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Currency *</label>
                    <select {...register("currency")}
                      className={`${inputCls} ${errors.currency ? "border-red-400 focus:border-red-500" : ""}`}>
                      {["LKR","USD","EUR","GBP","INR","AUD"].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.currency && <p className="text-[9px] text-red-500 mt-1">{errors.currency.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Opening Time *</label>
                    <input type="time"
                      {...register("openingTime")}
                      className={`${inputCls} ${errors.openingTime ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.openingTime && <p className="text-[9px] text-red-500 mt-1">{errors.openingTime.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Closing Time *</label>
                    <input type="time"
                      {...register("closingTime")}
                      className={`${inputCls} ${errors.closingTime ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.closingTime && <p className="text-[9px] text-red-500 mt-1">{errors.closingTime.message}</p>}
                  </div>
                  <div className="col-span-full">
                    <label className={labelCls}>Address *</label>
                    <input type="text"
                      {...register("restaurantAddress")}
                      className={`${inputCls} ${errors.restaurantAddress ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.restaurantAddress && <p className="text-[9px] text-red-500 mt-1">{errors.restaurantAddress.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Tax Rate (%) *</label>
                    <input type="number" step="0.01"
                      {...register("taxRate", { valueAsNumber: true })}
                      className={`${inputCls} ${errors.taxRate ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.taxRate && <p className="text-[9px] text-red-500 mt-1">{errors.taxRate.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Service Charge (%) *</label>
                    <input type="number" step="0.01"
                      {...register("serviceCharge", { valueAsNumber: true })}
                      className={`${inputCls} ${errors.serviceCharge ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.serviceCharge && <p className="text-[9px] text-red-500 mt-1">{errors.serviceCharge.message}</p>}
                  </div>
                  <div className="col-span-full sm:col-span-1">
                    <label className={labelCls}>Max Seating Capacity *</label>
                    <input type="number"
                      {...register("maxCover", { valueAsNumber: true })}
                      className={`${inputCls} ${errors.maxCover ? "border-red-400 focus:border-red-500" : ""}`} />
                    {errors.maxCover && <p className="text-[9px] text-red-500 mt-1">{errors.maxCover.message}</p>}
                  </div>
                </div>
                <div className="mt-6 flex justify-end">
                  <button type="submit" disabled={isSubmitting}
                    className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs transition-all ${saved ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/20 disabled:opacity-40"}`}>
                    {saved ? <><Check size={14} />Saved!</> : isSubmitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}

            {/* Tax */}
            {activeTab === "tax" && (
              <div>
                <h2 className="text-gray-800 text-sm mb-5">Tax & Billing Settings</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Tax Name</label>
                      <input value={tax.taxName} onChange={(e) => setTax({ ...tax, taxName: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Tax Rate (%)</label>
                      <input type="number" value={tax.taxRate} onChange={(e) => setTax({ ...tax, taxRate: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  {[
                    { key: "taxInclusive",        label: "Tax Inclusive Pricing",  desc: "Prices already include tax" },
                    { key: "enableDiscount",       label: "Enable Discounts",       desc: "Allow percentage discounts on bills" },
                    { key: "enableServiceCharge",  label: "Service Charge",         desc: "Add service charge to bills" },
                  ].map(({ key, label, desc }) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div>
                        <p className="text-xs text-gray-800">{label}</p>
                        <p className="text-[10px] text-gray-400">{desc}</p>
                      </div>
                      <Toggle value={tax[key]} onChange={(v) => setTax({ ...tax, [key]: v })} />
                    </div>
                  ))}
                  {tax.enableDiscount && (
                    <div>
                      <label className={labelCls}>Max Discount (%)</label>
                      <input type="number" value={tax.maxDiscount} onChange={(e) => setTax({ ...tax, maxDiscount: e.target.value })} className="w-48 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-amber-400" />
                    </div>
                  )}
                  <div>
                    <label className={labelCls}>Receipt Footer Message</label>
                    <textarea value={tax.receiptFooter} onChange={(e) => setTax({ ...tax, receiptFooter: e.target.value })} rows={2}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none resize-none focus:border-amber-400" />
                  </div>
                </div>
              </div>
            )}

            {/* Roles */}
            {activeTab === "roles" && (
              <div>
                <div className="flex items-center justify-between mb-5 border-b border-gray-150 pb-3">
                  <div>
                    <h2 className="text-gray-800 text-sm font-semibold">Roles & Module Access</h2>
                    <p className="text-[10px] text-gray-400 mt-0.5">Define granular access, check or uncheck individual permission attributes for a selected role</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-semibold">Select Role:</span>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="text-xs border border-gray-250 bg-gray-50 rounded-xl px-3 py-1.5 outline-none font-semibold text-gray-700 focus:bg-white focus:border-amber-400 cursor-pointer"
                    >
                      <option value="Admin">Administrator</option>
                      <option value="Reception">Reception Staff</option>
                      <option value="HMSAccountant">Hotel Accountant</option>
                      <option value="Housekeeping">Housekeeping Staff</option>
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                        <th className="text-left py-3 px-4 w-40 uppercase tracking-wider">Module</th>
                        {["access", "create", "update", "view", "add", "delete"].map((act) => (
                          <th key={act} className="text-center py-3 px-4 whitespace-nowrap uppercase tracking-wider w-24">{act}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-gray-700 font-medium">
                      {allModules.map((mod) => {
                        const modulePerms = rolePermissionsState[selectedRole]?.[mod] || {
                          Access: false, Create: false, Update: false, View: false, Add: false, Delete: false
                        };
                        return (
                          <tr key={mod} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3.5 px-4 text-left text-xs font-bold text-gray-900">{mod}</td>
                            {["Access", "Create", "Update", "View", "Add", "Delete"].map((act) => {
                              const checked = !!modulePerms[act];
                              return (
                                <td key={act} className="py-3.5 px-4 text-center">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleTogglePermission(selectedRole, mod, act)}
                                    className="w-4.5 h-4.5 rounded-lg border-gray-200 text-amber-500 focus:ring-amber-400/40 cursor-pointer transition-all"
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Notifications */}
            {activeTab === "notifications" && (
              <div>
                <h2 className="text-gray-800 text-sm mb-5">Notification Preferences</h2>
                <div className="space-y-3">
                  {[
                    { key: "newOrder",    label: "New Order Alert",        desc: "Notify when a new order is placed" },
                    { key: "orderReady",  label: "Order Ready Alert",      desc: "Notify when kitchen marks order ready" },
                    { key: "lowStock",    label: "Low Stock Warning",      desc: "Alert when inventory falls below minimum" },
                    { key: "reservation", label: "New Reservation",        desc: "Notify when a reservation is made" },
                    { key: "dailyReport", label: "Daily Summary Report",   desc: "Send end-of-day revenue summary" },
                    { key: "smsAlerts",   label: "SMS Alerts",             desc: "Send alerts via SMS" },
                    { key: "emailReports",label: "Email Reports",          desc: "Receive weekly reports via email" },
                  ].map(({ key, label, desc }) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div>
                        <p className="text-xs text-gray-800">{label}</p>
                        <p className="text-[10px] text-gray-400">{desc}</p>
                      </div>
                      <Toggle value={notifications[key]}
                        onChange={(v) => setNotifications({ ...notifications, [key]: v })} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Printer */}
            {activeTab === "printer" && (
              <div>
                <h2 className="text-gray-800 text-sm mb-5">Printer Configuration</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Printer Name / IP</label>
                    <input value={printer.printerName} onChange={(e) => setPrinter({ ...printer, printerName: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Paper Size</label>
                    <select value={printer.paperSize} onChange={(e) => setPrinter({ ...printer, paperSize: e.target.value })} className={inputCls}>
                      {["58mm","80mm","A4"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Print Copies</label>
                    <select value={printer.copies} onChange={(e) => setPrinter({ ...printer, copies: e.target.value })} className={inputCls}>
                      {["1","2","3"].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    { key: "autoPrintKOT",  label: "Auto-print KOT",         desc: "Automatically print kitchen ticket on new order" },
                    { key: "autoPrintBill", label: "Auto-print Bill",         desc: "Automatically print bill when order is served" },
                    { key: "showLogo",      label: "Show Logo on Receipt",    desc: "Print restaurant logo on receipts" },
                  ].map(({ key, label, desc }) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div>
                        <p className="text-xs text-gray-800">{label}</p>
                        <p className="text-[10px] text-gray-400">{desc}</p>
                      </div>
                      <Toggle value={printer[key]}
                        onChange={(v) => setPrinter({ ...printer, [key]: v })} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Save button */}
            {activeTab !== "general" && (
              <div className="mt-6 flex justify-end">
                <button onClick={() => {
                  setSaved(true);
                  setTimeout(() => setSaved(false), 2000);
                }}
                  className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs transition-all ${saved ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/20"}`}>
                  {saved ? <><Check size={14} />Saved!</> : "Save Changes"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}