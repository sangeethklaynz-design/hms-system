import { useState } from "react";
import { useOutletContext } from "react-router";
import { useAuth } from "../context/AuthContext";
import { 
  Bed, ArrowRight, Check, Star, MapPin, Users, SlidersHorizontal, Plus, Sparkles, X, Image as ImageIcon, Trash2, Edit, AlertTriangle, ChevronDown
} from "lucide-react";
import { fmtCurrency } from "../data/mockData";

export function Rooms() {
  const { user } = useAuth();
  const isReception = user?.role === "Reception";
  const { 
    roomsList, setRoomsList, 
    reservationsList, setReservationsList, 
    individualRoomsList, setIndividualRoomsList,
    triggerToast 
  } = useOutletContext();
  
  const [filterType, setFilterType] = useState("All");
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  
  // Book modal form state
  const [guestName, setGuestName] = useState("");
  const [duration, setDuration] = useState(2);
  const [checkIn, setCheckIn] = useState("May 15, 2026");

  // Create Room modal form state
  const [isAddRoomOpen, setIsAddRoomOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomPrice, setNewRoomPrice] = useState(15000);
  const [newRoomGuests, setNewRoomGuests] = useState(2);
  const [newRoomSize, setNewRoomSize] = useState(25);
  const [newRoomBed, setNewRoomBed] = useState("Queen Bed");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [newRoomImage, setNewRoomImage] = useState("");

  // Edit Room Type state
  const [isEditRoomTypeOpen, setIsEditRoomTypeOpen] = useState(false);
  const [editingRoomType, setEditingRoomType] = useState(null);

  // Inventory Table filters & add physical room modal & custom delete modal
  const [tableFilter, setTableFilter] = useState("All");
  const [isAddPhysRoomOpen, setIsAddPhysRoomOpen] = useState(false);
  const [physRoomTypeSelect, setPhysRoomTypeSelect] = useState("Standard");

  // Custom Delete warning state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState(null);

  // Dynamic prefix generator
  const getRoomPrefix = (typeName) => {
    const name = typeName.toLowerCase();
    if (name.includes("standard")) return "ST";
    if (name.includes("deluxe")) return "DX";
    if (name.includes("suite")) return "SU";
    if (name.includes("single")) return "S";
    if (name.includes("family")) return "FA";
    return typeName.slice(0, 2).toUpperCase();
  };

  // Generate next serial number based on index for the room type (e.g. ST06)
  const generateNextRoomNumber = (typeName) => {
    const prefix = getRoomPrefix(typeName);
    const typeRooms = individualRoomsList.filter(r => r.type.toLowerCase() === typeName.toLowerCase());
    
    let nextIndex = 1;
    if (typeRooms.length > 0) {
      const indices = typeRooms.map(r => {
        const match = r.roomNumber.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      });
      const maxIndex = Math.max(...indices, 0);
      nextIndex = maxIndex + 1;
    }
    return `${prefix}${String(nextIndex).padStart(2, '0')}`;
  };

  const getAvailableCount = (typeName) => {
    return individualRoomsList.filter(
      (r) => r.type.toLowerCase() === typeName.toLowerCase() && r.status === "Available"
    ).length;
  };

  const handleBookClick = (room) => {
    setSelectedRoom(room);
    setIsBookModalOpen(true);
  };

  const handleConfirmBook = (e) => {
    e.preventDefault();
    if (!guestName) return;

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkInDate.getDate() + Number(duration));
    const formattedCheckOut = checkOutDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    
    const bookingId = "LG-" + Math.floor(10000 + Math.random() * 90000);
    const newRes = {
      id: `res-${Date.now()}`,
      guestName,
      bookingId,
      room: `${selectedRoom.name} Room`,
      request: "None",
      duration: Number(duration),
      checkIn,
      checkOut: formattedCheckOut,
      status: "Confirmed",
    };

    setReservationsList(prev => [newRes, ...prev]);
    
    const targetRoom = individualRoomsList.find(r => r.type.toLowerCase() === selectedRoom.name.toLowerCase() && r.status === "Available");
    if (targetRoom) {
      setIndividualRoomsList(prev => prev.map(r => r.id === targetRoom.id ? { ...r, status: "Unavailable" } : r));
    }

    triggerToast("booking", "Room Booked Successfully!", `${guestName} - Room: ${selectedRoom.name} (${duration} nights)`);
    
    setGuestName("");
    setDuration(2);
    setIsBookModalOpen(false);
  };

  const handleCreateRoomType = (e) => {
    e.preventDefault();
    if (!newRoomName) return;

    const finalImage = newRoomImage || "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600";

    const newRoom = {
      id: `r-${Date.now()}`,
      name: newRoomName,
      type: `${newRoomName} Room`,
      price: Number(newRoomPrice || 15000),
      guests: Number(newRoomGuests || 2),
      size: Number(newRoomSize || 25),
      bedType: newRoomBed || "Queen Bed",
      description: newRoomDesc || "Luxury room featuring premium layout and standard guest comforts.",
      status: "Available",
      image: finalImage,
    };

    setRoomsList(prev => [...prev, newRoom]);
    
    const newRoomNo = generateNextRoomNumber(newRoomName);
    setIndividualRoomsList(prev => [...prev, { id: `pr-${Date.now()}`, roomNumber: newRoomNo, type: newRoomName, status: "Available" }]);

    setIsAddRoomOpen(false);
    triggerToast("booking", "Room Type Created", `${newRoomName} type created, Room ${newRoomNo} added.`);

    setNewRoomName("");
    setNewRoomPrice(15000);
    setNewRoomGuests(2);
    setNewRoomSize(25);
    setNewRoomBed("Queen Bed");
    setNewRoomDesc("");
    setNewRoomImage("");
  };

  const handleEditRoomTypeClick = (roomType) => {
    setEditingRoomType(roomType);
    setNewRoomName(roomType.name);
    setNewRoomPrice(roomType.price);
    setNewRoomGuests(roomType.guests);
    setNewRoomSize(roomType.size);
    setNewRoomBed(roomType.bedType);
    setNewRoomDesc(roomType.description);
    setNewRoomImage(roomType.image);
    setIsEditRoomTypeOpen(true);
  };

  const handleUpdateRoomTypeSubmit = (e) => {
    e.preventDefault();
    if (!editingRoomType) return;

    setRoomsList(prev => prev.map(r => {
      if (r.id === editingRoomType.id) {
        return {
          ...r,
          name: newRoomName,
          type: `${newRoomName} Room`,
          price: Number(newRoomPrice),
          guests: Number(newRoomGuests),
          size: Number(newRoomSize),
          bedType: newRoomBed,
          description: newRoomDesc,
          image: newRoomImage,
        };
      }
      return r;
    }));

    if (newRoomName !== editingRoomType.name) {
      setIndividualRoomsList(prev => prev.map(pr => {
        if (pr.type.toLowerCase() === editingRoomType.name.toLowerCase()) {
          return { ...pr, type: newRoomName };
        }
        return pr;
      }));
    }

    setIsEditRoomTypeOpen(false);
    setEditingRoomType(null);
    triggerToast("booking", "Room Type Updated", `${newRoomName} details updated.`);
    
    setNewRoomName("");
    setNewRoomPrice(15000);
    setNewRoomGuests(2);
    setNewRoomSize(25);
    setNewRoomBed("Queen Bed");
    setNewRoomDesc("");
    setNewRoomImage("");
  };

  const handleAddPhysicalRoomSubmit = (e) => {
    e.preventDefault();
    const nextRoomNo = generateNextRoomNumber(physRoomTypeSelect);
    
    const newPhysRoom = {
      id: `pr-${Date.now()}`,
      roomNumber: nextRoomNo,
      type: physRoomTypeSelect,
      status: "Available"
    };

    setIndividualRoomsList(prev => [...prev, newPhysRoom]);
    setIsAddPhysRoomOpen(false);
    triggerToast("booking", "Room Registered", `Room ${nextRoomNo} (${physRoomTypeSelect}) added dynamically.`);
  };

  const handleToggleRoomStatus = (id) => {
    setIndividualRoomsList(prev => prev.map(r => {
      if (r.id === id) {
        const nextStatus = r.status === "Available" ? "Unavailable" : "Available";
        triggerToast("housekeeping", "Room Status Toggled", `Room ${r.roomNumber} set to ${nextStatus}`);
        return { ...r, status: nextStatus };
      }
      return r;
    }));
  };

  // Trigger custom delete warning modal
  const triggerDeleteConfirm = (room) => {
    setRoomToDelete(room);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!roomToDelete) return;
    setIndividualRoomsList(prev => prev.filter(r => r.id !== roomToDelete.id));
    triggerToast("stock", "Room Deleted", `Room ${roomToDelete.roomNumber} removed from active database`);
    setIsDeleteModalOpen(false);
    setRoomToDelete(null);
  };

  const triggerMockPhotoUpload = () => {
    const images = [
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
      "https://images.unsplash.com/photo-1582719508461-905c673771fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
      "https://images.unsplash.com/photo-1611891487122-2075b96244e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600"
    ];
    const select = images[Math.floor(Math.random() * images.length)];
    setNewRoomImage(select);
    triggerToast("booking", "Photo Uploaded", "Room image loaded successfully");
  };

  const filteredRooms = filterType === "All" 
    ? roomsList 
    : filterType === "Popular" 
      ? roomsList.filter(r => r.name === "Standard" || r.name === "Deluxe" || r.name === "Suite")
      : roomsList.filter(r => r.name.toLowerCase() === filterType.toLowerCase());

  const filteredTableRooms = tableFilter === "All"
    ? individualRoomsList
    : individualRoomsList.filter(r => r.type.toLowerCase() === tableFilter.toLowerCase());

  return (
    <div className="p-5 space-y-6 overflow-y-auto h-full bg-gray-50/50 w-full">
      
      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Room Categories</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Manage and design room type configurations</p>
        </div>

        <div className="flex items-center gap-3">
          {!isReception && (
          <button 
            onClick={() => setIsAddRoomOpen(true)}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={12} /> Add Room Type
          </button>
          )}
        </div>
      </div>

      {/* Room List Grid - 3 room cards per row, vertical style, available room tags, grayed out if unavailable */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {filteredRooms.map((room) => {
          const roomPriceRaw = Number(room.price || 15000);
          const nightlyPrice = (roomPriceRaw / 300).toFixed(1);
          const availableCount = getAvailableCount(room.name);
          const isUnavailable = availableCount === 0;

          const imageUrl = room.name === "Standard" 
            ? "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600"
            : room.image;
          
          return (
            <div 
              key={room.id} 
              className={`bg-white border hover:border-gray-200 transition-all rounded-2xl p-4 flex flex-col justify-between shadow-sm relative group/card ${
                isUnavailable ? "opacity-60 grayscale bg-gray-100/50" : "border-gray-100"
              }`}
            >
              {/* Room Image */}
              <div className="w-full h-40 rounded-xl overflow-hidden shrink-0 bg-gray-100 relative">
                <img 
                  src={imageUrl} 
                  alt={room.name} 
                  className="w-full h-full object-cover"
                />
                
                {/* Available Count Badge */}
                <span className={`absolute top-2 right-2 px-2.5 py-0.5 rounded-lg text-[9px] font-bold shadow-sm uppercase tracking-wide border ${
                  isUnavailable 
                    ? "bg-rose-50 text-rose-600 border-rose-200" 
                    : "bg-emerald-50 text-emerald-600 border-emerald-200"
                }`}>
                  {isUnavailable ? "Fully Booked" : `${availableCount} Available`}
                </span>
              </div>

              {/* Room Info */}
              <div className="flex-grow flex flex-col justify-between mt-3.5">
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-base font-bold text-gray-900">{room.name}</h3>
                      <p className="text-[10px] text-gray-400 font-medium capitalize mt-0.5">{room.type}</p>
                    </div>
                    <p className="text-base font-bold text-gray-900 font-sans">
                      ${nightlyPrice} <span className="text-[10px] text-gray-400 font-normal">/night</span>
                    </p>
                  </div>

                  {/* Room Features */}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2.5 text-[9px] text-gray-500 font-semibold uppercase tracking-wider">
                    <span className="flex items-center gap-1">
                      <Users size={10} className="text-gray-400" /> {room.guests} guests
                    </span>
                    <span className="flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line></svg> 
                      {room.size} m²
                    </span>
                    <span className="flex items-center gap-1">
                      <Bed size={10} className="text-gray-400" /> {room.bedType}
                    </span>
                  </div>

                  <p className="text-[10px] text-gray-400 leading-relaxed mt-2.5 line-clamp-3">
                    {room.description}
                  </p>
                </div>

                {/* Footer Action row - Edit on Left corner, Book Room on Right corner */}
                <div className="flex items-center justify-between border-t border-gray-50 pt-3 mt-3">
                  {!isReception && (
                  <button 
                    onClick={() => handleEditRoomTypeClick(room)}
                    className="text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 font-semibold text-[10px] px-3 py-1.5 rounded-xl border border-gray-100 transition-all flex items-center gap-1.5 cursor-pointer pointer-events-auto"
                    title="Edit details"
                  >
                    <Edit size={10} /> Edit Details
                  </button>
                  )}
                  <button 
                    onClick={() => handleBookClick(room)}
                    disabled={isUnavailable}
                    className={`font-semibold text-[10px] px-4 py-1.5 rounded-xl border transition-all cursor-pointer pointer-events-auto ${
                      isUnavailable 
                        ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed" 
                        : "bg-blue-50 hover:bg-blue-100 text-blue-600 border-blue-100"
                    }`}
                  >
                    {isUnavailable ? "Unavailable" : "Book Room"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Room Directory — hidden for Reception role */}
      {!isReception && (
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
        
        {/* Table Header: Title & Filter controls & Modal Add Room button */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-50 pb-4">
          <div>
            <h3 className="text-gray-800 text-sm font-semibold">Room Directory</h3>
            <p className="text-[10px] text-gray-400 mt-0.5">Control availability and delete rooms.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Dropdown */}
            <div className="relative">
              <select 
                value={tableFilter} 
                onChange={(e) => setTableFilter(e.target.value)}
                className="text-[10px] border border-gray-150 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
              >
                <option value="All">All Room Types</option>
                {roomsList.map(type => <option key={type.name} value={type.name}>{type.name} Room</option>)}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                <ChevronDown size={10} />
              </div>
            </div>

            {/* Dynamic Total Rooms Label */}
            <span className="text-[10px] font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 shrink-0">
              Total Rooms: {individualRoomsList.length}
            </span>

            {/* Modal-based Add Room button */}
            <button 
              onClick={() => setIsAddPhysRoomOpen(true)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[9px] uppercase px-3 py-2 rounded-xl shadow-sm transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Plus size={10} /> Add Room
            </button>
          </div>
        </div>

        {/* Room Table Grid - Centered Alignment */}
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Room Number</th>
                <th className="py-3 px-4 text-center">Room Type</th>
                <th className="py-3 px-4 text-center">Availability</th>
                <th className="py-3 px-4 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filteredTableRooms.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-6 text-center text-gray-400">No physical rooms match the filter</td>
                </tr>
              ) : (
                filteredTableRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-gray-900 font-sans text-center">Room {room.roomNumber}</td>
                    <td className="py-3 px-4 text-gray-500 font-semibold text-center">{room.type} Room</td>
                    
                    {/* Centered Availability Switch Slider */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleRoomStatus(room.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            room.status === "Available" ? "bg-emerald-500" : "bg-gray-200"
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              room.status === "Available" ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </button>
                        <span className={`text-[9px] font-semibold tracking-wider uppercase ${
                          room.status === "Available" ? "text-emerald-600" : "text-gray-400"
                        }`}>
                          {room.status === "Available" ? "Active" : "Blocked"}
                        </span>
                      </div>
                    </td>

                    {/* Centered RED Delete Button in separate column */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center">
                        <button
                          onClick={() => triggerDeleteConfirm(room)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="Delete physical room"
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
      )} {/* end !isReception Room Directory */}

      {/* Book Room Modal - Light Themed */}
      {isBookModalOpen && selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsBookModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm">
            <h3 className="text-gray-900 text-sm font-semibold mb-4">Book {selectedRoom.name} Room</h3>
            <form onSubmit={handleConfirmBook} className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Guest Name</label>
                <input 
                  type="text" 
                  value={guestName} 
                  onChange={(e) => setGuestName(e.target.value)} 
                  placeholder="e.g. Angela Corn" 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Check-in Date</label>
                  <input 
                    type="text" 
                    value={checkIn} 
                    onChange={(e) => setCheckIn(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Nights</label>
                  <input 
                    type="number" 
                    value={duration} 
                    onChange={(e) => setDuration(e.target.value)} 
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button 
                  type="button" 
                  onClick={() => setIsBookModalOpen(false)}
                  className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-md transition-all"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Room Type Modal - Light Themed to match web application style */}
      {isAddRoomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsAddRoomOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Add New Room Type</h3>
              <button onClick={() => setIsAddRoomOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleCreateRoomType} className="space-y-4">
              
              {/* Item Photo Selector replica */}
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Item Photo</label>
                <div 
                  onClick={triggerMockPhotoUpload}
                  className="border border-dashed border-gray-200 hover:border-blue-500 bg-gray-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group"
                >
                  {newRoomImage ? (
                    <div className="relative w-full h-24 rounded-lg overflow-hidden">
                      <img src={newRoomImage} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity">Change Image</div>
                    </div>
                  ) : (
                    <>
                      <ImageIcon size={22} className="text-gray-400 group-hover:text-blue-500 transition-colors" />
                      <div>
                        <p className="text-xs text-gray-600 font-semibold">Click to upload photo</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">JPG, PNG, WEBP</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Name * Input */}
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold mb-1">Name *</label>
                <input 
                  type="text" 
                  value={newRoomName} 
                  onChange={(e) => setNewRoomName(e.target.value)} 
                  placeholder="e.g. Executive Premium Suite" 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors placeholder-gray-400"
                  required
                />
              </div>

              {/* Price & Category Grid */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Price (Rs.) *</label>
                  <input 
                    type="number" 
                    value={newRoomPrice} 
                    onChange={(e) => setNewRoomPrice(e.target.value)} 
                    placeholder="e.g. 15000"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors placeholder-gray-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Category</label>
                  <select 
                    value={newRoomBed}
                    onChange={(e) => setNewRoomBed(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-colors cursor-pointer"
                  >
                    <option value="Queen Bed">Queen Bed</option>
                    <option value="King Bed">King Bed</option>
                    <option value="Double Bed">Double Bed</option>
                    <option value="Single Bed">Single Bed</option>
                  </select>
                </div>
              </div>

              {/* Room Stats */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Max Occupants</label>
                  <input 
                    type="number" 
                    value={newRoomGuests} 
                    onChange={(e) => setNewRoomGuests(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Room Size (m²)</label>
                  <input 
                    type="number" 
                    value={newRoomSize} 
                    onChange={(e) => setNewRoomSize(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold mb-1">Description</label>
                <textarea 
                  value={newRoomDesc} 
                  onChange={(e) => setNewRoomDesc(e.target.value)} 
                  placeholder="Brief description..." 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors h-16 resize-none placeholder-gray-400"
                />
              </div>

              {/* Footer Buttons */}
              <div className="pt-4 flex gap-3 border-t border-gray-50">
                <button 
                  type="button" 
                  onClick={() => setIsAddRoomOpen(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10"
                >
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Room Type Details Modal - Light Themed */}
      {isEditRoomTypeOpen && editingRoomType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsEditRoomTypeOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Edit Room Type: {editingRoomType.name}</h3>
              <button onClick={() => setIsEditRoomTypeOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleUpdateRoomTypeSubmit} className="space-y-4">
              
              {/* Photo selector preview */}
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Item Photo</label>
                <div 
                  onClick={triggerMockPhotoUpload}
                  className="border border-dashed border-gray-200 hover:border-blue-500 bg-gray-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group"
                >
                  {newRoomImage ? (
                    <div className="relative w-full h-24 rounded-lg overflow-hidden">
                      <img src={newRoomImage} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity">Change Image</div>
                    </div>
                  ) : (
                    <>
                      <ImageIcon size={22} className="text-gray-400 group-hover:text-blue-500 transition-colors" />
                      <div>
                        <p className="text-xs text-gray-600 font-semibold">Click to upload photo</p>
                        <p className="text-[9px] text-gray-400 mt-0.5">JPG, PNG, WEBP</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Name * */}
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold mb-1">Name *</label>
                <input 
                  type="text" 
                  value={newRoomName} 
                  onChange={(e) => setNewRoomName(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                  required
                />
              </div>

              {/* Price & Category */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Price (Rs.) *</label>
                  <input 
                    type="number" 
                    value={newRoomPrice} 
                    onChange={(e) => setNewRoomPrice(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Category</label>
                  <select 
                    value={newRoomBed}
                    onChange={(e) => setNewRoomBed(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-blue-500 transition-colors cursor-pointer"
                  >
                    <option value="Queen Bed">Queen Bed</option>
                    <option value="King Bed">King Bed</option>
                    <option value="Double Bed">Double Bed</option>
                    <option value="Single Bed">Single Bed</option>
                  </select>
                </div>
              </div>

              {/* Guests & Size */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Max Occupants</label>
                  <input 
                    type="number" 
                    value={newRoomGuests} 
                    onChange={(e) => setNewRoomGuests(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold mb-1">Room Size (m²)</label>
                  <input 
                    type="number" 
                    value={newRoomSize} 
                    onChange={(e) => setNewRoomSize(e.target.value)} 
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold mb-1">Description</label>
                <textarea 
                  value={newRoomDesc} 
                  onChange={(e) => setNewRoomDesc(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors h-16 resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="pt-4 flex gap-3 border-t border-gray-50">
                <button 
                  type="button" 
                  onClick={() => setIsEditRoomTypeOpen(false)}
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

      {/* Add New Physical Room Modal Window - Light Themed */}
      {isAddPhysRoomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsAddPhysRoomOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Add Physical Room</h3>
              <button onClick={() => setIsAddPhysRoomOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddPhysicalRoomSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Room Type Selection</label>
                <select 
                  value={physRoomTypeSelect}
                  onChange={(e) => setPhysRoomTypeSelect(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-colors cursor-pointer"
                >
                  {roomsList.map(type => (
                    <option key={type.name} value={type.name}>{type.name} Room</option>
                  ))}
                </select>
                <p className="text-[10px] text-gray-400 mt-3 leading-relaxed font-medium">
                  The room number will be generated automatically based on the next numerical index prefix for this room type.
                </p>
              </div>

              <div className="pt-4 flex gap-3 border-t border-gray-50">
                <button 
                  type="button" 
                  onClick={() => setIsAddPhysRoomOpen(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md"
                >
                  Add Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Warning Delete Confirmation Modal - Light Themed */}
      {isDeleteModalOpen && roomToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Delete Physical Room</h3>
                <p className="text-[10px] text-gray-400">Warning Action Confirmation</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed mb-5 font-medium">
              Are you sure you want to delete <span className="font-bold text-gray-900">Room {roomToDelete.roomNumber}</span>? 
              This will permanently remove it from the active hotel directories and availability tracking. This action cannot be undone.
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
                Delete Room
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
