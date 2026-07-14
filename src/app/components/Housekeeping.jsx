import { useState } from "react";
import { useOutletContext } from "react-router";
import { useAuth } from "../context/AuthContext";
import { 
  Search, Eye, X, ChevronDown, Filter, ClipboardList, Sparkles, CheckCircle2, Clock, AlertTriangle, Edit2, Trash2
} from "lucide-react";

export function Housekeeping() {
  const { user } = useAuth();
  const isReception = user?.role === "Reception";
  const { 
    housekeepingList, setHousekeepingList, 
    triggerToast 
  } = useOutletContext();

  // Search and combined filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [roomTypeFilter, setRoomTypeFilter] = useState("All");

  // Details pop up modal state
  const [selectedHk, setSelectedHk] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [modalNote, setModalNote] = useState("");

  // Edit states
  const [editHk, setEditHk] = useState(null);
  const [editHkRoomType, setEditHkRoomType] = useState("Standard");
  const [editHkRoomNo, setEditHkRoomNo] = useState("");
  const [editHkStatus, setEditHkStatus] = useState("Ready");
  const [editHkPriority, setEditHkPriority] = useState("Medium");
  const [editHkResStatus, setEditHkResStatus] = useState("Reserved");
  const [editHkNotes, setEditHkNotes] = useState("");
  const [hkToDelete, setHkToDelete] = useState(null);

  const handleOpenEditHk = (hk) => {
    setEditHk(hk);
    setEditHkRoomType(hk.roomType);
    setEditHkRoomNo(hk.roomNumber);
    setEditHkStatus(hk.status);
    setEditHkPriority(hk.priority);
    setEditHkResStatus(hk.reservationStatus);
    setEditHkNotes(hk.notes || "");
    setIsDetailsOpen(false);
  };

  const handleSaveEditHk = (e) => {
    e.preventDefault();
    if (!editHk) return;

    setHousekeepingList(prev => prev.map(item => {
      if (item.id === editHk.id) {
        return {
          ...item,
          roomType: editHkRoomType,
          roomNumber: editHkRoomNo,
          status: editHkStatus,
          priority: editHkPriority,
          reservationStatus: editHkResStatus,
          notes: editHkNotes
        };
      }
      return item;
    }));

    triggerToast("housekeeping", "Housekeeping Log Saved", `Updated housekeeping details for ${editHkRoomNo}`);
    setEditHk(null);
  };

  const handleDeleteHk = (hk) => {
    setHkToDelete(hk);
    setIsDetailsOpen(false);
  };

  // Status colored badge classes - strictly matching reservation status colors & styles
  const statusBadgeColors = {
    "Ready": "bg-emerald-50 text-emerald-600 border-emerald-100",
    "Cleaning in Progress": "bg-blue-50 text-blue-600 border-blue-100",
    "Needs Inspection": "bg-yellow-50 text-yellow-600 border-yellow-100",
    "Need Cleaning": "bg-red-50 text-red-600 border-red-100",
  };

  // Priority colored badge classes - matching reservation status colors & styles
  const priorityBadgeColors = {
    "High": "bg-red-50 text-red-600 border-red-100",
    "Medium": "bg-yellow-50 text-yellow-600 border-yellow-100",
    "Low": "bg-blue-50 text-blue-600 border-blue-100",
  };

  // Status Change Handler
  const handleStatusChange = (id, newStatus) => {
    setHousekeepingList(prev => prev.map(hk => {
      if (hk.id === id) {
        return { ...hk, status: newStatus };
      }
      return hk;
    }));
    const item = housekeepingList.find(hk => hk.id === id);
    triggerToast("housekeeping", "Cleanliness Status Updated", `Room ${item ? item.roomNumber : ""} set to "${newStatus}"`);
  };

  // Priority Change Handler
  const handlePriorityChange = (id, newPriority) => {
    setHousekeepingList(prev => prev.map(hk => {
      if (hk.id === id) {
        return { ...hk, priority: newPriority };
      }
      return hk;
    }));
    const item = housekeepingList.find(hk => hk.id === id);
    triggerToast("housekeeping", "Priority Updated", `Room ${item ? item.roomNumber : ""} priority set to "${newPriority}"`);
  };

  // Open Details Modal
  const handleOpenDetails = (item) => {
    setSelectedHk(item);
    setModalNote(item.notes || "");
    setIsDetailsOpen(true);
  };

  // Save Notes inside modal
  const handleSaveModalNote = () => {
    if (!selectedHk) return;
    setHousekeepingList(prev => prev.map(hk => {
      if (hk.id === selectedHk.id) {
        return { ...hk, notes: modalNote };
      }
      return hk;
    }));
    setIsDetailsOpen(false);
    triggerToast("housekeeping", "Notes Saved", `Housekeeping log notes updated for Room ${selectedHk.roomNumber}`);
    setSelectedHk(null);
  };

  // Filtering list based on combined filters
  const filteredList = housekeepingList.filter(item => {
    const matchesSearch = item.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.roomType.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.notes.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || item.status === statusFilter;
    const matchesPriority = priorityFilter === "All" || item.priority === priorityFilter;
    const matchesRoomType = roomTypeFilter === "All" || item.roomType.toLowerCase().includes(roomTypeFilter.toLowerCase());

    return matchesSearch && matchesStatus && matchesPriority && matchesRoomType;
  });

  return (
    <div className="p-5 space-y-6 w-full bg-gray-50/50">
      
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Rooms Ready", value: housekeepingList.filter(h => h.status === "Ready").length, icon: Sparkles, iconBg: "from-amber-500 to-orange-500", valColor: "text-gray-800" },
          { label: "Need Cleaning", value: housekeepingList.filter(h => h.status === "Need Cleaning").length, icon: AlertTriangle, iconBg: "from-emerald-500 to-teal-500", valColor: "text-emerald-600" },
          { label: "Cleaning In Progress", value: housekeepingList.filter(h => h.status === "Cleaning in Progress" || h.status === "Needs Inspection").length, icon: Clock, iconBg: "from-blue-500 to-indigo-500", valColor: "text-blue-600" },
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

      {/* Housekeeping Rounded Header Card with all filters */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4 w-full">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Housekeeping Directory</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Monitor and manage room cleanliness, tasks, and room service status</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar inside view */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input 
              type="text" 
              placeholder="Search room number..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-44 shadow-sm transition-all placeholder-gray-400"
            />
          </div>

          {/* Housekeeping Status Filter */}
          <div className="relative">
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-7 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Statuses</option>
              <option value="Ready">Ready</option>
              <option value="Cleaning in Progress">Cleaning in Progress</option>
              <option value="Need Cleaning">Need Cleaning</option>
              <option value="Needs Inspection">Needs Inspection</option>
            </select>
            <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={10} />
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>

          {/* Priority Filter */}
          <div className="relative">
            <select 
              value={priorityFilter} 
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>

          {/* Room Type Filter */}
          <div className="relative">
            <select 
              value={roomTypeFilter} 
              onChange={(e) => setRoomTypeFilter(e.target.value)}
              className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="All">All Room Types</option>
              <option value="Standard">Standard</option>
              <option value="Deluxe">Deluxe</option>
              <option value="Suite">Suite</option>
              <option value="Single">Single</option>
              <option value="Family">Family</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>
        </div>
      </div>

      {/* Housekeeping list table (aligned with central styles, Floor column removed) */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden w-full">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 text-center">Room Type</th>
                <th className="py-3.5 px-4 text-center">Room Number</th>
                <th className="py-3.5 px-4 text-center">Housekeeping Status</th>
                <th className="py-3.5 px-4 text-center">Room Status</th>
                <th className="py-3.5 px-4 text-center">Priority</th>
                <th className="py-3.5 px-4 text-center">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-sans">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-10 text-center text-gray-400">No rooms match filter criteria</td>
                </tr>
              ) : (
                filteredList.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    
                    {/* Room Type */}
                    <td className="py-4 px-4 font-bold text-gray-900 text-center">{item.roomType}</td>
                    
                    {/* Room Number */}
                    <td className="py-4 px-4 font-semibold text-gray-500 text-center">{item.roomNumber}</td>
                    
                    {/* Housekeeping Status (dropdown select styled as Reservation Status, options in white) */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-block relative">
                        <select 
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value)}
                          className={`text-center pl-5 pr-7 py-0.5 rounded-lg text-[10px] font-bold border transition-all appearance-none cursor-pointer outline-none bg-white select-none ${
                            item.status === "Ready" ? "text-emerald-600 border-emerald-200" :
                            item.status === "Cleaning in Progress" ? "text-blue-600 border-blue-200" :
                            item.status === "Needs Inspection" ? "text-yellow-600 border-yellow-200" :
                            "text-red-600 border-red-200"
                          }`}
                        >
                          <option value="Ready" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">Ready</option>
                          <option value="Cleaning in Progress" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">Cleaning in Progress</option>
                          <option value="Need Cleaning" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">Need Cleaning</option>
                          <option value="Needs Inspection" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">Needs Inspection</option>
                        </select>
                        <ChevronDown size={8} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 text-gray-400" />
                      </div>
                    </td>
                    
                    {/* Room Status */}
                    <td className="py-4 px-4 font-semibold text-gray-500 text-center">{item.reservationStatus}</td>
                    
                    {/* Priority (dropdown select styled as Reservation Status, options in white) */}
                    <td className="py-4 px-4 text-center">
                      <div className="inline-block relative">
                        <select 
                          value={item.priority}
                          onChange={(e) => handlePriorityChange(item.id, e.target.value)}
                          className={`text-center pl-5 pr-7 py-0.5 rounded-lg text-[10px] font-bold border transition-all appearance-none cursor-pointer outline-none bg-white select-none ${
                            item.priority === "High" ? "text-red-600 border-red-200" :
                            item.priority === "Medium" ? "text-yellow-600 border-yellow-200" :
                            "text-blue-600 border-blue-200"
                          }`}
                        >
                          <option value="Low" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">Low</option>
                          <option value="Medium" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">Medium</option>
                          <option value="High" className="bg-white text-gray-800 font-sans font-semibold text-[10px]">High</option>
                        </select>
                        <ChevronDown size={8} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 text-gray-400" />
                      </div>
                    </td>
                    
                    {/* Eye details button */}
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center">
                        <button 
                          onClick={() => handleOpenDetails(item)}
                          className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="View cleaning status details & notes"
                        >
                          <Eye size={14} />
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

      {/* Popup Modal: Housekeeping details card */}
      {isDetailsOpen && selectedHk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsDetailsOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md text-gray-700 animate-slide-up">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-500 flex items-center justify-center">
                  <ClipboardList size={15} />
                </div>
                <div>
                  <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Housekeeping Log</h3>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Room details checklist</p>
                </div>
              </div>
              <button onClick={() => setIsDetailsOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="space-y-4">
              
              {/* Parameter parameters box */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 border border-gray-100 rounded-2xl p-5 space-y-3.5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Room Number</span>
                    <p className="text-sm font-bold text-gray-900 mt-0.5">{selectedHk.roomNumber}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Room Type</span>
                    <p className="text-sm font-bold text-gray-900 mt-0.5">{selectedHk.roomType}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-200/50">
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Room Status</span>
                    <p className="text-xs font-semibold text-gray-800 mt-0.5">{selectedHk.reservationStatus}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Cleanliness Priority</span>
                    <div>
                      <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider mt-1 ${priorityBadgeColors[selectedHk.priority]}`}>
                        {selectedHk.priority}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-200/50">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Cleanliness State</span>
                  <div className="mt-1">
                    <span className={`inline-block px-3 py-1 rounded-xl text-[9px] font-bold uppercase tracking-wider ${statusBadgeColors[selectedHk.status]}`}>
                      {selectedHk.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Note viewer */}
              <div className="space-y-1.5">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Housekeeper Logs & Notes</span>
                <div className="w-full bg-white border border-gray-100 rounded-2xl p-3.5 text-xs text-gray-650 font-semibold leading-relaxed shadow-sm min-h-[60px]">
                  {selectedHk.notes || "No logs or notes recorded."}
                </div>
              </div>

              {/* Modal Footer buttons */}
              <div className="border-t border-gray-50 pt-4 flex gap-2 justify-end">
                {!isReception && (
                <button
                  type="button"
                  onClick={() => handleDeleteHk(selectedHk)}
                  className="bg-red-50 hover:bg-red-100 text-red-655 border border-red-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 size={12} /> Delete
                </button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenEditHk(selectedHk)}
                  className="bg-purple-50 hover:bg-purple-100 text-purple-655 border border-purple-100 font-bold px-5 py-2 rounded-full text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Edit2 size={12} /> {isReception ? "Update Priority" : "Edit"}
                </button>
                <button 
                  type="button"
                  onClick={() => setIsDetailsOpen(false)}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Edit Housekeeping Modal Overlay */}
      {editHk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setEditHk(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
            <div className="flex justify-between items-center mb-4 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Edit Housekeeping Log</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Room: {editHkRoomNo}</p>
              </div>
              <button onClick={() => setEditHk(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEditHk} className="space-y-4">
              {/* Reception role: only Priority is editable */}
              {isReception ? (
                <>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[10px] text-amber-700 font-semibold">
                    Reception staff can only update the cleaning priority.
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Cleanliness Priority</label>
                    <select
                      value={editHkPriority}
                      onChange={(e) => setEditHkPriority(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Type</label>
                  <select
                    value={editHkRoomType}
                    onChange={(e) => setEditHkRoomType(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Deluxe">Deluxe</option>
                    <option value="Suite">Suite</option>
                    <option value="Single">Single</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Number</label>
                  <input
                    type="text"
                    value={editHkRoomNo}
                    onChange={(e) => setEditHkRoomNo(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all font-semibold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Housekeeping Status</label>
                  <select
                    value={editHkStatus}
                    onChange={(e) => setEditHkStatus(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                  >
                    <option value="Ready">Ready</option>
                    <option value="Cleaning in Progress">Cleaning in Progress</option>
                    <option value="Need Cleaning">Need Cleaning</option>
                    <option value="Needs Inspection">Needs Inspection</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Cleanliness Priority</label>
                  <select
                    value={editHkPriority}
                    onChange={(e) => setEditHkPriority(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Room Status</label>
                <select
                  value={editHkResStatus}
                  onChange={(e) => setEditHkResStatus(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-amber-400 transition-all cursor-pointer font-semibold"
                >
                  <option value="Reserved">Reserved</option>
                  <option value="Checked-In">Checked-In</option>
                  <option value="Checked-Out">Checked-Out</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Logs & Notes</label>
                <textarea
                  value={editHkNotes}
                  onChange={(e) => setEditHkNotes(e.target.value)}
                  rows="3"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-amber-400 transition-all resize-none"
                />
              </div>
                </>
              )}

              <div className="border-t border-gray-50 pt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setEditHk(null)}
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
      {hkToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setHkToDelete(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 transform transition-all duration-300 scale-100 animate-slide-up text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-gray-900 text-sm font-bold">Delete Housekeeping Log</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">Warning Action Confirmation</p>
            </div>

            <p className="text-xs text-gray-605 leading-relaxed my-5 font-semibold">
              Are you sure you want to delete housekeeping log for <span className="font-bold text-gray-900">Room {hkToDelete.roomNumber}</span>? 
              This will permanently remove the log from active records. This action cannot be undone.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4 mt-5">
              <button 
                type="button" 
                onClick={() => setHkToDelete(null)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-550 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  setHousekeepingList(prev => prev.filter(item => item.id !== hkToDelete.id));
                  triggerToast("housekeeping", "Log Deleted", `Deleted housekeeping log for ${hkToDelete.roomNumber}`);
                  setHkToDelete(null);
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
