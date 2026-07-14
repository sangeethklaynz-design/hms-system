import { useState } from "react";
import { useOutletContext } from "react-router";
import { Search, Users, Phone, Mail, Bed, Calendar, ChevronDown, CheckCircle2, Clock, Eye, Plus, X, Edit2, Trash2, AlertTriangle } from "lucide-react";

const ADD_ONS = [
  { id: "toiletries", label: "Extra Toiletries Kit", invName: "Hotel Toiletries Kit", defaultPrice: 600 },
  { id: "pillow", label: "Extra Pillow", invName: "Pillow Covers", defaultPrice: 800 },
  { id: "drink", label: "Mini-bar Soft Drink", invName: "Mini-bar Soft Drinks", defaultPrice: 250 },
  { id: "slippers", label: "Extra Slippers", invName: "Hotel Slippers (Pairs)", defaultPrice: 400 }
];

export function Guests() {
  const { 
    reservationsList = [], 
    setReservationsList,
    inventoryList = [], 
    setInventoryList, 
    invoiceList = [], 
    setInvoiceList, 
    triggerToast 
  } = useOutletContext();
  
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modal states
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [addOnGuest, setAddOnGuest] = useState(null);
  const [selectedAddOn, setSelectedAddOn] = useState("toiletries");
  const [addOnQty, setAddOnQty] = useState(1);
  const [guestToDelete, setGuestToDelete] = useState(null);

  // Edit states
  const [editGuest, setEditGuest] = useState(null);
  const [editGuestName, setEditGuestName] = useState("");
  const [editGuestPhone, setEditGuestPhone] = useState("");
  const [editGuestEmail, setEditGuestEmail] = useState("");
  const [editGuestRoom, setEditGuestRoom] = useState("");
  const [editGuestDuration, setEditGuestDuration] = useState(1);
  const [editGuestRequest, setEditGuestRequest] = useState("");
  const [editGuestStatus, setEditGuestStatus] = useState("Confirmed");

  const handleOpenEditGuest = (guest) => {
    setEditGuest(guest);
    setEditGuestName(guest.guestName);
    setEditGuestPhone(guest.phone || "");
    setEditGuestEmail(guest.email || "");
    setEditGuestRoom(guest.room || "");
    setEditGuestDuration(guest.duration || 1);
    setEditGuestRequest(guest.request || "");
    setEditGuestStatus(guest.status || "Confirmed");
    setSelectedGuest(null);
  };

  const handleSaveEditGuest = (e) => {
    e.preventDefault();
    if (!editGuest) return;

    setReservationsList(prev => prev.map(res => {
      if (res.id === editGuest.id) {
        return {
          ...res,
          guestName: editGuestName,
          phone: editGuestPhone,
          email: editGuestEmail,
          room: editGuestRoom,
          duration: Number(editGuestDuration),
          request: editGuestRequest,
          status: editGuestStatus
        };
      }
      return res;
    }));

    triggerToast("booking", "Guest Profile Saved", `Updated details for guest ${editGuestName}`);
    setEditGuest(null);
  };

  const handleDeleteGuest = (guest) => {
    setGuestToDelete(guest);
    setSelectedGuest(null);
  };

  // Calculate unique metrics
  const totalGuestsCount = new Set(reservationsList.map(r => r.guestName)).size;
  const stayingInCount = reservationsList.filter(r => r.status === "In Progress").length;
  const reservedCount = reservationsList.filter(r => r.status === "Confirmed" || r.status === "Pending").length;

  const filtered = reservationsList.filter((res) => {
    let mappedStatus = "Reserved";
    if (res.status === "In Progress") mappedStatus = "Staying In";
    else if (res.status === "Cancelled") mappedStatus = "Cancelled";

    const matchStatus = statusFilter === "All" || mappedStatus === statusFilter;
    const matchSearch = 
      res.guestName.toLowerCase().includes(search.toLowerCase()) ||
      res.room.toLowerCase().includes(search.toLowerCase()) ||
      res.bookingId.toLowerCase().includes(search.toLowerCase());
      
    return matchStatus && matchSearch;
  });

  const getInitials = (name) => {
    if (!name) return "G";
    const parts = name.split(" ");
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getAddOnDetails = (addOnId) => {
    const config = ADD_ONS.find(a => a.id === addOnId) || ADD_ONS[0];
    const invItem = inventoryList.find(i => i.name === config.invName);
    const unitPrice = invItem ? (invItem.sellingPrice || invItem.costPerUnit * 1.5) : config.defaultPrice;
    return {
      name: config.label,
      invName: config.invName,
      price: Math.round(unitPrice),
      stock: invItem ? invItem.currentStock : 999
    };
  };

  const handleAddOnSubmit = (e) => {
    e.preventDefault();
    if (!addOnGuest) return;

    const details = getAddOnDetails(selectedAddOn);
    const qty = parseInt(addOnQty);
    if (isNaN(qty) || qty <= 0) return;

    // 1. Deduct stock in inventoryList
    const invItem = inventoryList.find(i => i.name === details.invName);
    if (invItem) {
      if (invItem.currentStock < qty) {
        alert(`Insufficient stock. Only ${invItem.currentStock} units available.`);
        return;
      }
      setInventoryList((prev) => prev.map((i) => {
        if (i.id === invItem.id) {
          return { ...i, currentStock: Math.max(0, i.currentStock - qty) };
        }
        return i;
      }));
    }

    // 2. Find/Update/Create Invoice
    const targetBookingId = addOnGuest.bookingId;
    const existingInvoice = invoiceList.find(inv => inv.bookingId === targetBookingId);

    if (existingInvoice) {
      setInvoiceList((prev) => prev.map((inv) => {
        if (inv.id === existingInvoice.id) {
          let itemExists = false;
          const updatedItems = inv.items.map((item) => {
            if (item.name === details.name) {
              itemExists = true;
              return { ...item, qty: item.qty + qty };
            }
            return item;
          });

          if (!itemExists) {
            updatedItems.push({ name: details.name, qty, price: details.price });
          }

          const subtotal = updatedItems.reduce((sum, it) => sum + it.qty * it.price, 0);
          const tax = Math.round(subtotal * 0.15);
          const total = subtotal + tax - (inv.discount || 0);

          return {
            ...inv,
            items: updatedItems,
            subtotal,
            tax,
            total
          };
        }
        return inv;
      }));
    } else {
      const roomType = addOnGuest.room.split(" ")[0];
      const roomPrices = { Standard: 15000, Deluxe: 25000, Suite: 45000, Single: 12000, Family: 35000 };
      const baseRoomPrice = roomPrices[roomType] || 15000;
      const stayDuration = addOnGuest.duration || 1;
      const roomStayPrice = baseRoomPrice * stayDuration;

      const newItems = [
        { name: `${roomType} Room Stay (${stayDuration} nights)`, qty: 1, price: roomStayPrice },
        { name: details.name, qty, price: details.price }
      ];

      const subtotal = newItems.reduce((sum, it) => sum + it.qty * it.price, 0);
      const tax = Math.round(subtotal * 0.15);
      const total = subtotal + tax;

      const newInvoice = {
        id: "INV-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000),
        bookingId: targetBookingId,
        roomName: addOnGuest.room,
        customerName: addOnGuest.guestName,
        items: newItems,
        subtotal,
        tax,
        discount: 0,
        total,
        paymentStatus: "unpaid",
        createdAt: new Date().toISOString()
      };

      setInvoiceList((prev) => [newInvoice, ...prev]);
    }

    triggerToast("housekeeping", "Add-on Recorded", `Added ${qty} ${details.name} to ${addOnGuest.guestName}'s bill`);
    setAddOnGuest(null);
    setAddOnQty(1);
    setSelectedAddOn("toiletries");
  };

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto w-full">
      
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Total Unique Guests", value: totalGuestsCount, icon: Users, iconBg: "from-amber-500 to-orange-500", valColor: "text-gray-800" },
          { label: "Staying In", value: stayingInCount, icon: CheckCircle2, iconBg: "from-emerald-500 to-teal-500", valColor: "text-emerald-600" },
          { label: "Reserved", value: reservedCount, icon: Clock, iconBg: "from-blue-500 to-indigo-500", valColor: "text-blue-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.iconBg} flex items-center justify-center shrink-0`}>
              <s.icon size={15} className="text-white" />
            </div>
            <div>
              <p className={`text-base font-semibold ${s.valColor}`}>{s.value}</p>
              <p className="text-[10px] text-gray-400">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Header bar container */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Guest Directory</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Monitor and search details of checked-in and reserved guests</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar inside view */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input 
              type="text" 
              placeholder="Search guest, room or booking..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-56 shadow-sm transition-all"
            />
          </div>

          {/* Status Dropdown */}
          <div className="relative">
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Statuses</option>
              <option value="Staying In">Staying In</option>
              <option value="Reserved">Reserved</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Guests Table */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Booking ID</th>
                <th className="py-3 px-4 text-center">Guest Info</th>
                <th className="py-3 px-4 text-center">Assigned Room</th>
                <th className="py-3 px-4 text-center">Check-In</th>
                <th className="py-3 px-4 text-center">Check-Out</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center"></th>
                <th className="py-3 px-4 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-gray-400 font-semibold">No guests found</td>
                </tr>
              ) : (
                filtered.map((res) => {
                  let mappedStatus = "Reserved";
                  let badgeStyle = "text-blue-600 bg-blue-50 border-blue-200";
                  
                  if (res.status === "In Progress") {
                    mappedStatus = "Staying In";
                    badgeStyle = "text-emerald-600 bg-emerald-50 border-emerald-200";
                  } else if (res.status === "Cancelled") {
                    mappedStatus = "Cancelled";
                    badgeStyle = "text-rose-600 bg-rose-50 border-rose-200";
                  } else if (res.status === "Pending") {
                    mappedStatus = "Reserved (Pending)";
                    badgeStyle = "text-amber-600 bg-amber-50 border-amber-200";
                  }

                  return (
                    <tr key={res.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-gray-500 font-bold text-center">{res.bookingId}</td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center gap-2.5 justify-start pl-4">
                          <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 font-bold flex items-center justify-center shrink-0">
                            {getInitials(res.guestName)}
                          </div>
                          <span className="font-bold text-gray-900">{res.guestName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-blue-500 text-center">
                        <div className="flex items-center gap-1 justify-center">
                          <Bed size={12} className="text-blue-400 shrink-0" />
                          <span>{res.room}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-700 font-sans font-bold text-center">
                        {res.checkIn}
                      </td>
                      <td className="py-3.5 px-4 text-gray-750 font-sans font-bold text-center">
                        {res.checkOut}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border ${badgeStyle}`}>
                          {mappedStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => { setAddOnGuest(res); setAddOnQty(1); setSelectedAddOn("toiletries"); }}
                          className="bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 px-2.5 py-1 rounded-xl text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-all hover:-translate-y-0.5 active:translate-y-0 mx-auto"
                          title="Add services or guest amenities"
                        >
                          <Plus size={10} /> Add-on
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button 
                          onClick={() => setSelectedGuest(res)}
                          className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="View complete details"
                        >
                          <Eye size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guest Details Modal Overlay */}
      {selectedGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setSelectedGuest(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Guest Stay Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Booking ID: {selectedGuest.bookingId}</p>
              </div>
              <button onClick={() => setSelectedGuest(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Profile Card */}
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50/30 border border-purple-100/50 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  {getInitials(selectedGuest.guestName)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-900 leading-snug">{selectedGuest.guestName}</h4>
                  <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Stay Length: {selectedGuest.duration} nights</p>
                </div>
              </div>

              {/* Grid Contact & Room Details */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs font-medium">
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Phone Number</p>
                  <p className="text-gray-800 mt-1 flex items-center gap-1">
                    <Phone size={11} className="text-gray-400 shrink-0" />
                    <span className="font-sans">{selectedGuest.phone || "+94 77 123 4567"}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Email Address</p>
                  <p className="text-gray-800 mt-1 flex items-center gap-1">
                    <Mail size={11} className="text-gray-400 shrink-0" />
                    <span className="truncate max-w-[120px]">{selectedGuest.email || "guest@example.com"}</span>
                  </p>
                </div>
                <div className="col-span-2 border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Room Assignment</p>
                  <p className="text-blue-600 mt-1 flex items-center gap-1 font-bold">
                    <Bed size={12} className="text-blue-400 shrink-0" />
                    <span>{selectedGuest.room}</span>
                  </p>
                </div>
              </div>

              {/* Special Requests */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Special Requests / Notes</span>
                <div className="w-full bg-white border border-gray-100 rounded-2xl p-3.5 text-xs text-gray-600 font-medium leading-relaxed shadow-sm min-h-[60px]">
                  {selectedGuest.request || "No special requests mentioned."}
                </div>
              </div>
              
              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => handleDeleteGuest(selectedGuest)}
                  className="bg-red-50 hover:bg-red-100 text-red-655 border border-red-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 size={12} /> Delete
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditGuest(selectedGuest)}
                  className="bg-purple-50 hover:bg-purple-100 text-purple-655 border border-purple-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGuest(null)}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add-on Modal Overlay */}
      {addOnGuest && (() => {
        const details = getAddOnDetails(selectedAddOn);
        const totalPrice = (parseInt(addOnQty) || 1) * details.price;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setAddOnGuest(null)} />
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
              <div className="flex justify-between items-center mb-4 border-b border-gray-50 pb-3">
                <div>
                  <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Charge Guest Add-on</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Guest: {addOnGuest.guestName} · Room: {addOnGuest.room}</p>
                </div>
                <button onClick={() => setAddOnGuest(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleAddOnSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Select Add-on Item</label>
                  <select
                    value={selectedAddOn}
                    onChange={(e) => setSelectedAddOn(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-purple-500 cursor-pointer font-semibold"
                  >
                    {ADD_ONS.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      max={details.stock}
                      value={addOnQty}
                      onChange={(e) => setAddOnQty(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Stock Available</label>
                    <div className="w-full bg-gray-50 border border-gray-150 rounded-xl px-3 py-2 text-xs text-gray-500 font-sans font-semibold">
                      {details.stock} units
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-3.5 space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">Unit Price:</span>
                    <span className="font-semibold text-gray-900 font-sans">Rs. {details.price.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-purple-100 pt-1.5 flex justify-between items-center font-bold text-sm">
                    <span className="text-purple-700">Total Charge:</span>
                    <span className="text-purple-900 font-sans">Rs. {totalPrice.toLocaleString()}</span>
                  </div>
                </div>

                <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setAddOnGuest(null)}
                    className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white font-medium text-xs px-4.5 py-2 rounded-xl shadow-md shadow-purple-600/10 hover:shadow-purple-600/20 transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  >
                    Post to Invoice
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Edit Guest Modal Overlay */}
      {editGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setEditGuest(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
            <div className="flex justify-between items-center mb-4 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Edit Guest Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Booking ID: {editGuest.bookingId}</p>
              </div>
              <button onClick={() => setEditGuest(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEditGuest} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Guest Name</label>
                <input
                  type="text"
                  value={editGuestName}
                  onChange={(e) => setEditGuestName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-semibold"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Phone Number</label>
                  <input
                    type="text"
                    value={editGuestPhone}
                    onChange={(e) => setEditGuestPhone(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-sans font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Email Address</label>
                  <input
                    type="email"
                    value={editGuestEmail}
                    onChange={(e) => setEditGuestEmail(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Assigned Room</label>
                  <input
                    type="text"
                    value={editGuestRoom}
                    onChange={(e) => setEditGuestRoom(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Stay Duration (Nights)</label>
                  <input
                    type="number"
                    value={editGuestDuration}
                    onChange={(e) => setEditGuestDuration(Number(e.target.value))}
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 font-sans font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Status</label>
                  <select
                    value={editGuestStatus}
                    onChange={(e) => setEditGuestStatus(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="In Progress">In Progress (Staying In)</option>
                    <option value="Pending">Pending</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Special Requests</label>
                <textarea
                  value={editGuestRequest}
                  onChange={(e) => setEditGuestRequest(e.target.value)}
                  rows="2"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all resize-none"
                />
              </div>

              <div className="border-t border-gray-50 pt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setEditGuest(null)}
                  className="px-4 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium text-xs px-5 py-2 rounded-xl shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Warning Confirmation Modal */}
      {guestToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setGuestToDelete(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 transform transition-all duration-300 scale-100 animate-slide-up text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-gray-900 text-sm font-bold">Delete Guest</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">Warning Action Confirmation</p>
            </div>

            <p className="text-xs text-gray-605 leading-relaxed my-5 font-semibold">
              Are you sure you want to delete guest <span className="font-bold text-gray-900">{guestToDelete.guestName}</span>? 
              This will permanently remove the guest record from active directories. This action cannot be undone.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4 mt-5">
              <button 
                type="button" 
                onClick={() => setGuestToDelete(null)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-550 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  setReservationsList(prev => prev.filter(res => res.id !== guestToDelete.id));
                  triggerToast("booking", "Guest Removed", `Removed guest ${guestToDelete.guestName} from directory`);
                  setGuestToDelete(null);
                }}
                className="flex-1 bg-red-500 hover:bg-red-650 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-red-500/10 cursor-pointer"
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
