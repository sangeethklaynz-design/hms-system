import { useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import { useAuth } from "../context/AuthContext";
import { resolveBookedByName } from "../utils/bookingHelpers";
import { 
  Sparkles, Users, Plus, X, Image as ImageIcon, Trash2, Edit, AlertTriangle, Ban, ShieldAlert
} from "lucide-react";
import { fmtCurrency, demoHotelGuests } from "../data/mockData";
import { BookingSuccessModal } from "./BookingSuccessModal";
import { DateFilter } from "./DateFilter";

const SETUP_OPTIONS = ["Banquet Setup", "Cocktail Setup", "Ceremony Setup", "Poolside Lounge", "Open Floor", "BBQ Setup"];
const UNIT_STATUS_OPTIONS = [
  "Available",
  "Reserved",
  "Occupied",
  "Cleaning",
  "Maintenance",
  "Out of service",
];

function normalizeUnitStatus(status) {
  if (!status || status === "Unavailable") return "Out of service";
  if (UNIT_STATUS_OPTIONS.includes(status)) return status;
  return "Out of service";
}

function isUnitBookable(status) {
  return normalizeUnitStatus(status) === "Available";
}

function unitStatusBadgeClass(status) {
  const s = normalizeUnitStatus(status);
  if (s === "Available") return "text-emerald-600 bg-emerald-50 border-emerald-100";
  if (s === "Reserved") return "text-indigo-600 bg-indigo-50 border-indigo-100";
  if (s === "Occupied") return "text-purple-600 bg-purple-50 border-purple-100";
  if (s === "Cleaning") return "text-cyan-600 bg-cyan-50 border-cyan-100";
  if (s === "Maintenance") return "text-amber-600 bg-amber-50 border-amber-100";
  return "text-rose-600 bg-rose-50 border-rose-100";
}

const MAX_SERVICE_AMENITIES = 4;

const SERVICE_IMAGE_FALLBACKS = {
  Pool: "https://images.unsplash.com/photo-1582719508461-905c673771fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
};

const BROKEN_POOL_IMAGE_FRAGMENTS = ["1576010276145", "1575429198097"];

function resolveServiceImage(room) {
  const fallback =
    SERVICE_IMAGE_FALLBACKS[room.name] ||
    "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600";
  const url = room.image || fallback;
  if (
    room.name === "Pool" &&
    BROKEN_POOL_IMAGE_FRAGMENTS.some((fragment) => url.includes(fragment))
  ) {
    return SERVICE_IMAGE_FALLBACKS.Pool;
  }
  return url || fallback;
}

const AMENITY_OPTIONS = [
  "Sound System",
  "Projector and Screen",
  "Stage Lighting",
  "Catering Kitchen",
  "Lifeguard",
  "Changing Rooms",
  "Shade Umbrellas",
  "BBQ Pit",
  "Parking",
  "Air Conditioning",
  "Wi-Fi",
  "Pool Heating",
  "Decor Package",
  "Security Staff",
];
const emptyBookForm = () => ({
  guestName: "",
  reservationDate: new Date().toISOString().slice(0, 10),
  duration: 2,
  assignedUnitId: "",
  guests: 2,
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

function formatSetupsLabel(beds) {
  return (beds || [])
    .filter((b) => Number(b.qty) > 0 && b.type)
    .map((b) => {
      const qty = Number(b.qty) || 1;
      if (qty === 1) return b.type;
      const plural = b.type.replace(/ Setup$/i, " Setups");
      return `${qty} ${plural}`;
    })
    .join(" + ") || "Banquet Setup";
}

function parseSetups(setupType) {
  if (Array.isArray(setupType) && setupType.length) {
    return setupType.map((b) => ({
      type: b.type || "Banquet Setup",
      qty: Number(b.qty) || 1,
    }));
  }
  if (!setupType || typeof setupType !== "string") {
    return [{ type: "Banquet Setup", qty: 1 }];
  }

  return setupType.split(/\s*\+\s*/).map((part) => {
    const trimmed = part.trim();
    const counted = trimmed.match(/^(\d+)\s+(.+)$/i);
    let rawType = counted ? counted[2] : trimmed;
    const qty = counted ? Number(counted[1]) : 1;

    rawType = rawType
      .replace(/Beds$/i, "Bed")
      .replace(/King'?s Setup/i, "Cocktail Setup")
      .replace(/^1\s+/i, "");

    let type = SETUP_OPTIONS.find((opt) => opt.toLowerCase() === rawType.toLowerCase());
    if (!type) {
      if (/king/i.test(rawType)) type = "Cocktail Setup";
      else if (/queen/i.test(rawType)) type = "Banquet Setup";
      else if (/double/i.test(rawType)) type = "Ceremony Setup";
      else if (/single/i.test(rawType)) type = "Open Floor";
      else type = "Banquet Setup";
    }

    return { type, qty: qty > 0 ? qty : 1 };
  });
}

export function Services() {
  const { user } = useAuth();
  const isReception = user?.role === "Reception";
  const { 
    servicesList, setServicesList, 
    reservationsList, setReservationsList, 
    individualServicesList, setIndividualServicesList,
    blacklistedGuestIds = [],
    triggerToast 
  } = useOutletContext();
  
  const [filterType, setFilterType] = useState("All");
  const [isRentModalOpen, setIsRentModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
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
      guests:
        guest.guests != null
          ? Number(guest.guests)
          : guest.adults != null
            ? Number(guest.adults) + Number(guest.children || 0)
            : prev.guests,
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
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState(15000);
  const [newServiceCapacity, setNewServiceCapacity] = useState(2);
  const [newServiceSize, setNewServiceSize] = useState(25);
  const [newServiceSetups, setNewServiceSetups] = useState([{ type: "Banquet Setup", qty: 1 }]);
  const [newServiceAmenities, setNewServiceAmenities] = useState([]);
  const [newServiceDesc, setNewServiceDesc] = useState("");
  const [newServiceImage, setNewServiceImage] = useState("");

  // Edit Service Type state
  const [isEditServiceTypeOpen, setIsEditServiceTypeOpen] = useState(false);
  const [editingServiceType, setEditingServiceType] = useState(null);
  const [editModalTab, setEditModalTab] = useState("details"); // "details" | "directory"

  // Add service unit modal & custom delete modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [unitToDelete, setUnitToDelete] = useState(null);

  // Dynamic prefix generator
  const getServicePrefix = (typeName) => {
    const name = typeName.toLowerCase();
    if (name.includes("ballroom")) return "BL";
    if (name.includes("pool")) return "PO";
    if (name.includes("hut") || name.includes("summer")) return "SH";
    if (name.includes("garden") || name.includes("pavilion")) return "GP";
    return typeName.slice(0, 2).toUpperCase();
  };

  // Generate next serial number based on index for the room type (e.g. ST06)
  const generateNextUnitCode = (typeName) => {
    const prefix = getServicePrefix(typeName);
    const typeUnits = individualServicesList.filter(r => r.type.toLowerCase() === typeName.toLowerCase());
    
    let nextIndex = 1;
    if (typeUnits.length > 0) {
      const indices = typeUnits.map(r => {
        const match = r.roomNumber.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      });
      const maxIndex = Math.max(...indices, 0);
      nextIndex = maxIndex + 1;
    }
    return `${prefix}${String(nextIndex).padStart(2, '0')}`;
  };

  const getAvailableUnitCount = (typeName) => {
    return individualServicesList.filter(
      (r) => r.type.toLowerCase() === typeName.toLowerCase() && isUnitBookable(r.status)
    ).length;
  };

  const availableUnitsForBooking = useMemo(() => {
    if (!selectedService) return [];
    return individualServicesList
      .filter(
        (r) =>
          r.type.toLowerCase() === selectedService.name.toLowerCase() &&
          isUnitBookable(r.status)
      )
      .sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber)));
  }, [individualServicesList, selectedService]);

  const handleRentClick = (room) => {
    setSelectedService(room);
    const available = individualServicesList
      .filter(
        (r) =>
          r.type.toLowerCase() === room.name.toLowerCase() &&
          isUnitBookable(r.status)
      )
      .sort((a, b) => String(a.roomNumber).localeCompare(String(b.roomNumber)));
    setBookForm({
      ...emptyBookForm(),
      assignedUnitId: available[0]?.id || "",
    });
    setShowGuestSuggestions(false);
    setIsRentModalOpen(true);
  };

  const handleConfirmRent = (e) => {
    e.preventDefault();
    if (!bookForm.guestName.trim()) return;
    if (!bookForm.assignedUnitId) {
      triggerToast("housekeeping", "Select a Unit", "Choose an available unit before booking");
      return;
    }
    if (!bookForm.reservationDate) {
      triggerToast("housekeeping", "Reservation Date", "Please select a reservation date");
      return;
    }

    const physicalUnit = individualServicesList.find((r) => r.id === bookForm.assignedUnitId);
    if (!physicalUnit || !isUnitBookable(physicalUnit.status)) {
      triggerToast("housekeeping", "Unit Unavailable", "That unit is no longer available");
      return;
    }

    const bookedAt = new Date();
    const reservationBase = parseBookCheckInDate(bookForm.reservationDate);
    const checkInDateTime = new Date(reservationBase);
    checkInDateTime.setHours(bookedAt.getHours(), bookedAt.getMinutes(), 0, 0);
    const hours = Math.max(1, Number(bookForm.duration) || 1);
    const endDateTime = new Date(checkInDateTime.getTime() + hours * 60 * 60 * 1000);
    const formattedCheckOut = `${formatDisplayDate(endDateTime)} · ${formatDisplayTime(endDateTime)}`;

    const checkInValue = `${formatDisplayDate(bookForm.reservationDate)} · ${formatDisplayTime(bookedAt)}`;
    const guestCount = Math.max(1, Number(bookForm.guests) || 1);

    const guestId = resolveBookingGuestId(bookForm.guestName, reservationsList);
    const bookingId = "LG-" + Math.floor(10000 + Math.random() * 90000);
    const vehicles = bookForm.vehicleNumbers.map((v) => v.trim()).filter(Boolean);
    const past = registeredGuests.find(
      (g) => g.guestName.toLowerCase() === bookForm.guestName.trim().toLowerCase()
    );
    const roomLabel = `${selectedService.name} ${physicalUnit.roomNumber}`;
    const newRes = {
      id: `res-${Date.now()}`,
      guestId,
      guestName: bookForm.guestName.trim(),
      bookingId,
      room: roomLabel,
      request: "None",
      duration: hours,
      durationUnit: "hours",
      serviceBooking: true,
      checkIn: checkInValue,
      checkOut: formattedCheckOut,
      status: "Pending",
      bookedAt: bookedAt.toISOString(),
      guests: guestCount,
      adults: guestCount,
      children: 0,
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
    setIndividualServicesList((prev) =>
      prev.map((r) =>
        r.id === physicalUnit.id ? { ...r, status: "Reserved" } : r
      )
    );

    setBookForm(emptyBookForm());
    setShowGuestSuggestions(false);
    setIsRentModalOpen(false);
    setBookingSuccess(newRes);
  };

  const handleCreateServiceType = (e) => {
    e.preventDefault();
    if (!newServiceName) return;

    const finalImage = newServiceImage || "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600";

    const newRoom = {
      id: `s-${Date.now()}`,
      name: newServiceName,
      type: `${newServiceName} Service`,
      price: Number(newServicePrice || 15000),
      guests: Number(newServiceCapacity || 2),
      size: Number(newServiceSize || 25),
      setupType: formatSetupsLabel(newServiceSetups),
      facilities: newServiceAmenities.filter(Boolean).slice(0, MAX_SERVICE_AMENITIES),
      description: newServiceDesc || "Premium rentable venue with flexible setup and guest amenities.",
      status: "Available",
      image: finalImage,
    };

    setServicesList(prev => [...prev, newRoom]);
    
    const newRoomNo = generateNextUnitCode(newServiceName);
    setIndividualServicesList(prev => [...prev, { id: `pr-${Date.now()}`, roomNumber: newRoomNo, type: newServiceName, status: "Available" }]);

    setIsAddServiceOpen(false);
    triggerToast("booking", "Service Type Created", `${newServiceName} type created, unit ${newRoomNo} added.`);

    setNewServiceName("");
    setNewServicePrice(15000);
    setNewServiceCapacity(2);
    setNewServiceSize(25);
    setNewServiceSetups([{ type: "Banquet Setup", qty: 1 }]);
    setNewServiceAmenities([]);
    setNewServiceDesc("");
    setNewServiceImage("");
  };

  const handleEditServiceTypeClick = (roomType) => {
    setEditingServiceType(roomType);
    setNewServiceName(roomType.name);
    setNewServicePrice(roomType.price);
    setNewServiceCapacity(roomType.guests);
    setNewServiceSize(roomType.size);
    setNewServiceSetups(parseSetups(roomType.setupType || roomType.bedType));
    setNewServiceAmenities(
      Array.isArray(roomType.facilities || roomType.amenities)
        ? [...(roomType.facilities || roomType.amenities)].slice(0, MAX_SERVICE_AMENITIES)
        : []
    );
    setNewServiceDesc(roomType.description);
    setNewServiceImage(roomType.image);
    setEditModalTab("details");
    setIsEditServiceTypeOpen(true);
  };

  const handleUpdateServiceTypeSubmit = (e) => {
    e.preventDefault();
    if (!editingServiceType) return;

    setServicesList(prev => prev.map(r => {
      if (r.id === editingServiceType.id) {
        return {
          ...r,
          name: newServiceName,
          type: `${newServiceName} Service`,
          price: Number(newServicePrice),
          guests: Number(newServiceCapacity),
          size: Number(newServiceSize),
          setupType: formatSetupsLabel(newServiceSetups),
          facilities: newServiceAmenities.filter(Boolean).slice(0, MAX_SERVICE_AMENITIES),
          description: newServiceDesc,
          image: newServiceImage,
        };
      }
      return r;
    }));

    if (newServiceName !== editingServiceType.name) {
      setIndividualServicesList(prev => prev.map(pr => {
        if (pr.type.toLowerCase() === editingServiceType.name.toLowerCase()) {
          return { ...pr, type: newServiceName };
        }
        return pr;
      }));
    }

    setIsEditServiceTypeOpen(false);
    setEditingServiceType(null);
    triggerToast("booking", "Service Type Updated", `${newServiceName} details updated.`);
    
    setNewServiceName("");
    setNewServicePrice(15000);
    setNewServiceCapacity(2);
    setNewServiceSize(25);
    setNewServiceSetups([{ type: "Banquet Setup", qty: 1 }]);
    setNewServiceAmenities([]);
    setNewServiceDesc("");
    setNewServiceImage("");
  };

  const updateSetupRow = (index, field, value) => {
    setNewServiceSetups((prev) =>
      prev.map((bed, i) => (i === index ? { ...bed, [field]: value } : bed))
    );
  };

  const addSetupRow = () => {
    setNewServiceSetups((prev) => [...prev, { type: "Banquet Setup", qty: 1 }]);
  };

  const removeSetupRow = (index) => {
    setNewServiceSetups((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  };

  const updateAmenityRow = (index, value) => {
    setNewServiceAmenities((prev) =>
      prev.map((f, i) => (i === index ? value : f))
    );
  };

  const addAmenityRow = () => {
    if (newServiceAmenities.length >= MAX_SERVICE_AMENITIES) return;
    const used = new Set(newServiceAmenities.filter(Boolean));
    const next = AMENITY_OPTIONS.find((opt) => !used.has(opt)) || AMENITY_OPTIONS[0];
    setNewServiceAmenities((prev) => [...prev, next]);
  };

  const removeAmenityRow = (index) => {
    setNewServiceAmenities((prev) => prev.filter((_, i) => i !== index));
  };

  const renderSetupTypeEditor = (focusClass = "focus:border-blue-500") => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[10px] text-gray-500 font-semibold">Setup Type</label>
        <button
          type="button"
          onClick={addSetupRow}
          className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm"
        >
          <Plus size={10} /> Add Setup
        </button>
      </div>
      <div className="space-y-2">
        {newServiceSetups.map((bed, index) => (
          <div key={index} className="flex items-center gap-2">
            <select
              value={bed.type}
              onChange={(e) => updateSetupRow(index, "type", e.target.value)}
              className={`flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white ${focusClass} transition-colors cursor-pointer`}
            >
              {SETUP_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={bed.qty}
              onChange={(e) => updateSetupRow(index, "qty", Math.max(1, Number(e.target.value) || 1))}
              className={`w-16 bg-gray-50 border border-gray-200 rounded-xl px-2 py-2.5 text-xs text-gray-800 outline-none focus:bg-white ${focusClass} transition-colors text-center`}
              title="Quantity"
            />
            <button
              type="button"
              onClick={() => removeSetupRow(index)}
              disabled={newServiceSetups.length <= 1}
              className={`p-2 rounded-xl transition-colors ${
                newServiceSetups.length <= 1
                  ? "text-gray-300 cursor-not-allowed"
                  : "text-red-500 hover:bg-red-50 cursor-pointer"
              }`}
              title="Remove setup"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAmenitiesEditor = (focusClass = "focus:border-blue-500") => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[10px] text-gray-500 font-semibold">Amenities</label>
        <button
          type="button"
          onClick={addAmenityRow}
          disabled={newServiceAmenities.length >= MAX_SERVICE_AMENITIES}
          className={`inline-flex items-center gap-1 border font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all shadow-sm ${
            newServiceAmenities.length >= MAX_SERVICE_AMENITIES
              ? "bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed"
              : "bg-purple-50 hover:bg-purple-100 text-purple-600 border-purple-100 cursor-pointer"
          }`}
        >
          <Plus size={10} /> Add Amenity
        </button>
      </div>
      {newServiceAmenities.length === 0 ? (
        <p className="text-[10px] text-gray-400 font-medium py-1">
          No amenities added yet. Use Add Amenity to include sound, catering, pool heating, and more.
        </p>
      ) : (
        <div className="space-y-2">
          {newServiceAmenities.map((facility, index) => {
            const usedElsewhere = new Set(
              newServiceAmenities.filter((_, i) => i !== index && _)
            );
            return (
              <div key={index} className="flex items-center gap-2">
                <select
                  value={facility}
                  onChange={(e) => updateAmenityRow(index, e.target.value)}
                  className={`flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 outline-none focus:bg-white ${focusClass} transition-colors cursor-pointer`}
                >
                  {AMENITY_OPTIONS.filter(
                    (opt) => opt === facility || !usedElsewhere.has(opt)
                  ).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeAmenityRow(index)}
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

  const handleAddPhysicalUnit = (typeName) => {
    if (!typeName) return;
    const nextRoomNo = generateNextUnitCode(typeName);
    const newPhysRoom = {
      id: `pr-${Date.now()}`,
      roomNumber: nextRoomNo,
      type: typeName,
      status: "Available",
    };
    setIndividualServicesList((prev) => [...prev, newPhysRoom]);
    triggerToast("booking", "Unit Registered", `Unit ${nextRoomNo} (${typeName}) added to directory.`);
  };

  const handleSetUnitStatus = (id, status) => {
    const nextStatus = normalizeUnitStatus(status);
    setIndividualServicesList((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        triggerToast(
          "housekeeping",
          "Unit Status Updated",
          `Unit ${r.roomNumber} set to ${nextStatus}`
        );
        return { ...r, status: nextStatus };
      })
    );
  };

  // Trigger custom delete warning modal
  const triggerDeleteConfirm = (room) => {
    setUnitToDelete(room);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!unitToDelete) return;
    setIndividualServicesList(prev => prev.filter(r => r.id !== unitToDelete.id));
    triggerToast("stock", "Unit Deleted", `Unit ${unitToDelete.roomNumber} removed from active database`);
    setIsDeleteModalOpen(false);
    setUnitToDelete(null);
  };

  const triggerMockPhotoUpload = () => {
    const images = [
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
      "https://images.unsplash.com/photo-1582719508461-905c673771fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
      "https://images.unsplash.com/photo-1611891487122-2075b96244e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600"
    ];
    const select = images[Math.floor(Math.random() * images.length)];
    setNewServiceImage(select);
    triggerToast("booking", "Photo Uploaded", "Service image loaded successfully");
  };

  const filteredServices = filterType === "All" 
    ? servicesList 
    : filterType === "Popular" 
      ? servicesList.filter((r) => ["Ballroom", "Pool", "Summer Hut"].includes(r.name))
      : servicesList.filter(r => r.name.toLowerCase() === filterType.toLowerCase());

  const editTypeUnits = editingServiceType
    ? individualServicesList.filter(r => r.type.toLowerCase() === editingServiceType.name.toLowerCase())
    : [];

  return (
    <div className="p-5 space-y-6 overflow-y-auto h-full bg-gray-50/50 w-full">
      
      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Service Categories</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Manage ballrooms, pools, summer huts, and rentable venues</p>
        </div>

        <div className="flex items-center gap-3">
          {!isReception && (
          <button 
            onClick={() => {
              setNewServiceName("");
              setNewServicePrice(15000);
              setNewServiceCapacity(2);
              setNewServiceSize(25);
              setNewServiceSetups([{ type: "Banquet Setup", qty: 1 }]);
              setNewServiceAmenities([]);
              setNewServiceDesc("");
              setNewServiceImage("");
              setIsAddServiceOpen(true);
            }}
            className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
          >
            <Plus size={12} /> Add Service Type
          </button>
          )}
        </div>
      </div>

      {/* Room List Grid - 3 room cards per row, vertical style, available room tags, grayed out if unavailable */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {filteredServices.map((room) => {
          const hourlyPrice = Number(room.price || 5000);
          const availableCount = getAvailableUnitCount(room.name);
          const isUnavailable = availableCount === 0;

          const imageUrl = resolveServiceImage(room);
          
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
                  onError={(e) => {
                    const fallback = SERVICE_IMAGE_FALLBACKS[room.name];
                    if (fallback && e.currentTarget.src !== fallback) {
                      e.currentTarget.src = fallback;
                    }
                  }}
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
                      {fmtCurrency(hourlyPrice)} <span className="text-[10px] text-gray-400 font-normal">/hour</span>
                    </p>
                  </div>

                  {/* Service stats & amenities */}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2.5 text-[9px] text-gray-500 font-semibold uppercase tracking-wider">
                    <span className="flex items-center gap-1">
                      <Users size={10} className="text-gray-400" /> {room.guests} guests
                    </span>
                    <span className="flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line></svg>
                      {room.size} m²
                    </span>
                    <span className="flex items-center gap-1">
                      <Sparkles size={10} className="text-gray-400" /> {room.setupType || room.bedType}
                    </span>
                    {(room.facilities || room.amenities || []).slice(0, MAX_SERVICE_AMENITIES).map((f) => (
                      <span key={f} className="flex items-center gap-1">
                        <Sparkles size={10} className="text-gray-400" /> {f}
                      </span>
                    ))}
                  </div>

                  <p className="text-[10px] text-gray-400 leading-relaxed mt-2.5 line-clamp-3">
                    {room.description}
                  </p>
                </div>

                {/* Footer Action row - Edit on Left corner, Book Service on Right corner */}
                <div className="flex items-center justify-between border-t border-gray-50 pt-3 mt-3">
                  {!isReception && (
                  <button 
                    onClick={() => handleEditServiceTypeClick(room)}
                    className="text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 font-semibold text-[10px] px-3 py-1.5 rounded-xl border border-gray-100 transition-all flex items-center gap-1.5 cursor-pointer pointer-events-auto"
                    title="Edit details"
                  >
                    <Edit size={10} /> Edit Details
                  </button>
                  )}
                  <button 
                    onClick={() => handleRentClick(room)}
                    disabled={isUnavailable}
                    className={`font-semibold text-[10px] px-4 py-1.5 rounded-xl border transition-all cursor-pointer pointer-events-auto ${
                      isUnavailable 
                        ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed" 
                        : "bg-blue-50 hover:bg-blue-100 text-blue-600 border-blue-100"
                    }`}
                  >
                    {isUnavailable ? "Unavailable" : "Book Service"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Book Service Modal */}
      {isRentModalOpen && selectedService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => {
              setIsRentModalOpen(false);
              setShowGuestSuggestions(false);
            }}
          />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Rent {selectedService.name}
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    Guest details and rental information
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsRentModalOpen(false);
                    setShowGuestSuggestions(false);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form onSubmit={handleConfirmRent} className="flex-1 overflow-y-auto flex flex-col min-h-0">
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
                      Reservation Date
                    </label>
                    <DateFilter
                      variant="field"
                      value={bookForm.reservationDate}
                      onChange={(date) => updateBookField("reservationDate", date)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Number of Hours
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
                    Number of Guests
                  </label>
                  <input
                    type="number"
                    value={bookForm.guests}
                    onChange={(e) =>
                      updateBookField("guests", Math.max(1, Number(e.target.value) || 1))
                    }
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                    required
                  />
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
                      Assign Unit *
                    </label>
                    {availableUnitsForBooking.length === 0 ? (
                      <div className="w-full bg-rose-50/60 border border-rose-100 rounded-xl px-4 py-2.5 text-xs text-rose-600 font-semibold">
                        No available units for this type right now
                      </div>
                    ) : (
                      <select
                        value={bookForm.assignedUnitId}
                        onChange={(e) => updateBookField("assignedUnitId", e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer"
                        required
                      >
                        <option value="">Select available unit…</option>
                        {availableUnitsForBooking.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.roomNumber}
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
                    setIsRentModalOpen(false);
                    setShowGuestSuggestions(false);
                  }}
                  className="px-4 py-2.5 text-xs text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!bookForm.assignedUnitId || availableUnitsForBooking.length === 0}
                  className={`font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md ${
                    !bookForm.assignedUnitId || availableUnitsForBooking.length === 0
                      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                      : "bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
                  }`}
                >
                  Confirm Rental
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Service Type Modal — matches default wide popup style */}
      {isAddServiceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsAddServiceOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">Add New Service Type</h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">Create a rentable service category and configure details</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddServiceOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateServiceType} className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Item Photo</label>
                    <div
                      onClick={triggerMockPhotoUpload}
                      className="border border-dashed border-gray-200 hover:border-purple-400 bg-gray-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group min-h-[140px]"
                    >
                      {newServiceImage ? (
                        <div className="relative w-full h-28 rounded-lg overflow-hidden">
                          <img src={newServiceImage} alt="Preview" className="w-full h-full object-cover" />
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
                      value={newServiceDesc}
                      onChange={(e) => setNewServiceDesc(e.target.value)}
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
                      value={newServiceName}
                      onChange={(e) => setNewServiceName(e.target.value)}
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
                        value={newServicePrice}
                        onChange={(e) => setNewServicePrice(e.target.value)}
                        placeholder="e.g. 15000"
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors placeholder-gray-400"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 font-semibold mb-1">Max Capacity</label>
                      <input
                        type="number"
                        value={newServiceCapacity}
                        onChange={(e) => setNewServiceCapacity(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold mb-1">Area Size (m²)</label>
                    <input
                      type="number"
                      value={newServiceSize}
                      onChange={(e) => setNewServiceSize(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                    />
                  </div>

                  {renderSetupTypeEditor("focus:border-purple-500")}
                  {renderAmenitiesEditor("focus:border-purple-500")}
                </div>
              </div>

              <div className="pt-4 flex gap-3 border-t border-gray-50">
                <button
                  type="button"
                  onClick={() => setIsAddServiceOpen(false)}
                  className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-500 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
                >
                  Add Service Type
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Service Type Details Modal - wider, tabbed (Details + Units Directory) */}
      {isEditServiceTypeOpen && editingServiceType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsEditServiceTypeOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-0 shrink-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">Edit Service Type: {editingServiceType.name}</h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">Update category details or manage service units</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditServiceTypeOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex items-center gap-1.5 border-b border-gray-100">
                {[
                  { id: "details", label: "Edit Details" },
                  { id: "directory", label: "Units Directory" },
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
                <form onSubmit={handleUpdateServiceTypeSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">Item Photo</label>
                        <div
                          onClick={triggerMockPhotoUpload}
                          className="border border-dashed border-gray-200 hover:border-purple-400 bg-gray-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 group min-h-[140px]"
                        >
                          {newServiceImage ? (
                            <div className="relative w-full h-28 rounded-lg overflow-hidden">
                              <img src={newServiceImage} alt="Preview" className="w-full h-full object-cover" />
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
                          value={newServiceDesc}
                          onChange={(e) => setNewServiceDesc(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors h-28 resize-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold mb-1">Name *</label>
                        <input
                          type="text"
                          value={newServiceName}
                          onChange={(e) => setNewServiceName(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[10px] text-gray-500 font-semibold mb-1">Price (LKR) *</label>
                          <input
                            type="number"
                            value={newServicePrice}
                            onChange={(e) => setNewServicePrice(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 transition-colors"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-500 font-semibold mb-1">Max Capacity</label>
                          <input
                            type="number"
                            value={newServiceCapacity}
                            onChange={(e) => setNewServiceCapacity(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-gray-500 font-semibold mb-1">Area Size (m²)</label>
                        <input
                          type="number"
                          value={newServiceSize}
                          onChange={(e) => setNewServiceSize(e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                        />
                      </div>

                      {renderSetupTypeEditor("focus:border-purple-500")}
                      {renderAmenitiesEditor("focus:border-purple-500")}
                    </div>
                  </div>

                  <div className="pt-4 flex gap-3 border-t border-gray-50">
                    <button
                      type="button"
                      onClick={() => setIsEditServiceTypeOpen(false)}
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
                      <h4 className="text-gray-800 text-sm font-semibold">{editingServiceType.name} Units</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5">Set room status and manage rooms for this category.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 shrink-0">
                        Total Units: {editTypeUnits.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddPhysicalUnit(editingServiceType.name)}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-[9px] uppercase px-3 py-2 rounded-xl shadow-sm transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus size={10} /> Add Unit
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-gray-100 rounded-2xl">
                    <table className="w-full text-center text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                          <th className="py-3 px-4 text-center">Unit Code</th>
                          <th className="py-3 px-4 text-center">Service Type</th>
                          <th className="py-3 px-4 text-center">Unit Status</th>
                          <th className="py-3 px-4 text-center">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
                        {editTypeUnits.length === 0 ? (
                          <tr>
                            <td colSpan="4" className="py-8 text-center text-gray-400">No service units for this category yet</td>
                          </tr>
                        ) : (
                          editTypeUnits.map((room) => {
                            const status = normalizeUnitStatus(room.status);
                            return (
                            <tr key={room.id} className="hover:bg-gray-50/50 transition-colors">
                              <td className="py-3 px-4 font-bold text-gray-900 font-sans text-center">{room.roomNumber}</td>
                              <td className="py-3 px-4 text-gray-500 font-semibold text-center">{room.type} Service</td>
                              <td className="py-3 px-4 text-center">
                                <select
                                  value={status}
                                  onChange={(e) => handleSetUnitStatus(room.id, e.target.value)}
                                  className={`border rounded-xl px-3 py-1.5 text-[11px] font-bold outline-none focus:bg-white focus:border-purple-500 transition-colors cursor-pointer min-w-[150px] ${unitStatusBadgeClass(
                                    status
                                  )}`}
                                >
                                  {UNIT_STATUS_OPTIONS.map((opt) => (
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
                                    title="Delete service unit"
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
      {isDeleteModalOpen && unitToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
          <div className="fixed inset-0 bg-black/40" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-gray-900 text-sm font-bold">Delete Service Unit</h3>
                <p className="text-[10px] text-gray-400">Warning Action Confirmation</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed mb-5 font-medium">
              Are you sure you want to delete <span className="font-bold text-gray-900">Unit {unitToDelete.roomNumber}</span>? 
              This will permanently remove it from the active service directories and availability tracking. This action cannot be undone.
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
                Delete Unit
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
        variant="service"
      />

    </div>
  );
}
