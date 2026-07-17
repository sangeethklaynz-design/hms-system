import { useState } from "react";
import { useOutletContext } from "react-router";
import { 
  Receipt, CheckCircle2, Clock, CreditCard, Banknote, Landmark, Search, X, Percent, ChevronDown, Eye, Edit2, Trash2, Plus, AlertTriangle
} from "lucide-react";
import { fmtCurrency } from "../data/mockData";
import { DateFilter } from "./DateFilter";
import { ActionMenu } from "./ActionMenu";

const paymentIcons = { card: CreditCard, cash: Banknote, bank: Landmark };
const paymentLabels = { card: "Card", cash: "Cash", bank: "Bank Transfer" };

const statusConfig = {
  paid:    { label: "Paid",    color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
  unpaid:  { label: "Unpaid",  color: "text-rose-600",     bg: "bg-rose-50",     border: "border-rose-200" },
};

export function Billing() {
  const { invoiceList, setInvoiceList, triggerToast } = useOutletContext();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  
  // Modals state
  const [viewInvoice, setViewInvoice] = useState(null);
  const [editInvoice, setEditInvoice] = useState(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);

  // Edit Form state
  const [editCustomerName, setEditCustomerName] = useState("");
  const [editRoomName, setEditRoomName] = useState("");
  const [editBookingId, setEditBookingId] = useState("");
  const [editPayState, setEditPayState] = useState("unpaid");
  const [editDiscount, setEditDiscount] = useState(0);
  const [editItems, setEditItems] = useState([]);

  const filteredInvoices = invoiceList.filter((inv) => {
    const matchStatus = filter === "all" || inv.paymentStatus === filter;
    const matchSearch = 
      inv.id.toLowerCase().includes(search.toLowerCase()) || 
      (inv.customerName ?? "").toLowerCase().includes(search.toLowerCase()) || 
      (inv.roomName ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (inv.bookedBy ?? "").toLowerCase().includes(search.toLowerCase());
    
    let matchDate = true;
    if (filterDate) {
      const invDate = new Date(inv.createdAt);
      const filterD = new Date(filterDate);
      matchDate = invDate.getFullYear() === filterD.getFullYear() &&
                  invDate.getMonth() === filterD.getMonth() &&
                  invDate.getDate() === filterD.getDate();
    }
    return matchStatus && matchSearch && matchDate;
  });

  const totalRevenue = invoiceList.filter((i) => i.paymentStatus === "paid").reduce((s, i) => s + i.total, 0);
  const unpaidAmt = invoiceList.filter((i) => i.paymentStatus === "unpaid").reduce((s, i) => s + i.total, 0);

  // Edit Trigger
  const handleOpenEdit = (inv) => {
    setEditInvoice(inv);
    setEditCustomerName(inv.customerName);
    setEditRoomName(inv.roomName || "");
    setEditBookingId(inv.bookingId || "");
    setEditPayState(inv.paymentStatus === "unpaid" ? "unpaid" : inv.paymentMethod);
    setEditDiscount(inv.discount || 0);
    setEditItems(inv.items.map(item => ({ ...item })));
    setViewInvoice(null); // close details modal
  };

  // Add Item to Edit Invoice Form
  const addEditItem = () => {
    setEditItems([...editItems, { name: "", qty: 1, price: 0 }]);
  };

  // Update Item in Edit Invoice Form
  const updateEditItem = (index, field, value) => {
    const updated = [...editItems];
    updated[index][field] = field === "name" ? value : Number(value);
    setEditItems(updated);
  };

  // Remove Item in Edit Invoice Form
  const removeEditItem = (index) => {
    setEditItems(editItems.filter((_, i) => i !== index));
  };

  // Save Edit Changes
  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editInvoice) return;

    const subtotal = editItems.reduce((sum, item) => sum + item.qty * item.price, 0);
    const tax = Math.round(subtotal * 0.15);
    const total = subtotal + tax - editDiscount;

    setInvoiceList(prev => prev.map(inv => {
      if (inv.id === editInvoice.id) {
        return {
          ...inv,
          customerName: editCustomerName,
          roomName: editRoomName,
          bookingId: editBookingId,
          paymentStatus: editPayState === "unpaid" ? "unpaid" : "paid",
          paymentMethod: editPayState === "unpaid" ? undefined : editPayState,
          paidAt: editPayState === "unpaid" ? undefined : (inv.paidAt || new Date().toISOString()),
          items: editItems,
          subtotal,
          tax,
          discount: editDiscount,
          total
        };
      }
      return inv;
    }));

    triggerToast("booking", "Invoice Updated", `Bill ${editInvoice.id} details saved successfully.`);
    setEditInvoice(null);
  };

  // Delete Action
  const handleDeleteInvoice = (inv) => {
    setInvoiceToDelete(inv);
    setViewInvoice(null);
  };

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto w-full">
      
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Total Sales (Paid)", value: fmtCurrency(totalRevenue), valColor: "text-gray-800" },
          { label: "Outstanding (Unpaid)", value: fmtCurrency(unpaidAmt), valColor: "text-rose-500" },
          { label: "Total Invoices", value: invoiceList.length, valColor: "text-gray-800" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
            <div>
              <p className={`text-base font-semibold ${s.valColor}`}>{s.value}</p>
              <p className="text-[10px] text-gray-400">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Sales & Billings</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Monitor payouts, track checkout bills, and view details</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar inside view */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input 
              type="text" 
              placeholder="Search bill number or guest..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-56 shadow-sm transition-all"
            />
          </div>

          {/* Payment Status Dropdown */}
          <div className="relative">
            <select 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>

          {/* Date Filter */}
          <DateFilter value={filterDate} onChange={setFilterDate} />
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Invoice No</th>
                <th className="py-3 px-4 text-center">Booking ID</th>
                <th className="py-3 px-4 text-center">Guest Name</th>
                <th className="py-3 px-4 text-center">Room</th>
                <th className="py-3 px-4 text-center">Booked By</th>
                <th className="py-3 px-4 text-center">Total Amount</th>
                <th className="py-3 px-4 text-center">Date</th>
                <th className="py-3 px-4 text-center">Payment Method</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-gray-400 font-semibold">No invoices found</td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  let badgeStyle = "text-rose-600 bg-rose-50 border-rose-200";
                  let badgeLabel = "Unpaid";
                  
                  if (inv.paymentStatus === "paid") {
                    badgeStyle = "text-emerald-600 bg-emerald-50 border-emerald-200";
                    badgeLabel = paymentLabels[inv.paymentMethod] || "Paid";
                  }

                  return (
                    <tr 
                      key={inv.id} 
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{inv.id}</td>
                      <td className="py-3.5 px-4 text-gray-400 text-center">{inv.bookingId || "—"}</td>
                      <td className="py-3.5 px-4 text-center">{inv.customerName}</td>
                      <td className="py-3.5 px-4 font-bold text-gray-800 text-center">{inv.roomName || "—"}</td>
                      <td className="py-3.5 px-4 text-gray-600 text-center">{inv.bookedBy || "—"}</td>
                      <td className="py-3.5 px-4 font-bold text-center">{fmtCurrency(inv.total)}</td>
                      <td className="py-3.5 px-4 text-gray-400 text-center">{new Date(inv.createdAt).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border ${badgeStyle}`}>
                          {badgeLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <ActionMenu
                          open={activeMenuId === inv.id}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setMenuPosition({
                              top: rect.top + rect.height / 2,
                              left: rect.left,
                            });
                            setActiveMenuId(activeMenuId === inv.id ? null : inv.id);
                          }}
                          onView={() => setViewInvoice(inv)}
                          onEdit={() => handleOpenEdit(inv)}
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
      {/* Invoice Details / Bill Breakdown Modal Overlay */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setViewInvoice(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up pb-5">
            {/* Header X Close Button */}
            <button 
              onClick={() => setViewInvoice(null)} 
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 overflow-y-auto space-y-5 flex-1 pb-4">
{/* Title & Subtitle */}
              <div className="text-center">
                <h3 className="text-gray-900 text-base sm:text-lg font-bold tracking-tight">Invoice Bill Breakdown</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">Invoice No: {viewInvoice.id}</p>
              </div>

              {/* Guest & Room Grid */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs font-semibold">
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Guest Name</p>
                  <p className="text-gray-900 mt-1 font-bold">{viewInvoice.customerName}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Room Assignment</p>
                  <p className="text-blue-600 mt-1 font-bold">{viewInvoice.roomName || "—"}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Booking ID</p>
                  <p className="text-gray-700 mt-1 font-sans font-bold">{viewInvoice.bookingId || "—"}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Invoice Date</p>
                  <p className="text-gray-700 mt-1 font-sans font-bold">{new Date(viewInvoice.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5 col-span-2">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Booked By</p>
                  <p className="text-gray-700 mt-1 font-bold">{viewInvoice.bookedBy || "—"}</p>
                </div>
              </div>

              {/* Items Breakdown list */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-gray-450 font-bold uppercase tracking-wider block">Charged Items</span>
                <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-3 max-h-52 overflow-y-auto">
                  {viewInvoice.items.map((item, i) => (
                    <div key={i} className="flex justify-between items-center text-xs text-gray-600 font-medium">
                      <span>
                        {item.name} <span className="text-[10px] text-gray-400 ml-1 font-sans font-semibold">x{item.qty}</span>
                      </span>
                      <span className="font-sans font-semibold text-gray-850">{fmtCurrency(item.qty * item.price)}</span>
                    </div>
                  ))}

                  <div className="border-t border-gray-50 pt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between text-gray-400 font-semibold">
                      <span>Subtotal</span>
                      <span className="font-sans font-medium">{fmtCurrency(viewInvoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-gray-400 font-semibold">
                      <span>Service Tax (15%)</span>
                      <span className="font-sans font-medium">{fmtCurrency(viewInvoice.tax)}</span>
                    </div>
                    {viewInvoice.discount > 0 && (
                      <div className="flex justify-between text-rose-500 font-semibold">
                        <span>Discount Applied</span>
                        <span className="font-sans font-medium">-{fmtCurrency(viewInvoice.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-dashed border-gray-100 text-sm">
                      <span>Total Amount</span>
                      <span className="font-sans text-gray-900">{fmtCurrency(viewInvoice.total)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setViewInvoice(null)}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/10 cursor-pointer text-center"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Invoice Modal Overlay */}
      {editInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setEditInvoice(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up pb-5">
            {/* Header X Close Button */}
            <button 
              onClick={() => setEditInvoice(null)} 
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 overflow-y-auto space-y-4 flex-1 pb-4">
{/* Title & Subtitle */}
              <div className="text-center">
                <h3 className="text-gray-900 text-base sm:text-lg font-bold tracking-tight">Edit Invoice</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">Invoice ID: {editInvoice.id}</p>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Guest Name</label>
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Assignment</label>
                  <input
                    type="text"
                    value={editRoomName}
                    onChange={(e) => setEditRoomName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Booking ID</label>
                  <input
                    type="text"
                    value={editBookingId}
                    onChange={(e) => setEditBookingId(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-sans font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Payment Method</label>
                  <select
                    value={editPayState}
                    onChange={(e) => setEditPayState(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                  >
                    <option value="unpaid">Unpaid</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="bank">Bank Transfer</option>
                  </select>
                </div>
              </div>

              {/* Items Sub-form */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Charged Items</label>
                  <button
                    type="button"
                    onClick={addEditItem}
                    className="text-[10px] text-blue-500 hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus size={10} /> Add Item
                  </button>
                </div>
                
                <div className="max-h-36 overflow-y-auto space-y-2 pr-1 border border-gray-100 rounded-2xl p-2 bg-gray-50/30">
                  {editItems.map((item, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateEditItem(index, "name", e.target.value)}
                        placeholder="Description (e.g. Laundry service)"
                        className="flex-1 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs text-gray-800 outline-none focus:border-amber-400 font-semibold"
                        required
                      />
                      <input
                        type="number"
                        value={item.qty}
                        onChange={(e) => updateEditItem(index, "qty", e.target.value)}
                        placeholder="Qty"
                        className="w-12 bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs text-gray-800 outline-none focus:border-amber-400 text-center font-sans"
                        min="1"
                        required
                      />
                      <input
                        type="number"
                        value={item.price}
                        onChange={(e) => updateEditItem(index, "price", e.target.value)}
                        placeholder="Price"
                        className="w-20 bg-white border border-gray-200 rounded-xl px-2 py-1.5 text-xs text-gray-800 outline-none focus:border-amber-400 font-sans"
                        min="0"
                        required
                      />
                      {editItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeEditItem(index)}
                          className="text-red-400 hover:text-red-600 transition-colors p-1"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Discount Amount (LKR)</label>
                <input
                  type="number"
                  value={editDiscount}
                  onChange={(e) => setEditDiscount(Number(e.target.value))}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 font-sans font-semibold"
                  min="0"
                />
              </div>

              <div className="border-t border-gray-50 pt-4 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setEditInvoice(null)}
                  className="px-5 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-purple-600/10 transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Warning Confirmation Modal */}
      {invoiceToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setInvoiceToDelete(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm flex flex-col overflow-hidden text-gray-700 animate-slide-up pb-5">
            {/* Header X Close Button */}
            <button 
              onClick={() => setInvoiceToDelete(null)} 
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 text-center space-y-4 flex-1 pb-4">
              {/* Header Icon Block */}
              <div className="w-14 h-14 rounded-2xl bg-red-50/70 border border-red-100/30 flex items-center justify-center mx-auto mb-3 shadow-inner text-red-500">
                <AlertTriangle size={22} />
              </div>

              {/* Title & Subtitle */}
              <div>
                <h3 className="text-gray-900 text-base sm:text-lg font-bold tracking-tight">Delete Invoice</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">Warning Action Confirmation</p>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                Are you sure you want to delete invoice <span className="font-bold text-gray-900">{invoiceToDelete.id}</span>? 
                This will permanently remove the invoice and details from active records. This action cannot be undone.
              </p>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setInvoiceToDelete(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-xs font-bold transition-all cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setInvoiceList(prev => prev.filter(i => i.id !== invoiceToDelete.id));
                    triggerToast("booking", "Invoice Deleted", `Bill ${invoiceToDelete.id} has been deleted.`);
                    setInvoiceToDelete(null);
                  }}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-red-500/10 cursor-pointer text-center"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
