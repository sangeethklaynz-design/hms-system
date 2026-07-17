import { useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { useAuth } from "../context/AuthContext";
import { resolveBookedByName } from "../utils/bookingHelpers";
import { 
  Bed, Users, Plus, X, Image as ImageIcon, Trash2, Edit, AlertTriangle, Ban, ShieldAlert
} from "lucide-react";
import { fmtCurrency, demoHotelGuests } from "../data/mockData";
import { BookingSuccessModal } from "./BookingSuccessModal";
import { DateFilter } from "./DateFilter";

const BED_OPTIONS = ["Queen Bed", "King Bed", "Double Bed", "Single Bed"];
const ROOM_STATUS_OPTIONS = [
  "Available",
  "Reserved",
  "Occupied",
  "Cleaning",
  "Maintenance",
  "Out of service",
];

function normalizeRoomStatus(status) {
  if (!status || status === "Unavailable") return "Out of service";
  if (ROOM_STATUS_OPTIONS.includes(status)) return status;
  return "Out of service";
}

function isRoomBookable(status) {
  return normalizeRoomStatus(status) === "Available";
}

function roomStatusBadgeClass(status) {
  const s = normalizeRoomStatus(status);
  if (s === "Available") return "text-emerald-600 bg-emerald-50 border-emerald-100";
  if (s === "Reserved") return "text-indigo-600 bg-indigo-50 border-indigo-100";
  if (s === "Occupied") return "text-purple-600 bg-purple-50 border-purple-100";
  if (s === "Cleaning") return "text-cyan-600 bg-cyan-50 border-cyan-100";
  if (s === "Maintenance") return "text-amber-600 bg-amber-50 border-amber-100";
  return "text-rose-600 bg-rose-50 border-rose-100";
}

const FACILITY_OPTIONS = [
  "TV",
  "Bathtub",
  "Jacuzzi",
  "Mini Bar",
  "Wi-Fi",
  "Air Conditioning",
  "Balcony",
  "Safe",
  "Coffee Maker",
  "Work Desk",
  "Ocean View",
  "Room Service",
  "Shower",
  "Hair Dryer",
];
const emptyBookForm = () => ({
  guestName: "",
  checkInDate: new Date().toISOString().slice(0, 10),
  duration: 2,
  assignedRoomId: "",
  adults: 2,
  children: 0,
  email: "",
  idDocument: "",
  nationality: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  vehicleNumbers: [""],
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

function formatDisplayTime(date = new Date()) {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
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

function formatBedsLabel(beds) {
  return (beds || [])
    .filter((b) => Number(b.qty) > 0 && b.type)
    .map((b) => {
      const qty = Number(b.qty) || 1;
      if (qty === 1) return b.type;
      const plural = b.type.replace(/ Bed$/i, " Beds");
      return `${qty} ${plural}`;
    })
    .join(" + ") || "Queen Bed";
}

function parseBeds(bedType) {
  if (Array.isArray(bedType) && bedType.length) {
    return bedType.map((b) => ({
      type: b.type || "Queen Bed",
      qty: Number(b.qty) || 1,
    }));
  }
  if (!bedType || typeof bedType !== "string") {
    return [{ type: "Queen Bed", qty: 1 }];
  }

  return bedType.split(/\s*\+\s*/).map((part) => {
    const trimmed = part.trim();
    const counted = trimmed.match(/^(\d+)\s+(.+)$/i);
    let rawType = counted ? counted[2] : trimmed;
    const qty = counted ? Number(counted[1]) : 1;

    rawType = rawType
      .replace(/Beds$/i, "Bed")
      .replace(/King'?s Bed/i, "King Bed")
      .replace(/^1\s+/i, "");

    let type = BED_OPTIONS.find((opt) => opt.toLowerCase() === rawType.toLowerCase());
    if (!type) {
      if (/king/i.test(rawType)) type = "King Bed";
      else if (/queen/i.test(rawType)) type = "Queen Bed";
      else if (/double/i.test(rawType)) type = "Double Bed";
      else if (/single/i.test(rawType)) type = "Single Bed";
      else type = "Queen Bed";
    }

    return { type, qty: qty > 0 ? qty : 1 };
  });
}

export function Rooms() {
  const { user } = useAuth();
  const isReception = user?.role === "Reception";
  const { 
    roomsList, setRoomsList, 
    reservationsList, setReservationsList, 
    individualRoomsList, setIndividualRoomsList,
    blacklistedGuestIds = [],
    triggerToast 
  } = useOutletContext();
  
  const [filterType, setFilterType] = useState("All");
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showGuestSuggestions, setShowGuestSuggestions] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  
  // Book modal form state
  const [bookForm, setBookForm] = useState(emptyBookForm);

  const updateBookField = (field, value) => {
    setBookForm((prev) => ({ ...prev, [field]: value }));
  };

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
            : profile.vehicleNumber
              ? [profile.vehicleNumber]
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
    const q = bookForm.guestName.trim().toLowerCase();
    if (q.length < 1) return [];
    return registeredGuests
      .filter((g) => g.guestName.toLowerCase().includes(q))
      .slice(0, 6);
  }, [bookForm.guestName, registeredGuests]);

  const blacklistSet = useMemo(() => new Set(blacklistedGuestIds), [blacklistedGuestIds]);
  const isGuestBlacklisted = (guestId) => !!guestId && blacklistSet.has(guestId);
  const bookingGuestBlacklisted = useMemo(() => {
    const name = bookForm.guestName.trim().toLowerCase();
    if (!name) return false;
    const match = registeredGuests.find((g) => g.guestName.toLowerCase() === name);
    return match ? isGuestBlacklisted(match.guestId) : false;
  }, [bookForm.guestName, registeredGuests, blacklistSet]);

  const selectPastGuest = (guest) => {
    setBookForm((prev) => ({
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

  const updateVehicle = (index, value) => {
    setBookForm((prev) => ({
      ...prev,
      vehicleNumbers: prev.vehicleNumbers.map((v, i) => (i === index ? value : v)),
    }));
  };

  const addVehicle = () => {
    setBookForm((prev) => ({
      ...prev,
      vehicleNumbers: [...prev.vehicleNumbers, ""],
    }));
  };

  const removeVehicle = (index) => {
    setBookForm((prev) => ({
      ...prev,
      vehicleNumbers:
        prev.vehicleNumbers.length <= 1
          ? prev.vehicleNumbers
          : prev.vehicleNumbers.filter((_, i) => i !== index),
    }));
  };
  // Create Room modal form state
  const [isAddRoomOpen, setIsAddRoomOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomPrice, setNewRoomPrice] = useState(15000);
  const [newRoomGuests, setNewRoomGuests] = useState(2);
  const [newRoomSize, setNewRoomSize] = useState(25);
  const [newRoomBeds, setNewRoomBeds] = useState([{ type: "Queen Bed", qty: 1 }]);
  const [newRoomFacilities, setNewRoomFacilities] = useState([]);
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [newRoomImage, setNewRoomImage] = useState("");

  // Edit Room Type state
  const [isEditRoomTypeOpen, setIsEditRoomTypeOpen] = useState(false);
  const [editingRoomType, setEditingRoomType] = useState(null);
  const [editModalTab, setEditModalTab] = useState("details"); // "details" | "directory"

  // Add physical room modal & custom delete modal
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
      (r) => r.type.toLowerCase() === typeName.toLowerCase() && isRoomBookable(r.status)
    ).length;
  };

  const availableRoomsForBooking = useMemo(() => {
    if (!selectedRoom) return [];
    return individualRoomsList
      .filter(
        (r) =>
          r.type.toLowerCase() === selectedRoom.name.toLowerCase() &&
          isRoomBookable(r.status)
      )
      .sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber)));
  }, [individualRoomsList, selectedRoom]);

  const handleBookClick = (room) => {
    setSelectedRoom(room);
    const available = individualRoomsList
      .filter(
        (r) =>
          r.type.toLowerCase() === room.name.toLowerCase() &&
          isRoomBookable(r.status)
      )
      .sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber)));
    setBookForm({
      ...emptyBookForm(),
      assignedRoomId: available[0]?.id || "",
    });
    setShowGuestSuggestions(false);
    setIsBookModalOpen(true);
  };

  const handleConfirmBook = (e) => {
    e.preventDefault();
    if (!bookForm.guestName.trim()) return;
    if (!bookForm.assignedRoomId) {
      triggerToast("housekeeping", "Select a Room", "Choose an available room before booking");
      return;
    }
    if (!bookForm.checkInDate) {
      triggerToast("housekeeping", "Check-in Date", "Please select a check-in date");
      return;
    }

    const physicalRoom = individualRoomsList.find((r) => r.id === bookForm.assignedRoomId);
    if (!physicalRoom || !isRoomBookable(physicalRoom.status)) {
      triggerToast("housekeeping", "Room Unavailable", "That room is no longer available");
      return;
    }

    const bookedAt = new Date();
    const checkInDate = parseBookCheckInDate(bookForm.checkInDate);
    const checkOutDate = new Date(checkInDate);
    checkOutDate.setDate(checkInDate.getDate() + Number(bookForm.duration));
    const formattedCheckOut =
      formatDisplayDate(checkOutDate) + " · 11:00 AM";

    // UI collects date only; record the exact booking-completion time on check-in
    const checkInValue = `${formatDisplayDate(bookForm.checkInDate)} · ${formatDisplayTime(bookedAt)}`;

    const guestId = resolveBookingGuestId(bookForm.guestName, reservationsList);
    const bookingId = "LG-" + Math.floor(10000 + Math.random() * 90000);
    const vehicles = bookForm.vehicleNumbers.map((v) => v.trim()).filter(Boolean);
    const past = registeredGuests.find(
      (g) => g.guestName.toLowerCase() === bookForm.guestName.trim().toLowerCase()
    );
    const roomLabel = `${selectedRoom.name} ${physicalRoom.roomNumber}`;
    const newRes = {
      id: `res-${Date.now()}`,
      guestId,
      guestName: bookForm.guestName.trim(),
      bookingId,
      room: roomLabel,
      request: "None",
      duration: Number(bookForm.duration),
      checkIn: checkInValue,
      checkOut: formattedCheckOut,
      status: "Pending",
      bookedAt: bookedAt.toISOString(),
      adults: Math.max(1, Number(bookForm.adults) || 1),
      children: Math.max(0, Number(bookForm.children) || 0),
      email: (bookForm.email || past?.email || "").trim(),
      phone: past?.phone || "",
      idDocument: bookForm.idDocument.trim(),
      nationality: bookForm.nationality.trim(),
      emergencyContactName: bookForm.emergencyContactName.trim(),
      emergencyContactPhone: bookForm.emergencyContactPhone.trim(),
      vehicleNumbers: vehicles,
      complaints: [],
      bookedBy: resolveBookedByName(user),
    };

    setReservationsList(prev => [newRes, ...prev]);
    setIndividualRoomsList((prev) =>
      prev.map((r) =>
        r.id === physicalRoom.id ? { ...r, status: "Reserved" } : r
      )
    );

    setBookForm(emptyBookForm());
    setShowGuestSuggestions(false);
    setIsBookModalOpen(false);
    setBookingSuccess(newRes);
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
      bedType: formatBedsLabel(newRoomBeds),
      facilities: newRoomFacilities.filter(Boolean),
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
    setNewRoomBeds([{ type: "Queen Bed", qty: 1 }]);
    setNewRoomFacilities([]);
    setNewRoomDesc("");
    setNewRoomImage("");
  };

  const handleEditRoomTypeClick = (roomType) => {
    setEditingRoomType(roomType);
    setNewRoomName(roomType.name);
    setNewRoomPrice(roomType.price);
    setNewRoomGuests(roomType.guests);
    setNewRoomSize(roomType.size);
    setNewRoomBeds(parseBeds(roomType.bedType));
    setNewRoomFacilities(
      Array.isArray(roomType.facilities) ? [...roomType.facilities] : []
    );
    setNewRoomDesc(roomType.description);
    setNewRoomImage(roomType.image);
    setEditModalTab("details");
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
          bedType: formatBedsLabel(newRoomBeds),
          facilities: newRoomFacilities.filter(Boolean),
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
    setNewRoomBeds([{ type: "Queen Bed", qty: 1 }]);
    setNewRoomFacilities([]);
    setNewRoomDesc("");
    setNewRoomImage("");
  };

  const updateBedRow = (index, field, value) => {
    setNewRoomBeds((prev) =>
      prev.map((bed, i) => (i === index ? { ...bed, [field]: value } : bed))
    );
  };

  const addBedRow = () => {
    setNewRoomBeds((prev) => [...prev, { type: "Queen Bed", qty: 1 }]);
  };

  const removeBedRow = (index) => {
    setNewRoomBeds((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const updateFacilityRow = (index, value) => {
    setNewRoomFacilities((prev) =>
      prev.map((f, i) => (i === index ? value : f))
    );
  };

  const addFacilityRow = () => {
    const used = new Set(newRoomFacilities.filter(Boolean));
    const next = FACILITY_OPTIONS.find((opt) => !used.has(opt)) || FACILITY_OPTIONS[0];
    setNewRoomFacilities((prev) => [...prev, next]);
  };

  const removeFacilityRow = (index) => {
    setNewRoomFacilities((prev) => prev.filter((_, i) => i !== index));
  };

  const renderBedTypeEditor = (focusClass = "focus:border-blue-500") => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[10px] text-gray-500 font-semibold">Bed Type</label>
        <button
          type="button"
          onClick={addBedRow}
          className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm"
        >
          <Plus size={10} /> Add Bed
        </button>
      </div>
      <div className="space-y-2">
        {newRoomBeds.map((bed, index) => (
          <div key={index} className="flex items-center gap-2">
            <select
              value={bed.type}
              onChange={(e) => updateBedRow(index, "type", e.target.value)}
              className={`flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white ${focusClass} transition-colors cursor-pointer`}
            >
              {BED_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={bed.qty}
              onChange={(e) => updateBedRow(index, "qty", Math.max(1, Number(e.target.value) || 1))}
              className={`w-16 bg-gray-50 border border-gray-200 rounded-xl px-2 py-2.5 text-xs text-gray-800 outline-none focus:bg-white ${focusClass} transition-colors text-center`}
              title="Quantity"
            />
            <button
              type="button"
              onClick={() => removeBedRow(index)}
              disabled={newRoomBeds.length <= 1}
              className={`p-2 rounded-xl transition-colors ${
                newRoomBeds.length <= 1
                  ? "text-gray-300 cursor-not-allowed"
                  : "text-red-500 hover:bg-red-50 cursor-pointer"
              }`}
              title="Remove bed"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderFacilitiesEditor = (focusClass = "focus:border-blue-500") => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[10px] text-gray-500 font-semibold">Facilities</label>
        <button
          type="button"
          onClick={addFacilityRow}
          disabled={newRoomFacilities.length >= FACILITY_OPTIONS.length}
          className={`inline-flex items-center gap-1 border font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all shadow-sm ${
            newRoomFacilities.length >= FACILITY_OPTIONS.length
              ? "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
              : "bg-purple-50 hover:bg-purple-100 text-purple-600 border-purple-100 cursor-pointer"
          }`}
        >
          <Plus size={10} /> Add Facility
        </button>
      </div>
      {newRoomFacilities.length === 0 ? (
        <p className="text-[10px] text-gray-400 font-medium py-1">
          No facilities added yet. Use Add Facility to include TV, bathtub, jacuzzi, and more.
        </p>
      ) : (
        <div className="space-y-2">
          {newRoomFacilities.map((facility, index) => {
            const usedElsewhere = new Set(
              newRoomFacilities.filter((_, i) => i !== index && _)
            );
            return (
              <div key={index} className="flex items-center gap-2">
                <select
                  value={facility}
                  onChange={(e) => updateFacilityRow(index, e.target.value)}
                  className={`flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white ${focusClass} transition-colors cursor-pointer`}
                >
                  {FACILITY_OPTIONS.filter(
                    (opt) => opt === facility || !usedElsewhere.has(opt)
                  ).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeFacilityRow(index)}
                  className="p-2 rounded-xl transition-colors text-red-500 hover:bg-red-50 cursor-pointer"
                  title="Remove facility"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const handleAddPhysicalRoom = (typeName) => {
    if (!typeName) return;
    const nextRoomNo = generateNextRoomNumber(typeName);
    const newPhysRoom = {
      id: `pr-${Date.now()}`,
      roomNumber: nextRoomNo,
      type: typeName,
      status: "Available",
    };
    setIndividualRoomsList((prev) => [...prev, newPhysRoom]);
    triggerToast("booking", "Room Registered", `Room ${nextRoomNo} (${typeName}) added to directory.`);
  };

  const handleSetRoomStatus = (id, status) => {
    const nextStatus = normalizeRoomStatus(status);
    setIndividualRoomsList((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        triggerToast(
          "housekeeping",
          "Room Status Updated",
          `Room ${r.roomNumber} set to ${nextStatus}`
        );
        return { ...r, status: nextStatus };
      })
    );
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

  const editTypeRooms = editingRoomType
    ? individualRoomsList.filter(r => r.type.toLowerCase() === editingRoomType.name.toLowerCase())
    : [];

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
            onClick={() => {
              setNewRoomName("");
              setNewRoomPrice(15000);
              setNewRoomGuests(2);
              setNewRoomSize(25);
              setNewRoomBeds([{ type: "Queen Bed", qty: 1 }]);
              setNewRoomFacilities([]);
              setNewRoomDesc("");
              setNewRoomImage("");
              setIsAddRoomOpen(true);
            }}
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
                      {fmtCurrency(nightlyPrice)} <span className="text-[10px] text-gray-400 font-normal">/night</span>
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

                  {Array.isArray(room.facilities) && room.facilities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {room.facilities.slice(0, 4).map((f) => (
                        <span
                          key={f}
                          className="text-[9px] font-bold text-purple-600 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-md"
                        >
                          {f}
                        </span>
                      ))}
                      {room.facilities.length > 4 && (
                        <span className="text-[9px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-md">
                          +{room.facilities.length - 4}
                        </span>
                      )}
                    </div>
                  )}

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

      {/* Book Room Modal */}
      {isBookModalOpen && selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => {
              setIsBookModalOpen(false);
              setShowGuestSuggestions(false);
            }}
          />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Book {selectedRoom.name} Room
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Guest details and stay information
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsBookModalOpen(false);
                    setShowGuestSuggestions(false);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form onSubmit={handleConfirmBook} className="flex-1 overflow-y-auto flex flex-col min-h-0">
              <div className="px-6 sm:px-8 py-6 space-y-4 flex-1">
                <div className="relative">
                  <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                    Guest Name
                  </label>
                  <input
                    type="text"
                    value={bookForm.guestName}
                    onChange={(e) => {
                      updateBookField("guestName", e.target.value);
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
                      Check-in Date
                    </label>
                    <DateFilter
                      variant="field"
                      value={bookForm.checkInDate}
                      onChange={(date) => updateBookField("checkInDate", date)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Nights
                    </label>
                    <input
                      type="number"
                      value={bookForm.duration}
                      onChange={(e) => updateBookField("duration", e.target.value)}
                      min="1"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={bookForm.email}
                    onChange={(e) => updateBookField("email", e.target.value)}
                    placeholder="guest@email.com"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Adults *
                    </label>
                    <input
                      type="number"
                      value={bookForm.adults}
                      onChange={(e) =>
                        updateBookField("adults", Math.max(1, Number(e.target.value) || 1))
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
                      value={bookForm.children}
                      onChange={(e) =>
                        updateBookField("children", Math.max(0, Number(e.target.value) || 0))
                      }
                      min="0"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      NIC or Passport
                    </label>
                    <input
                      type="text"
                      value={bookForm.idDocument}
                      onChange={(e) => updateBookField("idDocument", e.target.value)}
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
                      value={bookForm.nationality}
                      onChange={(e) => updateBookField("nationality", e.target.value)}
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
                      value={bookForm.emergencyContactName}
                      onChange={(e) => updateBookField("emergencyContactName", e.target.value)}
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
                      value={bookForm.emergencyContactPhone}
                      onChange={(e) => updateBookField("emergencyContactPhone", e.target.value)}
                      placeholder="e.g. +94 77 000 0000"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Assign Room *
                    </label>
                    {availableRoomsForBooking.length === 0 ? (
                      <div className="w-full bg-rose-50/60 border border-rose-100 rounded-xl px-4 py-2.5 text-xs text-rose-600 font-semibold">
                        No available rooms for this type right now
                      </div>
                    ) : (
                      <select
                        value={bookForm.assignedRoomId}
                        onChange={(e) => updateBookField("assignedRoomId", e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer"
                        required
                      >
                        <option value="">Select available room…</option>
                        {availableRoomsForBooking.map((r) => (
                          <option key={r.id} value={r.id}>
                            Room {r.roomNumber}
                          </option>
                        ))}
                      </select>
                    )}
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
                      {bookForm.vehicleNumbers.map((vehicle, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={vehicle}
                            onChange={(e) => updateVehicle(index, e.target.value)}
                            placeholder="e.g. WP CAB-1234"
                            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                          />
                          {bookForm.vehicleNumbers.length > 1 && (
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
              </div>

              <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex gap-2 justify-end shrink-0 bg-white">
                <button
                  type="button"
                  onClick={() => {
                    setIsBookModalOpen(false);
                    setShowGuestSuggestions(false);
                  }}
                  className="px-4 py-2.5 text-xs text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!bookForm.assignedRoomId || availableRoomsForBooking.length === 0}
                  className={`font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md ${
                    !bookForm.assignedRoomId || availableRoomsForBooking.length === 0
                      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                      : "bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
                  }`}
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Room Type Modal — matches default wide popup style */}
      {isAddRoomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsAddRoomOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">Add New Room Type</h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">Create a category and configure room details</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddRoomOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateRoomType} className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Item Photo</label>
                    <div
                      onClick={triggerMockPhotoUpload}
                      className="border border-dashed border-gray-200 hover:border-purple-400 bg-gray-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group min-h-[140px]"
                    >
                      {newRoomImage ? (
                        <div className="relative w-full h-28 rounded-lg overflow-hidden">
                          <img src={newRoomImage} alt="Preview" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity">Change Image</div>
                        </div>
                      ) : (
                        <>
                          <ImageIcon size={22} className="text-gray-400 group-hover:text-purple-500 transition-colors" />
                          <div>
                            <p className="text-xs text-gray-600 font-semibold">Click to upload photo</p>
                            <p className="text-[9px] text-gray-400 mt-0.5">JPG, PNG, WEBP</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold mb-1">Description</label>
                    <textarea
                      value={newRoomDesc}
                      onChange={(e) => setNewRoomDesc(e.target.value)}
                      placeholder="Brief description..."
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors h-28 resize-none placeholder-gray-400"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold mb-1">Name *</label>
                    <input
                      type="text"
                      value={newRoomName}
                      onChange={(e) => setNewRoomName(e.target.value)}
                      placeholder="e.g. Executive Premium Suite"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[10px] text-gray-500 font-semibold mb-1">Price (LKR) *</label>
                      <input
                        type="number"
                        value={newRoomPrice}
                        onChange={(e) => setNewRoomPrice(e.target.value)}
                        placeholder="e.g. 15000"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 font-semibold mb-1">Max Occupants</label>
                      <input
                        type="number"
                        value={newRoomGuests}
                        onChange={(e) => setNewRoomGuests(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold mb-1">Room Size (m²)</label>
                    <input
                      type="number"
                      value={newRoomSize}
                      onChange={(e) => setNewRoomSize(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                    />
                  </div>

                  {renderBedTypeEditor("focus:border-purple-500")}
                  {renderFacilitiesEditor("focus:border-purple-500")}
                </div>
              </div>

              <div className="pt-4 flex gap-3 border-t border-gray-50">
                <button
                  type="button"
                  onClick={() => setIsAddRoomOpen(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
                >
                  Add Room Type
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Room Type Details Modal - wider, tabbed (Details + Rooms Directory) */}
      {isEditRoomTypeOpen && editingRoomType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsEditRoomTypeOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-0 shrink-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">Edit Room Type: {editingRoomType.name}</h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">Update category details or manage physical rooms</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditRoomTypeOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex items-center gap-1.5 border-b border-gray-100">
                {[
                  { id: "details", label: "Edit Details" },
                  { id: "directory", label: "Rooms Directory" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setEditModalTab(tab.id)}
                    className={`text-xs px-4 py-2.5 font-semibold border-b-2 transition-all cursor-pointer ${
                      editModalTab === tab.id
                        ? "border-purple-600 text-purple-600"
                        : "border-transparent text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
              {editModalTab === "details" ? (
                <form onSubmit={handleUpdateRoomTypeSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Item Photo</label>
                        <div
                          onClick={triggerMockPhotoUpload}
                          className="border border-dashed border-gray-200 hover:border-purple-400 bg-gray-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group min-h-[140px]"
                        >
                          {newRoomImage ? (
                            <div className="relative w-full h-28 rounded-lg overflow-hidden">
                              <img src={newRoomImage} alt="Preview" className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity">Change Image</div>
                            </div>
                          ) : (
                            <>
                              <ImageIcon size={22} className="text-gray-400 group-hover:text-purple-500 transition-colors" />
                              <div>
                                <p className="text-xs text-gray-600 font-semibold">Click to upload photo</p>
                                <p className="text-[9px] text-gray-400 mt-0.5">JPG, PNG, WEBP</p>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold mb-1">Description</label>
                        <textarea
                          value={newRoomDesc}
                          onChange={(e) => setNewRoomDesc(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors h-28 resize-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold mb-1">Name *</label>
                        <input
                          type="text"
                          value={newRoomName}
                          onChange={(e) => setNewRoomName(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[10px] text-gray-500 font-semibold mb-1">Price (LKR) *</label>
                          <input
                            type="number"
                            value={newRoomPrice}
                            onChange={(e) => setNewRoomPrice(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-500 font-semibold mb-1">Max Occupants</label>
                          <input
                            type="number"
                            value={newRoomGuests}
                            onChange={(e) => setNewRoomGuests(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold mb-1">Room Size (m²)</label>
                        <input
                          type="number"
                          value={newRoomSize}
                          onChange={(e) => setNewRoomSize(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                        />
                      </div>

                      {renderBedTypeEditor("focus:border-purple-500")}
                      {renderFacilitiesEditor("focus:border-purple-500")}
                    </div>
                  </div>

                  <div className="pt-4 flex gap-3 border-t border-gray-50">
                    <button
                      type="button"
                      onClick={() => setIsEditRoomTypeOpen(false)}
                      className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-gray-800 text-sm font-semibold">{editingRoomType.name} Rooms</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5">Set room status and manage rooms for this category.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 shrink-0">
                        Total Rooms: {editTypeRooms.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddPhysicalRoom(editingRoomType.name)}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-[9px] uppercase px-3 py-2 rounded-xl shadow-sm transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus size={10} /> Add Room
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-gray-100 rounded-2xl">
                    <table className="w-full text-center text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                          <th className="py-3 px-4 text-center">Room Number</th>
                          <th className="py-3 px-4 text-center">Room Type</th>
                          <th className="py-3 px-4 text-center">Room Status</th>
                          <th className="py-3 px-4 text-center">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
                        {editTypeRooms.length === 0 ? (
                          <tr>
                            <td colSpan="4" className="py-8 text-center text-gray-400">No physical rooms for this category yet</td>
                          </tr>
                        ) : (
                          editTypeRooms.map((room) => {
                            const status = normalizeRoomStatus(room.status);
                            return (
                            <tr key={room.id} className="hover:bg-gray-50/50 transition-colors">
                              <td className="py-3 px-4 font-bold text-gray-900 font-sans text-center">Room {room.roomNumber}</td>
                              <td className="py-3 px-4 text-gray-500 font-semibold text-center">{room.type} Room</td>
                              <td className="py-3 px-4 text-center">
                                <select
                                  value={status}
                                  onChange={(e) => handleSetRoomStatus(room.id, e.target.value)}
                                  className={`border rounded-xl px-3 py-1.5 text-[11px] font-bold outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer min-w-[150px] ${roomStatusBadgeClass(
                                    status
                                  )}`}
                                >
                                  {ROOM_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <div className="flex items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={() => triggerDeleteConfirm(room)}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                                    title="Delete physical room"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Warning Delete Confirmation Modal - Light Themed */}
      {isDeleteModalOpen && roomToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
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

      <BookingSuccessModal
        open={!!bookingSuccess}
        booking={bookingSuccess}
        onClose={() => setBookingSuccess(null)}
        triggerToast={triggerToast}
      />

    </div>
  );
}
