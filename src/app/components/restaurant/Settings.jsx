import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Settings as SettingsIcon, Store, Printer, Percent, Bell, Shield, Check, X, AlertCircle } from "lucide-react";
import { settingsSchema } from "../../../validations/settingsSchema";

const tabs = [
  { id: "general",       label: "General",             icon: Store },
  { id: "tax",           label: "Tax & Billing",        icon: Percent },
  { id: "roles",         label: "Roles & Permissions",  icon: Shield },
  { id: "notifications", label: "Notifications",        icon: Bell },
  { id: "printer",       label: "Printer",              icon: Printer },
];

const rolePermissions = [
  { role: "Admin",        permissions: ["Dashboard","Orders","Kitchen","Tables","Menu","Billing","Inventory","Expenses","Employees","Reports","Reservations","Settings"] },
  { role: "Cashier",      permissions: ["Dashboard","Orders","Billing","Reservations"] },
  { role: "Waiter",       permissions: ["Orders","Kitchen","Tables"] },
  { role: "Chef",         permissions: ["Kitchen","Inventory"] },
  { role: "Accountant",   permissions: ["Dashboard","Billing","Expenses","Reports"] },
];

const allModules = ["Dashboard","Orders","Kitchen","Tables","Menu","Billing","Inventory","Expenses","Employees","Reports","Reservations","Settings"];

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

export function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const [saved, setSaved] = useState(false);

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

      {/* Header bar — matches HMS Settings */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">System Settings</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Configure restaurant details, billing, permissions, and alerts</p>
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
                <h2 className="text-gray-800 text-sm mb-5">Roles & Module Access</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left text-[10px] text-gray-400 px-3 py-2 w-32 uppercase tracking-wider">Module</th>
                        {rolePermissions.map((r) => (
                          <th key={r.role} className="text-center text-[10px] text-gray-400 px-2 py-2 whitespace-nowrap uppercase tracking-wider">{r.role}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {allModules.map((mod) => (
                        <tr key={mod} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="px-3 py-2 text-xs text-gray-600">{mod}</td>
                          {rolePermissions.map((r) => (
                            <td key={r.role} className="px-2 py-2 text-center">
                              {r.permissions.includes(mod)
                                ? <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200"><Check size={10} /></span>
                                : <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-100 text-gray-300"><X size={10} /></span>
                              }
                            </td>
                          ))}
                        </tr>
                      ))}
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
