import { useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { useAuth } from "../context/AuthContext";
import { resolveBookedByName } from "../utils/bookingHelpers";
import { 
  Plus, Search, Trash2, X, ChevronDown, ShieldAlert, Ban
} from "lucide-react";
import { demoHotelGuests, RESERVATION_STATUS_OPTIONS, normalizeReservationStatus, fmtCurrency } from "../data/mockData";
import { ActionMenu } from "./ActionMenu";
import { BookingSuccessModal } from "./BookingSuccessModal";
import { DateFilter } from "./DateFilter";

const emptyAddForm = () => ({
  guestName: "",
  checkInDate: "",
  checkInTime: "",
  duration: 2,
  adults: 2,
  children: 0,
  idDocument: "",
  nationality: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  email: "",
  vehicleNumbers: [""],
  selectedRoomType: "Standard",
  assignedRoomNo: "",
  advancePayment: "",
  advancePaymentMethod: "cash",
});

function formatDisplayDate(value) {
  if (!value) return "";
  const raw = String(value).includes("T") ? String(value) : `${value}T12:00:00`;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeLabel(timeValue) {
  if (!timeValue) return "";
  const [h, m] = String(timeValue).split(":").map(Number);
  if (Number.isNaN(h)) return timeValue;
  const d = new Date();
  d.setHours(h, m || 0, 0, 0);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function nextGuestId(reservationsList) {
  let max = 10000000;
  const consider = (id) => {
    const digits = String(id || "").replace(/\D/g, "");
    if (digits.length === 8) max = Math.max(max, Number(digits));
  };
  for (const res of reservationsList) consider(res.guestId);
  for (const g of demoHotelGuests) consider(g.guestId);
  return String(max + 1).padStart(8, "0");
}

function resolveBookingGuestId(guestName, reservationsList) {
  const name = guestName.trim().toLowerCase();
  const fromRes = reservationsList.find(
    (r) => (r.guestName || "").trim().toLowerCase() === name && r.guestId
  );
  if (fromRes?.guestId) return fromRes.guestId;
  const fromDemo = demoHotelGuests.find(
    (g) => g.guestName.toLowerCase() === name
  );
  if (fromDemo?.guestId) return fromDemo.guestId;
  return nextGuestId(reservationsList);
}

function parseBookCheckInDate(value) {
  if (!value) return new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    const parsed = new Date(`${value}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  const datePart = String(value || "").split(" · ")[0];
  const parsed = new Date(datePart);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function splitDateTime(value) {
  if (!value) return { date: "—", time: "" };
  const [date, time] = String(value).split(" · ");
  return { date: date || value, time: time || "" };
}

/** Industry-standard PMS status colors */
function statusBadgeClass(status) {
  const s = normalizeReservationStatus(status);
  if (s === "Pending") return "text-amber-700 bg-amber-50 border-amber-200";
  if (s === "Confirmed") return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (s === "Checked-in") return "text-blue-700 bg-blue-50 border-blue-200";
  if (s === "Checked-out") return "text-slate-600 bg-slate-50 border-slate-200";
  if (s === "No-show") return "text-orange-700 bg-orange-50 border-orange-200";
  return "text-red-700 bg-red-50 border-red-200"; // Cancelled
}

function statusSelectClass(status) {
  const s = normalizeReservationStatus(status);
  if (s === "Pending") return "text-amber-700 border-amber-200 bg-amber-50/80";
  if (s === "Confirmed") return "text-emerald-700 border-emerald-200 bg-emerald-50/80";
  if (s === "Checked-in") return "text-blue-700 border-blue-200 bg-blue-50/80";
  if (s === "Checked-out") return "text-slate-600 border-slate-200 bg-slate-50/80";
  if (s === "No-show") return "text-orange-700 border-orange-200 bg-orange-50/80";
  return "text-red-700 border-red-200 bg-red-50/80"; // Cancelled
}

export function Reservations() {
  const { user } = useAuth();
  const { 
    reservationsList, setReservationsList, 
    individualRoomsList = [],
    setIndividualRoomsList,
    blacklistedGuestIds = [],
    triggerToast 
  } = useOutletContext();
  
  const [filterStatus, setFilterStatus] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  
  // Interactive Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  const [selectedRes, setSelectedRes] = useState(null);
  const [resToDelete, setResToDelete] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // Add booking form (same guest fields as Rooms → Book Room)
  const [addForm, setAddForm] = useState(emptyAddForm);
  const [showGuestSuggestions, setShowGuestSuggestions] = useState(false);

  // Edit Booking Form states
  const [guestName, setGuestName] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState("Standard");
  const [assignedRoomNo, setAssignedRoomNo] = useState("");
  const [duration, setDuration] = useState(3);
  const [checkIn, setCheckIn] = useState("May 10, 2026");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  const updateAddField = (field, value) => {
    setAddForm((prev) => ({ ...prev, [field]: value }));
  };

  const canShowAvailableRooms = Boolean(
    addForm.checkInDate && addForm.checkInTime
  );

  const availableRoomsForAdd = useMemo(() => {
    if (!canShowAvailableRooms) return [];
    const selectedDay = formatDisplayDate(addForm.checkInDate);
    const blockedStatuses = new Set(["Pending", "Confirmed", "Checked-in"]);
    const reservedNumbers = new Set(
      reservationsList
        .filter((r) => {
          if (!blockedStatuses.has(String(normalizeReservationStatus(r.status)))) return false;
          const { date } = splitDateTime(r.checkIn);
          return date === selectedDay;
        })
        .map((r) => String(r.room || "").split(" ").pop())
        .filter(Boolean)
    );
    return individualRoomsList.filter(
      (r) =>
        r.type.toLowerCase() === addForm.selectedRoomType.toLowerCase() &&
        r.status === "Available" &&
        !reservedNumbers.has(String(r.roomNumber))
    );
  }, [
    canShowAvailableRooms,
    individualRoomsList,
    addForm.selectedRoomType,
    addForm.checkInDate,
    reservationsList,
  ]);

  // Get physical available rooms list based on type (edit modal)
  const availableRoomsForType = individualRoomsList.filter(
    (r) => r.type.toLowerCase() === selectedRoomType.toLowerCase() && r.status === "Available"
  );

  const registeredGuests = useMemo(() => {
    const map = new Map();

    const upsert = (profile) => {
      const name = (profile.guestName || "").trim();
      if (!name) return;
      const key = name.toLowerCase();
      const next = {
        guestId: profile.guestId || "",
        guestName: name,
        phone: profile.phone || "",
        email: profile.email || "",
        idDocument: profile.idDocument || "",
        nationality: profile.nationality || "",
        emergencyContactName: profile.emergencyContactName || "",
        emergencyContactPhone: profile.emergencyContactPhone || "",
        adults: profile.adults != null ? Number(profile.adults) : undefined,
        children: profile.children != null ? Number(profile.children) : undefined,
        vehicleNumbers:
          Array.isArray(profile.vehicleNumbers) && profile.vehicleNumbers.length
            ? profile.vehicleNumbers
            : [""],
      };
      const existing = map.get(key);
      if (!existing) {
        map.set(key, next);
      } else {
        map.set(key, {
          guestId: existing.guestId || next.guestId,
          guestName: existing.guestName || next.guestName,
          phone: existing.phone || next.phone,
          email: existing.email || next.email,
          idDocument: existing.idDocument || next.idDocument,
          nationality: existing.nationality || next.nationality,
          emergencyContactName: existing.emergencyContactName || next.emergencyContactName,
          emergencyContactPhone: existing.emergencyContactPhone || next.emergencyContactPhone,
          adults: existing.adults != null ? existing.adults : next.adults,
          children: existing.children != null ? existing.children : next.children,
          vehicleNumbers:
            existing.vehicleNumbers?.some((v) => v?.trim())
              ? existing.vehicleNumbers
              : next.vehicleNumbers,
        });
      }
    };

    demoHotelGuests.forEach(upsert);
    reservationsList.forEach(upsert);

    return Array.from(map.values()).sort((a, b) => a.guestName.localeCompare(b.guestName));
  }, [reservationsList]);

  const guestSuggestions = useMemo(() => {
    const q = addForm.guestName.trim().toLowerCase();
    if (q.length < 1) return [];
    return registeredGuests
      .filter((g) => g.guestName.toLowerCase().includes(q))
      .slice(0, 6);
  }, [addForm.guestName, registeredGuests]);

  const blacklistSet = useMemo(() => new Set(blacklistedGuestIds), [blacklistedGuestIds]);
  const isGuestBlacklisted = (guestId) => !!guestId && blacklistSet.has(guestId);
  const bookingGuestBlacklisted = useMemo(() => {
    const name = addForm.guestName.trim().toLowerCase();
    if (!name) return false;
    const match = registeredGuests.find((g) => g.guestName.toLowerCase() === name);
    return match ? isGuestBlacklisted(match.guestId) : false;
  }, [addForm.guestName, registeredGuests, blacklistSet]);

  const selectPastGuest = (guest) => {
    setAddForm((prev) => ({
      ...prev,
      guestName: guest.guestName,
      email: guest.email || "",
      idDocument: guest.idDocument || "",
      nationality: guest.nationality || "",
      emergencyContactName: guest.emergencyContactName || "",
      emergencyContactPhone: guest.emergencyContactPhone || guest.phone || "",
      adults: guest.adults != null ? Number(guest.adults) : prev.adults,
      children: guest.children != null ? Number(guest.children) : prev.children,
      vehicleNumbers:
        guest.vehicleNumbers?.length && guest.vehicleNumbers.some((v) => v?.trim())
          ? [...guest.vehicleNumbers]
          : [""],
    }));
    setShowGuestSuggestions(false);
  };

  const updateAddVehicle = (index, value) => {
    setAddForm((prev) => ({
      ...prev,
      vehicleNumbers: prev.vehicleNumbers.map((v, i) => (i === index ? value : v)),
    }));
  };

  const addVehicle = () => {
    setAddForm((prev) => ({
      ...prev,
      vehicleNumbers: [...prev.vehicleNumbers, ""],
    }));
  };

  const removeVehicle = (index) => {
    setAddForm((prev) => ({
      ...prev,
      vehicleNumbers:
        prev.vehicleNumbers.length <= 1
          ? prev.vehicleNumbers
          : prev.vehicleNumbers.filter((_, i) => i !== index),
    }));
  };

  const openAddModal = () => {
    setAddForm(emptyAddForm());
    setShowGuestSuggestions(false);
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    setShowGuestSuggestions(false);
    setAddForm(emptyAddForm());
  };

  // Handle Add New Booking — same guest profile as Rooms → Book Room
  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!addForm.guestName.trim()) return;
    if (!addForm.checkInDate || !addForm.checkInTime) {
      triggerToast("housekeeping", "Check-in Required", "Enter check-in date and time to continue");
      return;
    }
    if (!addForm.assignedRoomNo) {
      triggerToast("housekeeping", "Select a Room", "Choose an available room for that date and time");
      return;
    }

    const checkInDate = parseBookCheckInDate(addForm.checkInDate);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkInDate.getDate() + Number(addForm.duration));
    const formattedCheckOut = `${formatDisplayDate(checkOutDate)} · 11:00 AM`;
    const checkInValue = `${formatDisplayDate(addForm.checkInDate)} · ${formatTimeLabel(addForm.checkInTime)}`;

    const guestId = resolveBookingGuestId(addForm.guestName, reservationsList);
    const bookingId = "LG-" + Math.floor(10000 + Math.random() * 90000);
    const vehicles = addForm.vehicleNumbers.map((v) => v.trim()).filter(Boolean);
    const past = registeredGuests.find(
      (g) => g.guestName.toLowerCase() === addForm.guestName.trim().toLowerCase()
    );
    const advance = Math.max(0, Number(addForm.advancePayment) || 0);
    const bookedAt = new Date();

    const newRes = {
      id: `res-${Date.now()}`,
      guestId,
      guestName: addForm.guestName.trim(),
      bookingId,
      room: `${addForm.selectedRoomType} ${addForm.assignedRoomNo}`,
      request: "None",
      duration: Number(addForm.duration),
      checkIn: checkInValue,
      checkOut: formattedCheckOut,
      status: "Pending",
      bookedAt: bookedAt.toISOString(),
      adults: Math.max(1, Number(addForm.adults) || 1),
      children: Math.max(0, Number(addForm.children) || 0),
      phone: past?.phone || "",
      email: (addForm.email || past?.email || "").trim(),
      idDocument: addForm.idDocument.trim(),
      nationality: addForm.nationality.trim(),
      emergencyContactName: addForm.emergencyContactName.trim(),
      emergencyContactPhone: addForm.emergencyContactPhone.trim(),
      vehicleNumbers: vehicles,
      advancePayment: advance,
      advancePaymentMethod: advance > 0 ? addForm.advancePaymentMethod : undefined,
      complaints: [],
      bookedBy: resolveBookedByName(user),
    };

    setReservationsList((prev) => [newRes, ...prev]);

    if (setIndividualRoomsList) {
      const targetRoom = individualRoomsList.find(
        (r) =>
          r.type.toLowerCase() === addForm.selectedRoomType.toLowerCase() &&
          r.roomNumber === addForm.assignedRoomNo
      );
      if (targetRoom) {
        setIndividualRoomsList((prev) =>
          prev.map((r) =>
            r.id === targetRoom.id ? { ...r, status: "Reserved" } : r
          )
        );
      }
    }

    closeAddModal();
    setBookingSuccess(newRes);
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
    const status = normalizeReservationStatus(res.status);
    const matchesStatus =
      filterStatus === "All" ||
      String(status).toLowerCase() === filterStatus.toLowerCase();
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
          { label: "Total Bookings", value: reservationsList.length, valColor: "text-gray-800" },
          { label: "Active Stay (Checked-in)", value: reservationsList.filter(r => normalizeReservationStatus(r.status) === "Checked-in").length, valColor: "text-emerald-600" },
          { label: "Confirmed & Pending", value: reservationsList.filter(r => {
            const s = normalizeReservationStatus(r.status);
            return s === "Confirmed" || s === "Pending";
          }).length, valColor: "text-blue-600" },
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
            onClick={openAddModal}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={12} /> Add New Booking
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 border-b border-gray-100 pb-px">
        {["All", ...RESERVATION_STATUS_OPTIONS].map((statusOption) => (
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

      {/* Reservations Table */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Booking ID</th>
                <th className="py-3 px-4 text-center">Guest Name</th>
                <th className="py-3 px-4 text-center">Assigned Room</th>
                <th className="py-3 px-4 text-center">Check-In</th>
                <th className="py-3 px-4 text-center">Check-Out</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-gray-400 font-semibold">No reservations found</td>
                </tr>
              ) : (
                filteredReservations.map((res) => {
                  const checkIn = splitDateTime(res.checkIn);
                  const checkOut = splitDateTime(res.checkOut);
                  return (
                  <tr key={res.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 text-gray-500 font-bold text-center font-sans">
                      {res.bookingId}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{res.guestName}</td>
                    <td className="py-3.5 px-4 font-bold text-center">
                      <div className="flex items-center gap-1 justify-center text-blue-500">
                        <span>{res.room}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                      <div className="text-xs font-bold">{checkIn.date}</div>
                      <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                        {checkIn.time || "2:00 PM"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                      <div className="text-xs font-bold">{checkOut.date}</div>
                      <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                        {checkOut.time || "11:00 AM"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-block relative">
                        <select 
                          value={normalizeReservationStatus(res.status)}
                          onChange={(e) => handleStatusChange(res.id, e.target.value)}
                          className={`text-center pl-5 pr-7 py-0.5 rounded-lg text-[10px] font-bold border transition-all appearance-none cursor-pointer outline-none select-none ${statusSelectClass(res.status)}`}
                        >
                          {RESERVATION_STATUS_OPTIONS.map((opt) => (
                            <option
                              key={opt}
                              value={opt}
                              className="bg-white text-gray-800 font-sans font-semibold text-center text-[10px]"
                            >
                              {opt}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={8} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 text-gray-400" />
                      </div>
                    </td>
                    
                    <td className="py-3.5 px-4 text-center">
                      <ActionMenu
                        open={activeMenuId === res.id}
                        position={menuPosition}
                        onClose={() => setActiveMenuId(null)}
                        onToggle={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setMenuPosition({
                            top: rect.top + rect.height / 2,
                            left: rect.left,
                          });
                          setActiveMenuId(activeMenuId === res.id ? null : res.id);
                        }}
                        onView={() => handleViewClick(res)}
                        onEdit={() => handleEditClick(res)}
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

      {/* Add New Booking Modal — same guest data as Rooms → Book Room */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={closeAddModal} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Add New Booking
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Guest details and stay information
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form onSubmit={handleAddSubmit} className="flex-1 overflow-y-auto flex flex-col min-h-0">
              <div className="px-6 sm:px-8 py-6 space-y-4 flex-1">
                <div className="relative">
                  <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                    Guest Name
                  </label>
                  <input
                    type="text"
                    value={addForm.guestName}
                    onChange={(e) => {
                      updateAddField("guestName", e.target.value);
                      setShowGuestSuggestions(true);
                    }}
                    onFocus={() => setShowGuestSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowGuestSuggestions(false), 150)}
                    placeholder="Start typing to find a past guest…"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                    required
                    autoComplete="off"
                  />
                  {showGuestSuggestions && guestSuggestions.length > 0 && (
                    <ul className="absolute left-0 right-0 top-full mt-1 z-20 bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden max-h-40 overflow-y-auto">
                      {guestSuggestions.map((guest) => (
                        <li key={guest.guestName}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => selectPastGuest(guest)}
                            className="w-full text-left px-4 py-2.5 text-xs text-gray-800 hover:bg-purple-50 hover:text-purple-700 transition-colors cursor-pointer"
                          >
                            <span className="font-semibold inline-flex items-center gap-1.5">
                              {guest.guestName}
                              {isGuestBlacklisted(guest.guestId) && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md border text-red-700 bg-red-50 border-red-200">
                                  <Ban size={9} /> Blacklisted
                                </span>
                              )}
                            </span>
                            {(guest.nationality || guest.idDocument) && (
                              <span className="block text-[10px] text-gray-400 mt-0.5">
                                {[guest.nationality, guest.idDocument].filter(Boolean).join(" · ")}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {bookingGuestBlacklisted && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5">
                    <ShieldAlert size={16} className="text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-red-700">Blacklisted Guest</p>
                      <p className="text-[10px] text-red-600/80 font-medium mt-0.5">
                        This guest is flagged as blacklisted. Proceed with caution before confirming the booking.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Check-in Date *
                    </label>
                    <DateFilter
                      variant="field"
                      value={addForm.checkInDate}
                      onChange={(date) => {
                        setAddForm((prev) => ({
                          ...prev,
                          checkInDate: date,
                          assignedRoomNo: "",
                        }));
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Check-in Time *
                    </label>
                    <input
                      type="time"
                      value={addForm.checkInTime}
                      onChange={(e) => {
                        const time = e.target.value;
                        setAddForm((prev) => ({
                          ...prev,
                          checkInTime: time,
                          assignedRoomNo: "",
                        }));
                      }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors font-sans"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Room Type
                    </label>
                    <select
                      value={addForm.selectedRoomType}
                      onChange={(e) => {
                        const type = e.target.value;
                        setAddForm((prev) => ({
                          ...prev,
                          selectedRoomType: type,
                          assignedRoomNo: "",
                        }));
                      }}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer"
                    >
                      <option value="Standard">Standard</option>
                      <option value="Deluxe">Deluxe</option>
                      <option value="Suite">Suite</option>
                      <option value="Single">Single</option>
                      <option value="Family">Family</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Available Rooms
                    </label>
                    {!canShowAvailableRooms ? (
                      <div className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-400 font-semibold">
                        Enter check-in date and time first
                      </div>
                    ) : availableRoomsForAdd.length === 0 ? (
                      <div className="w-full bg-rose-50/60 border border-rose-100 rounded-xl px-4 py-2.5 text-xs text-rose-600 font-semibold">
                        No available rooms for this date and time
                      </div>
                    ) : (
                      <select
                        value={addForm.assignedRoomNo}
                        onChange={(e) => updateAddField("assignedRoomNo", e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer"
                        required
                      >
                        <option value="">Select room…</option>
                        {availableRoomsForAdd.map((r) => (
                          <option key={r.id} value={r.roomNumber}>
                            Room {r.roomNumber}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Nights
                    </label>
                    <input
                      type="number"
                      value={addForm.duration}
                      onChange={(e) => updateAddField("duration", e.target.value)}
                      min="1"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={addForm.email}
                      onChange={(e) => updateAddField("email", e.target.value)}
                      placeholder="guest@email.com"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Adults *
                    </label>
                    <input
                      type="number"
                      value={addForm.adults}
                      onChange={(e) =>
                        updateAddField("adults", Math.max(1, Number(e.target.value) || 1))
                      }
                      min="1"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Children
                    </label>
                    <input
                      type="number"
                      value={addForm.children}
                      onChange={(e) =>
                        updateAddField("children", Math.max(0, Number(e.target.value) || 0))
                      }
                      min="0"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Advance Payment (LKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={addForm.advancePayment}
                      onChange={(e) => updateAddField("advancePayment", e.target.value)}
                      placeholder="0"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors font-sans placeholder-gray-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Payment Method
                    </label>
                    <select
                      value={addForm.advancePaymentMethod}
                      onChange={(e) => updateAddField("advancePaymentMethod", e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-700 outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="bank transfer">Bank Transfer</option>
                      <option value="mobile">Mobile</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      NIC or Passport
                    </label>
                    <input
                      type="text"
                      value={addForm.idDocument}
                      onChange={(e) => updateAddField("idDocument", e.target.value)}
                      placeholder="e.g. 199012345678 or N1234567"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Nationality
                    </label>
                    <input
                      type="text"
                      value={addForm.nationality}
                      onChange={(e) => updateAddField("nationality", e.target.value)}
                      placeholder="e.g. Sri Lankan"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Emergency Contact Name
                    </label>
                    <input
                      type="text"
                      value={addForm.emergencyContactName}
                      onChange={(e) => updateAddField("emergencyContactName", e.target.value)}
                      placeholder="e.g. Maria Jussy"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Emergency Contact Number
                    </label>
                    <input
                      type="text"
                      value={addForm.emergencyContactPhone}
                      onChange={(e) => updateAddField("emergencyContactPhone", e.target.value)}
                      placeholder="e.g. +94 77 000 0000"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                      Vehicle Number
                    </label>
                    <button
                      type="button"
                      onClick={addVehicle}
                      className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm"
                    >
                      <Plus size={10} /> Add Vehicle
                    </button>
                  </div>
                  <div className="space-y-2">
                    {addForm.vehicleNumbers.map((vehicle, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={vehicle}
                          onChange={(e) => updateAddVehicle(index, e.target.value)}
                          placeholder="e.g. WP CAB-1234"
                          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                        />
                        {addForm.vehicleNumbers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeVehicle(index)}
                            className="shrink-0 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                            aria-label="Remove vehicle"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex gap-2 justify-end shrink-0 bg-white">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="px-4 py-2.5 text-xs text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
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
              <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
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

      {/* View Booking Details — standard view-detail shell, no sub-tabs */}
      {isViewModalOpen && selectedRes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setIsViewModalOpen(false)}
          />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Booking Details
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                    {selectedRes.bookingId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-5">
              <div className="flex items-start justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50/60 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900">{selectedRes.guestName}</p>
                  <p className="text-[10px] text-gray-400 font-medium mt-1 font-sans">
                    {[
                      selectedRes.guestId ? `SKU - ${selectedRes.guestId}` : null,
                      selectedRes.phone || null,
                      selectedRes.nationality || null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Guest contact details not on file"}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeClass(
                    selectedRes.status
                  )}`}
                >
                  {normalizeReservationStatus(selectedRes.status)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  ["Booking ID", selectedRes.bookingId],
                  ["Booked By", selectedRes.bookedBy || "—"],
                  ["Assigned Room", selectedRes.room],
                  ["Check-In", selectedRes.checkIn],
                  ["Check-Out", selectedRes.checkOut],
                  [
                    "Duration",
                    `${selectedRes.duration} night${selectedRes.duration === 1 ? "" : "s"}`,
                  ],
                  ["Adults", selectedRes.adults != null ? selectedRes.adults : "—"],
                  ["Children", selectedRes.children != null ? selectedRes.children : "—"],
                  [
                    "Advance Payment",
                    selectedRes.advancePayment != null && Number(selectedRes.advancePayment) > 0
                      ? `${fmtCurrency(Number(selectedRes.advancePayment))}${
                          selectedRes.advancePaymentMethod
                            ? ` · ${selectedRes.advancePaymentMethod}`
                            : ""
                        }`
                      : "—",
                  ],
                  [
                    "Special Request",
                    selectedRes.request && selectedRes.request !== "None"
                      ? selectedRes.request
                      : "—",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="bg-gray-50/80 border border-gray-100 rounded-xl px-3.5 py-2.5"
                  >
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">
                      {label}
                    </p>
                    <p className="text-gray-800 font-semibold mt-1 break-words">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsViewModalOpen(false)}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md cursor-pointer"
              >
                Close
              </button>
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

      <BookingSuccessModal
        open={!!bookingSuccess}
        booking={bookingSuccess}
        onClose={() => setBookingSuccess(null)}
        triggerToast={triggerToast}
      />

    </div>
  );
}
