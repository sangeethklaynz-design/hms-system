import { useState } from "react";
import { useOutletContext } from "react-router";
import { 
  Plus, Search, Edit2, Trash2, CheckCircle2, AlertCircle, Clock, X, Eye, Phone, Mail, Calendar, Bed, Users, ShieldAlert, ChevronDown
} from "lucide-react";
import { fmtCurrency } from "../data/mockData";

export function Reservations() {
  const { 
    reservationsList, setReservationsList, 
    individualRoomsList = [],
    triggerToast 
  } = useOutletContext();
  
  const [filterStatus, setFilterStatus] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Interactive Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  const [selectedRes, setSelectedRes] = useState(null);
  const [resToDelete, setResToDelete] = useState(null);

  // Add / Edit Booking Form states
  const [guestName, setGuestName] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState("Standard");
  const [assignedRoomNo, setAssignedRoomNo] = useState("");
  const [duration, setDuration] = useState(3);
  const [checkIn, setCheckIn] = useState("May 10, 2026");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  // Get physical available rooms list based on type
  const availableRoomsForType = individualRoomsList.filter(
    (r) => r.type.toLowerCase() === selectedRoomType.toLowerCase() && r.status === "Available"
  );

  // Handle Add New Booking
  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!guestName || !assignedRoomNo) {
      alert("Please select a room type and available room number.");
      return;
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkInDate.getDate() + Number(duration));
    const formattedCheckOut = checkOutDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    
    const bookingId = "LG-" + Math.floor(10000 + Math.random() * 90000);
    const newRes = {
      id: `res-${Date.now()}`,
      guestName,
      bookingId,
      room: `${selectedRoomType} ${assignedRoomNo}`,
      duration: Number(duration),
      checkIn,
      checkOut: formattedCheckOut,
      status: "Confirmed", // Default status
      phone: guestPhone || "+94 77 123 4567",
      email: guestEmail || `${guestName.toLowerCase().replace(/\s+/g, ".")}@example.com`
    };

    setReservationsList(prev => [newRes, ...prev]);
    setIsAddModalOpen(false);
    triggerToast("booking", "Reservation Created", `Booking ${bookingId} added for ${guestName}`);
    
    // Reset form
    setGuestName("");
    setSelectedRoomType("Standard");
    setAssignedRoomNo("");
    setDuration(3);
    setCheckIn("May 10, 2026");
    setGuestPhone("");
    setGuestEmail("");
  };

  // Open Edit Modal
  const handleEditClick = (res) => {
    setSelectedRes(res);
    setGuestName(res.guestName);
    
    // Parse room type and room number (e.g. "Deluxe DX01")
    const parts = res.room.split(" ");
    const type = parts[0] || "Standard";
    const no = parts[1] || "";
    
    setSelectedRoomType(type);
    setAssignedRoomNo(no);
    setDuration(res.duration);
    setCheckIn(res.checkIn);
    setGuestPhone(res.phone || "");
    setGuestEmail(res.email || "");
    setIsEditModalOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!guestName) return;

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkInDate.getDate() + Number(duration));
    const formattedCheckOut = checkOutDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    setReservationsList(prev => prev.map(res => {
      if (res.id === selectedRes.id) {
        return {
          ...res,
          guestName,
          room: `${selectedRoomType} ${assignedRoomNo}`,
          duration: Number(duration),
          checkIn,
          checkOut: formattedCheckOut,
          phone: guestPhone,
          email: guestEmail,
        };
      }
      return res;
    }));

    setIsEditModalOpen(false);
    setSelectedRes(null);
    triggerToast("booking", "Reservation Updated", `Saved updates for ${guestName}`);
  };

  // Handle Reservation Status Change directly from inline select dropdown
  const handleStatusChange = (id, newStatus) => {
    setReservationsList(prev => prev.map(res => {
      if (res.id === id) {
        return { ...res, status: newStatus };
      }
      return res;
    }));
    const item = reservationsList.find(res => res.id === id);
    triggerToast("booking", "Status Updated", `Booking for ${item ? item.guestName : "Guest"} is now "${newStatus}"`);
  };

  // Handle Delete Confirmation
  const triggerDeleteConfirm = (res) => {
    setResToDelete(res);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!resToDelete) return;
    setReservationsList(prev => prev.filter(r => r.id !== resToDelete.id));
    triggerToast("stock", "Reservation Deleted", `Removed booking ${resToDelete.bookingId} from directory`);
    setIsDeleteModalOpen(false);
    setResToDelete(null);
  };

  // Open View Detail Modal
  const handleViewClick = (res) => {
    setSelectedRes(res);
    setIsViewModalOpen(true);
  };

  // Filter and search logic
  const filteredReservations = reservationsList.filter(res => {
    const matchesStatus = filterStatus === "All" || res.status.toLowerCase() === filterStatus.toLowerCase();
    const matchesSearch = res.guestName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          res.bookingId.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          res.room.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="p-5 space-y-6 bg-gray-50/50 h-full overflow-y-auto w-full">
      
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Total Bookings", value: reservationsList.length, icon: Users, iconBg: "from-amber-500 to-orange-500", valColor: "text-gray-800" },
          { label: "Active Stay (In Progress)", value: reservationsList.filter(r => r.status === "In Progress").length, icon: CheckCircle2, iconBg: "from-emerald-500 to-teal-500", valColor: "text-emerald-600" },
          { label: "Confirmed & Pending", value: reservationsList.filter(r => r.status === "Confirmed" || r.status === "Pending").length, icon: Clock, iconBg: "from-blue-500 to-indigo-500", valColor: "text-blue-600" },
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

      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Reservation List</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Manage and check room booking status</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search bar inside view */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input 
              type="text" 
              placeholder="Search reservations..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-48 sm:w-60 shadow-sm transition-all"
            />
          </div>

          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={12} /> Add New Booking
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 border-b border-gray-100 pb-px">
        {["All", "In Progress", "Confirmed", "Pending"].map((statusOption) => (
          <button
            key={statusOption}
            onClick={() => setFilterStatus(statusOption)}
            className={`text-xs px-4 py-2 font-semibold border-b-2 transition-all ${
              filterStatus === statusOption 
                ? "border-blue-500 text-blue-600" 
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            {statusOption}
          </button>
        ))}
      </div>

      {/* Reservations Table - Redesigned to match Room Directory Style & Centered Cells */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Guest Name</th>
                <th className="py-3 px-4 text-center">Booking ID</th>
                <th className="py-3 px-4 text-center">Room</th>
                <th className="py-3 px-4 text-center">Duration</th>
                <th className="py-3 px-4 text-center">Check-In</th>
                <th className="py-3 px-4 text-center">Check-Out</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">View</th>
                <th className="py-3 px-4 text-center">Edit</th>
                <th className="py-3 px-4 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-10 text-center text-gray-400 font-semibold">No reservations found</td>
                </tr>
              ) : (
                filteredReservations.map((res) => (
                  <tr key={res.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{res.guestName}</td>
                    <td className="py-3.5 px-4 text-gray-500 font-semibold text-center">{res.bookingId}</td>
                    <td className="py-3.5 px-4 text-blue-500 font-semibold text-center">{res.room}</td>
                    <td className="py-3.5 px-4 text-gray-500 text-center">{res.duration} nights</td>
                    <td className="py-3.5 px-4 text-gray-500 font-sans text-center">{res.checkIn}</td>
                    <td className="py-3.5 px-4 text-gray-500 font-sans text-center">{res.checkOut.split(",")[0]}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-block relative">
                        <select 
                          value={res.status}
                          onChange={(e) => handleStatusChange(res.id, e.target.value)}
                          className={`text-center pl-5 pr-7 py-0.5 rounded-lg text-[10px] font-bold border transition-all appearance-none cursor-pointer outline-none bg-white select-none ${
                            res.status === "Confirmed" ? "text-emerald-600 border-emerald-200" :
                            res.status === "Pending" ? "text-yellow-600 border-yellow-200" :
                            res.status === "In Progress" ? "text-blue-600 border-blue-200" :
                            "text-red-600 border-red-200"
                          }`}
                        >
                          <option value="Confirmed" className="bg-white text-gray-800 font-sans font-semibold text-center text-[10px]">Confirmed</option>
                          <option value="Pending" className="bg-white text-gray-800 font-sans font-semibold text-center text-[10px]">Pending</option>
                          <option value="In Progress" className="bg-white text-gray-800 font-sans font-semibold text-center text-[10px]">In Progress</option>
                          <option value="Cancelled" className="bg-white text-gray-800 font-sans font-semibold text-center text-[10px]">Cancelled</option>
                        </select>
                        <ChevronDown size={8} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 text-gray-400" />
                      </div>
                    </td>
                    
                    {/* View Details Eye Column */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center">
                        <button 
                          onClick={() => handleViewClick(res)}
                          className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="View complete details"
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td>
                    
                    {/* Separate Edit Column */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center">
                        <button 
                          onClick={() => handleEditClick(res)}
                          className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="Edit booking"
                        >
                          <Edit2 size={13} />
                        </button>
                      </div>
                    </td>
                    
                    {/* Separate Red Delete Column */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center">
                        <button 
                          onClick={() => triggerDeleteConfirm(res)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="Delete booking"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Booking Modal - Light Themed */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsAddModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700 animate-slide-up">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Add New Booking</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Guest Name</label>
                <input 
                  type="text" 
                  value={guestName} 
                  onChange={(e) => setGuestName(e.target.value)} 
                  placeholder="e.g. Thomas Jussy" 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all placeholder-gray-400"
                  required
                />
              </div>

              {/* Mobile Number & Email Address Inputs */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Mobile Number</label>
                  <input 
                    type="tel" 
                    value={guestPhone} 
                    onChange={(e) => setGuestPhone(e.target.value)} 
                    placeholder="e.g. +94 77 123 4567" 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all placeholder-gray-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
                  <input 
                    type="email" 
                    value={guestEmail} 
                    onChange={(e) => setGuestEmail(e.target.value)} 
                    placeholder="e.g. guest@example.com" 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all placeholder-gray-400"
                    required
                  />
                </div>
              </div>

              {/* Dynamic Room Assignment: Room Type first, then available rooms */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Room Type</label>
                  <select 
                    value={selectedRoomType} 
                    onChange={(e) => {
                      setSelectedRoomType(e.target.value);
                      const avRooms = individualRoomsList.filter(
                        (r) => r.type.toLowerCase() === e.target.value.toLowerCase() && r.status === "Available"
                      );
                      setAssignedRoomNo(avRooms.length > 0 ? avRooms[0].roomNumber : "");
                    }}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Deluxe">Deluxe</option>
                    <option value="Suite">Suite</option>
                    <option value="Single">Single</option>
                    <option value="Family">Family</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Available Rooms</label>
                  <select 
                    value={assignedRoomNo} 
                    onChange={(e) => setAssignedRoomNo(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                    required
                  >
                    {availableRoomsForType.length === 0 ? (
                      <option value="">No rooms available</option>
                    ) : (
                      availableRoomsForType.map(r => (
                        <option key={r.id} value={r.roomNumber}>Room {r.roomNumber}</option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Check-in Date</label>
                  <input 
                    type="text" 
                    value={checkIn} 
                    onChange={(e) => setCheckIn(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Nights (Duration)</label>
                  <input 
                    type="number" 
                    value={duration} 
                    onChange={(e) => setDuration(e.target.value)} 
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)}
                  className="border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Booking Modal - Light Themed */}
      {isEditModalOpen && selectedRes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsEditModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Edit Reservation: {selectedRes.bookingId}</h3>
              <button onClick={() => setIsEditRoomTypeOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Guest Name</label>
                <input 
                  type="text" 
                  value={guestName} 
                  onChange={(e) => setGuestName(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Mobile Number</label>
                  <input 
                    type="tel" 
                    value={guestPhone} 
                    onChange={(e) => setGuestPhone(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
                  <input 
                    type="email" 
                    value={guestEmail} 
                    onChange={(e) => setGuestEmail(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Room Type</label>
                  <select 
                    value={selectedRoomType} 
                    onChange={(e) => {
                      setSelectedRoomType(e.target.value);
                      const avRooms = individualRoomsList.filter(
                        (r) => r.type.toLowerCase() === e.target.value.toLowerCase() && r.status === "Available"
                      );
                      setAssignedRoomNo(avRooms.length > 0 ? avRooms[0].roomNumber : "");
                    }}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Deluxe">Deluxe</option>
                    <option value="Suite">Suite</option>
                    <option value="Single">Single</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Assigned Room</label>
                  <select 
                    value={assignedRoomNo} 
                    onChange={(e) => setAssignedRoomNo(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                  >
                    <option value={assignedRoomNo}>Room {assignedRoomNo} (Keep Assigned)</option>
                    {availableRoomsForType.map(r => (
                      <option key={r.id} value={r.roomNumber}>Room {r.roomNumber}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Check-in Date</label>
                  <input 
                    type="text" 
                    value={checkIn} 
                    onChange={(e) => setCheckIn(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Nights</label>
                  <input 
                    type="number" 
                    value={duration} 
                    onChange={(e) => setDuration(e.target.value)} 
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3 border-t border-gray-50">
                <button 
                  type="button" 
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Booking Details Modal - Light Themed */}
      {isViewModalOpen && selectedRes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsViewModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 animate-slide-up">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Booking Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">ID: {selectedRes.bookingId}</p>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              
              {/* Profile details */}
              <div className="flex items-center gap-3 bg-gray-50/50 p-3 rounded-2xl border border-gray-100">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                  {selectedRes.guestName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-gray-900 text-xs font-bold">{selectedRes.guestName}</h4>
                  <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border mt-1 ${
                    selectedRes.status === "Confirmed" ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                    selectedRes.status === "Pending" ? "bg-yellow-50 text-yellow-600 border-yellow-100" :
                    "bg-blue-50 text-blue-600 border-blue-100"
                  }`}>
                    {selectedRes.status}
                  </span>
                </div>
              </div>

              {/* Details grid list */}
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-3">
                  <Phone size={13} className="text-gray-400" />
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Mobile Number</p>
                    <p className="text-gray-800 font-medium font-sans">{selectedRes.phone || "+94 77 123 4567"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Mail size={13} className="text-gray-400" />
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Email Address</p>
                    <p className="text-gray-800 font-medium truncate">{selectedRes.email || "guest@example.com"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Bed size={13} className="text-gray-400" />
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Assigned Room</p>
                    <p className="text-blue-500 font-semibold">{selectedRes.room}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Calendar size={13} className="text-gray-400" />
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Reservation Dates</p>
                    <p className="text-gray-800 font-medium font-sans">{selectedRes.checkIn} — {selectedRes.checkOut.split(",")[0]}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock size={13} className="text-gray-400" />
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Stay Duration</p>
                    <p className="text-gray-800 font-medium">{selectedRes.duration} Nights</p>
                  </div>
                </div>
              </div>              <div className="border-t border-gray-50 pt-4 mt-5 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setIsViewModalOpen(false);
                    handleDeleteClick(selectedRes);
                  }}
                  className="bg-red-50 hover:bg-red-100 text-red-655 border border-red-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 size={12} /> Delete
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsViewModalOpen(false);
                    handleEditClick(selectedRes);
                  }}
                  className="bg-purple-50 hover:bg-purple-100 text-purple-655 border border-purple-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Cancel Booking Custom Warning Modal - Light Themed */}
      {isDeleteModalOpen && resToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Cancel Reservation</h3>
                <p className="text-[10px] text-gray-400">Confirm Deletion</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed mb-5 font-medium">
              Are you sure you want to cancel the reservation <span className="font-bold text-gray-900">{resToDelete.bookingId}</span> for <span className="font-bold text-gray-900">{resToDelete.guestName}</span>? 
              This will remove the booking and free up the assigned room. This action is permanent.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4">
              <button 
                type="button" 
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-red-500/10 cursor-pointer"
              >
                Delete Booking
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
