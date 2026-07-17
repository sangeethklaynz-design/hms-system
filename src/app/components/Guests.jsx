import { useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import {
  Search, Bed, ChevronDown, ChevronUp, X, Trash2, AlertTriangle, Plus, Crown, Gift,
  LogOut, Ban, ShieldCheck, ShieldAlert, Printer, Mail, CheckCircle2
} from "lucide-react";
import { ActionMenu } from "./ActionMenu";
import {
  demoHotelGuests,
  fmtCurrency,
  guestLoyaltyProfiles,
  hotelLoyaltyRewards,
  GUEST_LOYALTY_TIERS,
  isCheckedInStay,
  normalizeReservationStatus,
} from "../data/mockData";
import { menuItems } from "./data/mockData";
import {
  applyCheckoutCleaning,
  applyGuestHousekeepingRequest,
} from "../utils/housekeepingHelpers";

const DEFAULT_CHECKIN_TIME = "2:00 PM";
const DEFAULT_CHECKOUT_TIME = "11:00 AM";

const EXTRA_ADDONS = [
  { id: "pillows", label: "Extra Pillows", price: 800 },
  { id: "shampoo", label: "Shampoo / Toiletries", price: 600 },
  { id: "towels", label: "Disposable Towels", price: 400 },
  { id: "minibar", label: "Mini Bar Restock", price: 2500 },
  { id: "snacks", label: "Snacks Pack", price: 1200 },
  { id: "special", label: "Special Service", price: 3000 },
];

const CHECKOUT_PAYMENT_METHODS = [
  "Cash",
  "Card",
  "Bank transfer",
  "Online payment",
  "Split payment",
  "Credit or company account",
];

const SERVICE_CHARGE_RATE = 0.1;
const TAX_RATE = 0.15;

function emptyExtraLine() {
  return { key: `ex-${Date.now()}-${Math.random()}`, addonId: EXTRA_ADDONS[0].id, qty: 1 };
}

function emptyFoodLine() {
  const first = menuItems.find((m) => m.available);
  return {
    key: `fd-${Date.now()}-${Math.random()}`,
    category: first?.category || "starters",
    menuItemId: first?.id || "",
    qty: 1,
  };
}

function resolveGuestId(res, list = []) {
  if (res?.guestId) return res.guestId;
  const byName = list.find(
    (r) => r.guestName === res?.guestName && r.guestId
  );
  if (byName?.guestId) return byName.guestId;
  const demo = demoHotelGuests.find(
    (g) => g.guestName.toLowerCase() === (res?.guestName || "").toLowerCase()
  );
  if (demo?.guestId) return demo.guestId;
  return String(10000000 + Math.floor(Math.random() * 89999999)).padStart(8, "0");
}

function mapStayStatus(status) {
  const s = normalizeReservationStatus(status);
  if (s === "Pending") {
    return {
      label: "Pending",
      className: "text-amber-700 bg-amber-50 border-amber-200",
    };
  }
  if (s === "Confirmed") {
    return {
      label: "Confirmed",
      className: "text-emerald-700 bg-emerald-50 border-emerald-200",
    };
  }
  if (s === "Checked-in") {
    return {
      label: "Checked-in",
      className: "text-blue-700 bg-blue-50 border-blue-200",
    };
  }
  if (s === "Checked-out") {
    return {
      label: "Checked-out",
      className: "text-slate-600 bg-slate-50 border-slate-200",
    };
  }
  if (s === "Cancelled") {
    return {
      label: "Cancelled",
      className: "text-red-700 bg-red-50 border-red-200",
    };
  }
  if (s === "No-show") {
    return {
      label: "No-show",
      className: "text-orange-700 bg-orange-50 border-orange-200",
    };
  }
  return {
    label: s || "Pending",
    className: "text-amber-700 bg-amber-50 border-amber-200",
  };
}

function splitDateTime(value) {
  if (!value) return { date: "—", time: "" };
  const [date, time] = String(value).split(" · ");
  return { date: date || value, time: time || "" };
}

function getLoyaltyForGuest(guestId) {
  return guestLoyaltyProfiles.find((p) => p.guestId === guestId) || null;
}

const TIER_ORDER = ["bronze", "silver", "gold", "platinum"];

function LoyaltyTierProgress({ points, tier }) {
  const t = GUEST_LOYALTY_TIERS[tier];
  const next =
    tier === "platinum" ? null : GUEST_LOYALTY_TIERS[TIER_ORDER[TIER_ORDER.indexOf(tier) + 1]];
  const pct = next
    ? Math.min(100, ((points - t.minPts) / (next.minPts - t.minPts)) * 100)
    : 100;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[10px]">
        <span className="font-bold" style={{ color: t.color }}>
          {t.label}
        </span>
        {next ? (
          <span className="text-gray-400 font-medium">
            {(next.minPts - points).toLocaleString()} pts to {next.label}
          </span>
        ) : (
          <span className="text-gray-400 font-medium">Max tier</span>
        )}
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: t.color }}
        />
      </div>
    </div>
  );
}

function addNightsToCheckout(checkOutStr, extraNights) {
  const { date, time } = splitDateTime(checkOutStr);
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return checkOutStr;
  parsed.setDate(parsed.getDate() + Number(extraNights));
  const formatted = parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${formatted} · ${time || DEFAULT_CHECKOUT_TIME}`;
}

const ROOM_PRICES = {
  Standard: 15000,
  Deluxe: 25000,
  Suite: 45000,
  Single: 12000,
  Family: 35000,
};

function estimateBillForStay(stay) {
  const roomType = (stay.room || "").split(" ")[0];
  const nights = Number(stay.duration) || 1;
  const roomPrice = (ROOM_PRICES[roomType] || 15000) * nights;
  const items = [
    { name: `${roomType} Room Stay (${nights} nights)`, qty: 1, price: roomPrice },
  ];
  const subtotal = roomPrice;
  const serviceCharge = Math.round(subtotal * SERVICE_CHARGE_RATE);
  const tax = Math.round(subtotal * TAX_RATE);
  const advance = Math.max(0, Number(stay.advancePayment) || 0);
  const discount = 0;
  const total = subtotal + serviceCharge + tax - discount;
  return {
    id: null,
    bookingId: stay.bookingId,
    items,
    subtotal,
    serviceCharge,
    tax,
    discount,
    advance,
    advancePaymentMethod: stay.advancePaymentMethod || "",
    total,
    balanceDue: Math.max(0, total - advance),
    paymentStatus: "unpaid",
    estimated: true,
  };
}

function getBillForStay(stay, invoiceList = []) {
  const inv = invoiceList.find((i) => i.bookingId === stay.bookingId);
  const advance = Math.max(0, Number(stay?.advancePayment) || 0);
  const advanceMethod = stay?.advancePaymentMethod || "";
  if (inv) {
    const subtotal = Number(inv.subtotal) || 0;
    const serviceCharge =
      inv.serviceCharge != null
        ? Number(inv.serviceCharge)
        : Math.round(subtotal * SERVICE_CHARGE_RATE);
    const tax =
      inv.tax != null ? Number(inv.tax) : Math.round(subtotal * TAX_RATE);
    const discount = Number(inv.discount) || 0;
    const total =
      inv.total != null && inv.serviceCharge != null
        ? Number(inv.total)
        : subtotal + serviceCharge + tax - discount;
    const paid = inv.paymentStatus === "paid";
    return {
      ...inv,
      serviceCharge,
      tax,
      advance,
      advancePaymentMethod: advanceMethod,
      total,
      balanceDue: paid ? 0 : Math.max(0, total - advance),
      estimated: false,
    };
  }
  return estimateBillForStay(stay);
}

function StayBillCard({ stay, bill, badge, brief = false, expanded = true, onToggle, showStatus = false }) {
  const purchases = (bill?.items || []).filter(Boolean);
  const addOns = purchases.filter(
    (item) => !/room stay|room \(/i.test(item.name)
  );
  const stayStatus = mapStayStatus(stay?.status);

  const detailBody = (
    <div className="p-4 space-y-3">
      {(stay.request && stay.request !== "None") && (
        <p className="text-[10px] text-gray-500">
          <span className="font-bold text-gray-400 uppercase tracking-wider">Req: </span>
          {stay.request}
        </p>
      )}

      <div>
        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-2">
          Purchases
        </p>
        {purchases.length === 0 ? (
          <p className="text-gray-400 font-medium">No purchases recorded.</p>
        ) : (
          <ul className="space-y-1.5">
            {purchases.map((item, idx) => (
              <li
                key={`${item.name}-${idx}`}
                className="flex justify-between gap-3 text-gray-700"
              >
                <span className="font-medium">
                  {item.qty > 1 ? `${item.qty}× ` : ""}
                  {item.name}
                </span>
                <span className="font-sans font-semibold shrink-0">
                  {fmtCurrency(item.qty * item.price)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {addOns.length > 0 && (
          <p className="text-[10px] text-gray-400 mt-2">
            Add-ons / extras:{" "}
            {addOns.map((a) => a.name.replace(/^Room Service:\s*/i, "")).join(", ")}
          </p>
        )}
      </div>

      <div className="bg-purple-50/50 border border-purple-100 rounded-xl p-3 space-y-1.5">
        <div className="flex justify-between items-center">
          <p className="text-[9px] text-purple-600 font-bold uppercase tracking-wider">
            Bill Summary{bill?.estimated ? " (estimated)" : ""}
          </p>
          {bill?.id && (
            <span className="text-[9px] font-bold text-gray-400 font-sans">{bill.id}</span>
          )}
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span className="font-sans font-semibold">{fmtCurrency(bill.subtotal || 0)}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Service Charge (10%)</span>
          <span className="font-sans font-semibold">
            {fmtCurrency(
              bill.serviceCharge != null
                ? bill.serviceCharge
                : Math.round((bill.subtotal || 0) * SERVICE_CHARGE_RATE)
            )}
          </span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Taxes (15%)</span>
          <span className="font-sans font-semibold">{fmtCurrency(bill.tax || 0)}</span>
        </div>
        {(bill.discount || 0) > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Discount</span>
            <span className="font-sans font-semibold">−{fmtCurrency(bill.discount)}</span>
          </div>
        )}
        {(bill.advance || 0) > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>
              Advance Paid
              {bill.advancePaymentMethod ? ` (${bill.advancePaymentMethod})` : ""}
            </span>
            <span className="font-sans font-semibold">−{fmtCurrency(bill.advance)}</span>
          </div>
        )}
        <div className="border-t border-purple-100 pt-1.5 flex justify-between items-center">
          <span className="font-bold text-purple-800">
            {(bill.advance || 0) > 0 ? "Balance Due" : "Total"}
          </span>
          <span className="font-bold text-purple-900 font-sans text-sm">
            {fmtCurrency(
              bill.balanceDue != null
                ? bill.balanceDue
                : Math.max(0, (bill.total || 0) - (bill.advance || 0))
            )}
          </span>
        </div>
        <div className="flex justify-between items-center pt-0.5">
          <span className="text-[10px] text-gray-400 font-semibold">Payment</span>
          <span
            className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${
              bill.paymentStatus === "paid"
                ? "text-emerald-600 bg-emerald-50 border-emerald-100"
                : "text-amber-600 bg-amber-50 border-amber-100"
            }`}
          >
            {(bill.paymentStatus || "unpaid").toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  );

  if (brief && !expanded) {
    return (
      <div className="border border-gray-100 rounded-2xl overflow-hidden text-xs bg-white">
        <button
          type="button"
          onClick={onToggle}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-gray-50/80 transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {badge && (
                <span className="text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 border border-gray-200">
                  {badge}
                </span>
              )}
              <p className="font-bold text-gray-900 flex items-center gap-1 truncate">
                <Bed size={12} className="text-blue-400 shrink-0" /> {stay.room}
              </p>
            </div>
            <p className="text-[10px] text-gray-400 font-sans mt-1 truncate">
              {stay.checkIn} → {stay.checkOut}
            </p>
            <p className="text-[10px] text-gray-500 mt-1">
              {purchases.length} item{purchases.length === 1 ? "" : "s"} · Total{" "}
              <span className="font-bold text-gray-800 font-sans">
                {fmtCurrency(bill.total || 0)}
              </span>
              {" · "}
              <span
                className={
                  bill.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600"
                }
              >
                {(bill.paymentStatus || "unpaid").toUpperCase()}
              </span>
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-purple-600">
            Expand <ChevronDown size={14} />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`border rounded-2xl overflow-hidden text-xs ${
        badge === "Current"
          ? "border-purple-200 shadow-sm"
          : "border-gray-100"
      }`}
    >
      <div
        className={`px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 ${
          badge === "Current" ? "bg-purple-50/60" : "bg-gray-50/80"
        }`}
      >
        <div>
          <div className="flex items-center gap-2">
            {badge && (
              <span
                className={`text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md border ${
                  badge === "Current"
                    ? "bg-purple-100 text-purple-700 border-purple-200"
                    : "bg-gray-100 text-gray-600 border-gray-200"
                }`}
              >
                {badge}
              </span>
            )}
            {showStatus && (
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${stayStatus.className}`}
              >
                {stayStatus.label}
              </span>
            )}
            <p className="font-bold text-gray-900 flex items-center gap-1">
              <Bed size={12} className="text-blue-400" /> {stay.room}
            </p>
          </div>
          <p className="text-[10px] text-gray-400 font-sans mt-1">
            {stay.checkIn} → {stay.checkOut} · {stay.duration} nights
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold text-gray-500 bg-white border border-gray-100 px-2 py-0.5 rounded-md">
            {stay.bookingId}
          </span>
          {brief && onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 hover:text-purple-800 cursor-pointer"
            >
              Collapse <ChevronUp size={14} />
            </button>
          )}
        </div>
      </div>
      {detailBody}
    </div>
  );
}

const availableFood = menuItems.filter((m) => m.available);

// RMS menu categories → friendly labels shown in the Food-to-Room dish type picker
const FOOD_CATEGORY_LABELS = {
  starters: "Starter",
  soups: "Soup",
  mains: "Main Course",
  desserts: "Dessert",
  drinks: "Drink",
};

// Ordered list of dish types that actually have available dishes
const FOOD_CATEGORY_ORDER = ["starters", "soups", "mains", "desserts", "drinks"];
const FOOD_CATEGORIES = FOOD_CATEGORY_ORDER.filter((cat) =>
  availableFood.some((m) => m.category === cat)
);

const foodByCategory = (cat) => availableFood.filter((m) => m.category === cat);

export function Guests() {
  const {
    reservationsList = [],
    setReservationsList,
    invoiceList = [],
    setInvoiceList,
    individualRoomsList = [],
    setIndividualRoomsList,
    housekeepingList: _housekeepingList = [],
    setHousekeepingList,
    setHousekeepingTasks,
    blacklistedGuestIds = [],
    setBlacklistedGuestIds,
    triggerToast,
  } = useOutletContext();

  const [search, setSearch] = useState("");
  const [guestStayFilter, setGuestStayFilter] = useState("all"); // all | current
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  const [selectedGuest, setSelectedGuest] = useState(null);
  const [viewTab, setViewTab] = useState("profile");
  const [guestToDelete, setGuestToDelete] = useState(null);
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    subject: "",
    details: "",
    status: "Open",
  });

  const [editGuest, setEditGuest] = useState(null);
  const [editForm, setEditForm] = useState({
    guestName: "",
    phone: "",
    email: "",
    idDocument: "",
    nationality: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    adults: 2,
    children: 0,
    vehicleNumbers: [""],
  });

  const [addOnGuest, setAddOnGuest] = useState(null);
  const [addOnTab, setAddOnTab] = useState("extras");
  const [extraLines, setExtraLines] = useState([emptyExtraLine()]);
  const [foodLines, setFoodLines] = useState([emptyFoodLine()]);
  const [extendNights, setExtendNights] = useState(1);
  const [hkRequestForm, setHkRequestForm] = useState({
    priority: "Medium",
    notes: "",
  });
  const [expandedPrevStays, setExpandedPrevStays] = useState({});

  const [checkoutGuest, setCheckoutGuest] = useState(null);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState("Cash");
  const [checkoutSuccess, setCheckoutSuccess] = useState(null);

  const blacklistSet = useMemo(
    () => new Set(blacklistedGuestIds),
    [blacklistedGuestIds]
  );
  const isBlacklisted = (guestId) => blacklistSet.has(guestId);

  const toggleBlacklist = (guest) => {
    if (!guest || !setBlacklistedGuestIds) return;
    const gid = guest.guestId;
    const already = blacklistSet.has(gid);
    setBlacklistedGuestIds((prev) =>
      already ? prev.filter((id) => id !== gid) : [...prev, gid]
    );
    triggerToast(
      already ? "booking" : "maintenance",
      already ? "Removed from Blacklist" : "Guest Blacklisted",
      already
        ? `${guest.guestName} can be booked again`
        : `${guest.guestName} is now flagged as blacklisted`
    );
  };

  const enrichedList = useMemo(
    () =>
      reservationsList.map((res) => ({
        ...res,
        guestId: resolveGuestId(res, reservationsList),
      })),
    [reservationsList]
  );

  const findCurrentStay = (guestId, list) => {
    const all = list
      .filter((r) => r.guestId === guestId)
      .sort((a, b) => String(b.checkIn).localeCompare(String(a.checkIn)));
    return (
      all.find((r) => isCheckedInStay(r.status)) ||
      all.find((r) => normalizeReservationStatus(r.status) === "Confirmed") ||
      all.find((r) => normalizeReservationStatus(r.status) === "Pending") ||
      null
    );
  };

  const guestDirectory = useMemo(() => {
    const byId = new Map();

    const upsert = (profile, fromRes = null) => {
      const guestId = profile.guestId || resolveGuestId(profile, reservationsList);
      if (!guestId) return;
      const existing = byId.get(guestId);
      const next = {
        guestId,
        guestName: profile.guestName || existing?.guestName || "",
        phone: profile.phone || existing?.phone || "",
        email: profile.email || existing?.email || "",
        idDocument: profile.idDocument || existing?.idDocument || "",
        nationality: profile.nationality || existing?.nationality || "",
        emergencyContactName:
          profile.emergencyContactName || existing?.emergencyContactName || "",
        emergencyContactPhone:
          profile.emergencyContactPhone || existing?.emergencyContactPhone || "",
        adults:
          profile.adults != null
            ? Number(profile.adults)
            : existing?.adults != null
              ? Number(existing.adults)
              : undefined,
        children:
          profile.children != null
            ? Number(profile.children)
            : existing?.children != null
              ? Number(existing.children)
              : undefined,
        vehicleNumbers:
          profile.vehicleNumbers?.length
            ? profile.vehicleNumbers
            : existing?.vehicleNumbers || [""],
        sourceRes: fromRes || existing?.sourceRes || null,
      };
      byId.set(guestId, next);
    };

    enrichedList.forEach((res) => upsert(res, res));
    // Always merge demo profiles so the directory shows the full seed set
    // even when localStorage still has a thin/stale reservations cache.
    demoHotelGuests.forEach((g) => {
      upsert(g, byId.get(g.guestId)?.sourceRes || null);
    });

    return Array.from(byId.values())
      .map((guest) => {
        const currentStay = findCurrentStay(guest.guestId, enrichedList);
        const fallback =
          enrichedList
            .filter((r) => r.guestId === guest.guestId)
            .sort((a, b) => String(b.checkIn).localeCompare(String(a.checkIn)))[0] || null;
        return {
          ...guest,
          adults:
            currentStay?.adults != null
              ? Number(currentStay.adults)
              : fallback?.adults != null
                ? Number(fallback.adults)
                : guest.adults,
          children:
            currentStay?.children != null
              ? Number(currentStay.children)
              : fallback?.children != null
                ? Number(fallback.children)
                : guest.children,
          currentStay,
          record: currentStay || fallback || {
            id: `guest-${guest.guestId}`,
            guestId: guest.guestId,
            guestName: guest.guestName,
            phone: guest.phone,
            email: guest.email,
            idDocument: guest.idDocument,
            nationality: guest.nationality,
            emergencyContactName: guest.emergencyContactName,
            emergencyContactPhone: guest.emergencyContactPhone,
            vehicleNumbers: guest.vehicleNumbers,
            adults: guest.adults,
            children: guest.children,
            room: "",
            checkIn: "",
            checkOut: "",
            bookingId: "",
            status: "Checked-out",
            duration: 0,
            request: "None",
            complaints: [],
          },
        };
      })
      .sort((a, b) => a.guestName.localeCompare(b.guestName));
  }, [enrichedList, reservationsList]);

  const totalGuestsCount = guestDirectory.length;
  const stayingInCount = guestDirectory.filter(
    (g) => isCheckedInStay(g.currentStay?.status)
  ).length;
  const reservedCount = guestDirectory.filter((g) => {
    const s = normalizeReservationStatus(g.currentStay?.status);
    return s === "Confirmed" || s === "Pending";
  }).length;

  const filtered = guestDirectory.filter((guest) => {
    const q = search.toLowerCase();
    const matchesSearch =
      guest.guestName.toLowerCase().includes(q) ||
      (guest.guestId || "").toLowerCase().includes(q) ||
      (guest.phone || "").toLowerCase().includes(q) ||
      (guest.currentStay?.room || "").toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (guestStayFilter === "current" && !isCheckedInStay(guest.currentStay?.status)) {
      return false;
    }

    return true;
  });

  const getCurrentAndPreviousStays = (guest) => {
    if (!guest) return { currentStay: null, previousStays: [] };
    const guestId = guest.guestId || resolveGuestId(guest, enrichedList);
    const all = enrichedList
      .filter((r) => r.guestId === guestId)
      .sort((a, b) => String(b.checkIn).localeCompare(String(a.checkIn)));

    const currentStay = findCurrentStay(guestId, enrichedList);
    const previousStays = all.filter((r) => !currentStay || r.id !== currentStay.id);
    return { currentStay, previousStays };
  };

  const getGuestComplaints = (guest) => {
    if (!guest) return [];
    return enrichedList
      .filter((r) => r.guestId === guest.guestId)
      .flatMap((r) =>
        (r.complaints || []).map((c) => ({
          ...c,
          bookingId: r.bookingId,
          room: r.room,
        }))
      );
  };

  const handleOpenView = (guest) => {
    setSelectedGuest(guest);
    setViewTab("profile");
    setExpandedPrevStays({});
    setShowComplaintForm(false);
    setComplaintForm({ subject: "", details: "", status: "Open" });
  };

  const handleAddComplaint = (e) => {
    e.preventDefault();
    if (!selectedGuest) return;
    const subject = complaintForm.subject.trim();
    const details = complaintForm.details.trim();
    if (!subject || !details) return;

    const { currentStay, previousStays } = getCurrentAndPreviousStays(selectedGuest);
    const targetId = (currentStay || previousStays[0] || selectedGuest).id;
    const now = new Date();
    const dateLabel =
      now.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }) +
      " · " +
      now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

    const newComplaint = {
      id: `c-${Date.now()}`,
      date: dateLabel,
      subject,
      details,
      status: complaintForm.status,
    };

    setReservationsList((prev) =>
      prev.map((res) => {
        if (res.id !== targetId) return res;
        return {
          ...res,
          complaints: [...(res.complaints || []), newComplaint],
        };
      })
    );

    const updatedSelected = {
      ...selectedGuest,
      ...(selectedGuest.id === targetId
        ? { complaints: [...(selectedGuest.complaints || []), newComplaint] }
        : {}),
    };
    setSelectedGuest(updatedSelected);
    setComplaintForm({ subject: "", details: "", status: "Open" });
    setShowComplaintForm(false);
    triggerToast(
      "housekeeping",
      "Complaint Recorded",
      `${subject} logged for ${selectedGuest.guestName}`
    );
  };

  const handleOpenEdit = (guest) => {
    setEditGuest(guest);
    setEditForm({
      guestName: guest.guestName || "",
      phone: guest.phone || "",
      email: guest.email || "",
      idDocument: guest.idDocument || "",
      nationality: guest.nationality || "",
      emergencyContactName: guest.emergencyContactName || "",
      emergencyContactPhone: guest.emergencyContactPhone || "",
      adults: guest.adults != null ? Number(guest.adults) : 2,
      children: guest.children != null ? Number(guest.children) : 0,
      vehicleNumbers:
        guest.vehicleNumbers?.length > 0 ? [...guest.vehicleNumbers] : [""],
    });
    setSelectedGuest(null);
  };

  const handleSaveEditGuest = (e) => {
    e.preventDefault();
    if (!editGuest) return;

    const guestId = resolveGuestId(editGuest, enrichedList);
    const vehicles = editForm.vehicleNumbers.map((v) => v.trim()).filter(Boolean);

    setReservationsList((prev) =>
      prev.map((res) => {
        const sameGuest =
          resolveGuestId(res, prev) === guestId ||
          res.guestName === editGuest.guestName;
        if (!sameGuest) return res;
        return {
          ...res,
          guestId,
          guestName: editForm.guestName.trim(),
          phone: editForm.phone.trim(),
          email: editForm.email.trim(),
          idDocument: editForm.idDocument.trim(),
          nationality: editForm.nationality.trim(),
          emergencyContactName: editForm.emergencyContactName.trim(),
          emergencyContactPhone: editForm.emergencyContactPhone.trim(),
          adults: Math.max(1, Number(editForm.adults) || 1),
          children: Math.max(0, Number(editForm.children) || 0),
          vehicleNumbers: vehicles,
        };
      })
    );

    triggerToast(
      "booking",
      "Guest Profile Saved",
      `Updated details for ${editForm.guestName}`
    );
    setEditGuest(null);
  };

  const handleOpenAddOns = (guest) => {
    setAddOnGuest(guest);
    setAddOnTab("extras");
    setExtraLines([emptyExtraLine()]);
    setFoodLines([emptyFoodLine()]);
    setExtendNights(1);
    setHkRequestForm({
      priority: "Medium",
      notes: "",
    });
    setSelectedGuest(null);
  };

  const postLineItemsToInvoice = (guest, lineItems) => {
    if (!guest || !lineItems?.length) return;
    const targetBookingId = guest.bookingId;
    const existingInvoice = invoiceList.find((inv) => inv.bookingId === targetBookingId);

    if (existingInvoice) {
      setInvoiceList((prev) =>
        prev.map((inv) => {
          if (inv.id !== existingInvoice.id) return inv;
          const updatedItems = [...inv.items];
          for (const line of lineItems) {
            const found = updatedItems.find((item) => item.name === line.name);
            if (found) {
              found.qty += line.qty;
            } else {
              updatedItems.push({ name: line.name, qty: line.qty, price: line.price });
            }
          }
          const subtotal = updatedItems.reduce((sum, it) => sum + it.qty * it.price, 0);
          const serviceCharge = Math.round(subtotal * SERVICE_CHARGE_RATE);
          const tax = Math.round(subtotal * TAX_RATE);
          const total = subtotal + serviceCharge + tax - (inv.discount || 0);
          return { ...inv, items: updatedItems, subtotal, serviceCharge, tax, total, bookedBy: inv.bookedBy || guest.bookedBy };
        })
      );
    } else {
      const roomType = guest.room.split(" ")[0];
      const stayDuration = guest.duration || 1;
      const roomStayPrice = (ROOM_PRICES[roomType] || 15000) * stayDuration;
      const newItems = [
        { name: `${roomType} Room Stay (${stayDuration} nights)`, qty: 1, price: roomStayPrice },
        ...lineItems,
      ];
      const subtotal = newItems.reduce((sum, it) => sum + it.qty * it.price, 0);
      const serviceCharge = Math.round(subtotal * SERVICE_CHARGE_RATE);
      const tax = Math.round(subtotal * TAX_RATE);
      setInvoiceList((prev) => [
        {
          id: "INV-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000),
          bookingId: targetBookingId,
          roomName: guest.room,
          customerName: guest.guestName,
          items: newItems,
          subtotal,
          serviceCharge,
          tax,
          discount: 0,
          total: subtotal + serviceCharge + tax,
          paymentStatus: "unpaid",
          createdAt: new Date().toISOString(),
          bookedBy: guest.bookedBy,
        },
        ...prev,
      ]);
    }
  };

  const handleSaveExtras = (e) => {
    e.preventDefault();
    if (!addOnGuest) return;
    const lines = extraLines
      .map((row) => {
        const addon = EXTRA_ADDONS.find((a) => a.id === row.addonId);
        const qty = Number(row.qty);
        if (!addon || !qty || qty < 1) return null;
        return { name: addon.label, qty, price: addon.price };
      })
      .filter(Boolean);
    if (!lines.length) return;
    postLineItemsToInvoice(addOnGuest, lines);
    triggerToast(
      "housekeeping",
      "Add-ons Posted",
      `Added ${lines.length} extra item(s) to ${addOnGuest.guestName}'s bill`
    );
    setAddOnGuest(null);
  };

  const handleSaveFood = (e) => {
    e.preventDefault();
    if (!addOnGuest) return;
    const lines = foodLines
      .map((row) => {
        const food = availableFood.find((m) => m.id === row.menuItemId);
        const qty = Number(row.qty);
        if (!food || !qty || qty < 1) return null;
        return { name: `Room Service: ${food.name}`, qty, price: food.price };
      })
      .filter(Boolean);
    if (!lines.length) return;
    postLineItemsToInvoice(addOnGuest, lines);
    triggerToast(
      "housekeeping",
      "Food Ordered to Room",
      `${lines.length} dish(es) sent to ${addOnGuest.room}`
    );
    setAddOnGuest(null);
  };

  const handleExtendStay = (e) => {
    e.preventDefault();
    if (!addOnGuest) return;
    const nights = Number(extendNights);
    if (!nights || nights < 1) return;
    const newDuration = Number(addOnGuest.duration || 1) + nights;
    const newCheckOut = addNightsToCheckout(addOnGuest.checkOut, nights);
    setReservationsList((prev) =>
      prev.map((res) =>
        res.id === addOnGuest.id
          ? { ...res, duration: newDuration, checkOut: newCheckOut }
          : res
      )
    );
    triggerToast(
      "booking",
      "Stay Extended",
      `${addOnGuest.guestName}: +${nights} night(s) · checkout ${newCheckOut}`
    );
    setAddOnGuest(null);
  };

  const handleSaveHkRequest = (e) => {
    e.preventDefault();
    if (!addOnGuest || !setHousekeepingList || !setHousekeepingTasks) return;
    const notes = hkRequestForm.notes.trim();
    if (!notes) return;
    const noteLine = [`Guest: ${addOnGuest.guestName}`, notes].join(" · ");

    applyGuestHousekeepingRequest({
      roomNumber: addOnGuest.room,
      priority: hkRequestForm.priority,
      notes: noteLine,
      setHousekeepingList,
      setHousekeepingTasks,
      onCapacityFull: () =>
        triggerToast(
          "housekeeping",
          "Daily Capacity Reached",
          "All cleaners are at the 8-task daily limit — request logged but task was not assigned"
        ),
    });

    triggerToast(
      "housekeeping",
      "Housekeeping Requested",
      `${addOnGuest.room} · ${hkRequestForm.priority} priority task assigned`
    );
    setAddOnGuest(null);
  };

  const handleOpenCheckout = (guest) => {
    setCheckoutGuest(guest);
    setCheckoutPaymentMethod("Cash");
  };

  const handleConfirmCheckout = () => {
    if (!checkoutGuest) return;
    const stay = checkoutGuest.currentStay;
    if (!stay) return;

    const bill = getBillForStay(stay, invoiceList);
    const loyalty = getLoyaltyForGuest(checkoutGuest.guestId);
    const dues = bill.balanceDue != null ? bill.balanceDue : 0;

    setReservationsList((prev) =>
      prev.map((res) =>
        res.id === stay.id
          ? {
              ...res,
              status: "Checked-out",
              checkoutPaymentMethod,
            }
          : res
      )
    );

    if (bill.id) {
      setInvoiceList((prev) =>
        prev.map((inv) =>
          inv.id === bill.id
            ? {
                ...inv,
                paymentStatus: "paid",
                serviceCharge: bill.serviceCharge,
                tax: bill.tax,
                total: bill.total,
                paymentMethod: checkoutPaymentMethod,
                advanceApplied: bill.advance || 0,
                bookedBy: inv.bookedBy || stay.bookedBy,
              }
            : inv
        )
      );
    } else {
      setInvoiceList((prev) => [
        {
          id:
            "INV-" +
            new Date().getFullYear() +
            "-" +
            Math.floor(1000 + Math.random() * 9000),
          bookingId: stay.bookingId,
          roomName: stay.room,
          customerName: checkoutGuest.guestName,
          items: bill.items || [],
          subtotal: bill.subtotal || 0,
          serviceCharge: bill.serviceCharge || 0,
          tax: bill.tax || 0,
          discount: bill.discount || 0,
          total: bill.total || 0,
          paymentStatus: "paid",
          paymentMethod: checkoutPaymentMethod,
          advanceApplied: bill.advance || 0,
          createdAt: new Date().toISOString(),
          bookedBy: stay.bookedBy,
        },
        ...prev,
      ]);
    }

    if (setIndividualRoomsList && stay.room) {
      const roomNo = String(stay.room).split(" ").pop();
      setIndividualRoomsList((prev) =>
        prev.map((r) =>
          String(r.roomNumber) === roomNo ? { ...r, status: "Cleaning" } : r
        )
      );
    }

    if (setHousekeepingList && setHousekeepingTasks && stay.room) {
      applyCheckoutCleaning({
        roomLabel: stay.room,
        setHousekeepingList,
        setHousekeepingTasks,
        onCapacityFull: () =>
          triggerToast(
            "housekeeping",
            "Daily Capacity Reached",
            "Room marked for cleaning, but no cleaner had capacity for a new task today"
          ),
      });
    }

    const now = new Date();
    const checkedOutAt =
      now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
      " · " +
      now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

    setCheckoutSuccess({
      guestName: checkoutGuest.guestName,
      guestId: checkoutGuest.guestId,
      phone: checkoutGuest.phone,
      email: checkoutGuest.email,
      room: stay.room,
      bookingId: stay.bookingId,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      checkedOutAt,
      loyaltyLabel: loyalty ? GUEST_LOYALTY_TIERS[loyalty.tier].label : "Not enrolled",
      bill,
      settled: dues,
      paymentMethod: checkoutPaymentMethod,
    });
    setCheckoutGuest(null);
    triggerToast(
      "booking",
      "Guest Checked Out",
      `${checkoutGuest.guestName} · ${stay.room} finalized`
    );
  };

  const handlePrintCheckout = () => {
    const s = checkoutSuccess;
    if (!s) return;
    const win = window.open("", "_blank", "noopener,noreferrer,width=720,height=900");
    if (!win) {
      triggerToast("housekeeping", "Print Blocked", "Allow pop-ups to print the check-out receipt");
      return;
    }
    const itemRows = (s.bill?.items || [])
      .filter(Boolean)
      .map(
        (it) =>
          `<tr><td>${it.qty > 1 ? `${it.qty}× ` : ""}${it.name}</td><td style="text-align:right">${fmtCurrency(
            it.qty * it.price
          )}</td></tr>`
      )
      .join("");
    const rows = [
      ["Booking ID", s.bookingId || "—"],
      ["Guest", s.guestName],
      ["Guest ID", s.guestId ? `SKU - ${s.guestId}` : "—"],
      ["Mobile", s.phone || "—"],
      ["Loyalty", s.loyaltyLabel],
      ["Room", s.room],
      ["Check-In", s.checkIn],
      ["Check-Out", s.checkOut],
      ["Checked Out", s.checkedOutAt],
    ];
    win.document.write(`<!doctype html><html><head><title>Check-out ${s.bookingId || ""}</title>
      <style>
        body{font-family:system-ui,sans-serif;padding:32px;color:#111}
        h1{font-size:18px;margin:0 0 4px}
        p{font-size:12px;color:#666;margin:0 0 20px}
        table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px}
        td{padding:7px 0;border-bottom:1px solid #eee}
        .k td:first-child{color:#666;width:45%}
        .k td:last-child{font-weight:600;text-align:right}
        .tot{font-weight:700;font-size:15px}
      </style></head><body>
      <h1>Check-out Receipt</h1>
      <p>Billfy Hotel · ${new Date().toLocaleString()}</p>
      <table class="k">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table>
      <table>${itemRows}
        <tr><td>Subtotal</td><td style="text-align:right">${fmtCurrency(s.bill?.subtotal || 0)}</td></tr>
        <tr><td>Service Charge</td><td style="text-align:right">${fmtCurrency(s.bill?.serviceCharge || 0)}</td></tr>
        <tr><td>Taxes</td><td style="text-align:right">${fmtCurrency(s.bill?.tax || 0)}</td></tr>
        ${(s.bill?.advance || 0) > 0 ? `<tr><td>Advance Paid${s.bill?.advancePaymentMethod ? ` (${s.bill.advancePaymentMethod})` : ""}</td><td style="text-align:right">−${fmtCurrency(s.bill.advance)}</td></tr>` : ""}
        <tr><td>Payment Method</td><td style="text-align:right">${s.paymentMethod || "—"}</td></tr>
        <tr class="tot"><td>Amount Settled</td><td style="text-align:right">${fmtCurrency(s.settled != null ? s.settled : s.bill?.balanceDue || 0)}</td></tr>
      </table>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleEmailCheckout = () => {
    const email = (checkoutSuccess?.email || "").trim();
    if (!email) {
      triggerToast("housekeeping", "Email Missing", "No guest email on file for this check-out");
      return;
    }
    triggerToast(
      "booking",
      "Receipt Sent",
      `Check-out receipt for ${checkoutSuccess.bookingId || checkoutSuccess.guestName} sent to ${email}`
    );
  };

  const updateEditVehicle = (index, value) => {
    setEditForm((prev) => ({
      ...prev,
      vehicleNumbers: prev.vehicleNumbers.map((v, i) => (i === index ? value : v)),
    }));
  };

  const addEditVehicle = () => {
    setEditForm((prev) => ({
      ...prev,
      vehicleNumbers: [...prev.vehicleNumbers, ""],
    }));
  };

  const removeEditVehicle = (index) => {
    setEditForm((prev) => ({
      ...prev,
      vehicleNumbers:
        prev.vehicleNumbers.length <= 1
          ? prev.vehicleNumbers
          : prev.vehicleNumbers.filter((_, i) => i !== index),
    }));
  };

  const { currentStay, previousStays } = getCurrentAndPreviousStays(selectedGuest);
  const guestComplaints = getGuestComplaints(selectedGuest);
  const guestLoyalty = selectedGuest
    ? getLoyaltyForGuest(selectedGuest.guestId)
    : null;
  const extrasTotal = extraLines.reduce((sum, row) => {
    const addon = EXTRA_ADDONS.find((a) => a.id === row.addonId);
    return sum + (addon?.price || 0) * (Number(row.qty) || 0);
  }, 0);
  const foodTotal = foodLines.reduce((sum, row) => {
    const food = availableFood.find((m) => m.id === row.menuItemId);
    return sum + (food?.price || 0) * (Number(row.qty) || 0);
  }, 0);

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto w-full">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Total Unique Guests", value: totalGuestsCount, valColor: "text-gray-800" },
          { label: "Staying In", value: stayingInCount, valColor: "text-emerald-600" },
          { label: "Reserved", value: reservedCount, valColor: "text-blue-600" },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 shadow-sm"
          >
            <div>
              <p className={`text-base font-semibold ${s.valColor}`}>{s.value}</p>
              <p className="text-[10px] text-gray-400">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Guest Directory</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">
            Monitor and search details of checked-in and reserved guests
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search guest, ID or room..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-56 shadow-sm transition-all"
            />
          </div>
          <div className="relative">
            <select
              value={guestStayFilter}
              onChange={(e) => setGuestStayFilter(e.target.value)}
              className="text-[10px] border border-gray-100 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              <option value="all">All Guests</option>
              <option value="current">Current Guests</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Guest ID</th>
                <th className="py-3 px-4 text-center">Guest Name</th>
                <th className="py-3 px-4 text-center">Mobile Number</th>
                <th className="py-3 px-4 text-center">Assigned Room</th>
                <th className="py-3 px-4 text-center">Check-In</th>
                <th className="py-3 px-4 text-center">Check-Out</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-gray-400 font-semibold">
                    No guests found
                  </td>
                </tr>
              ) : (
                filtered.map((guest) => {
                  const stay = guest.currentStay;
                  const checkIn = stay ? splitDateTime(stay.checkIn) : null;
                  const checkOut = stay ? splitDateTime(stay.checkOut) : null;

                  return (
                    <tr key={guest.guestId} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 text-gray-500 font-bold text-center font-sans">
                        SKU - {guest.guestId}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-gray-900">
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{guest.guestName}</span>
                          {isBlacklisted(guest.guestId) && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md border text-red-700 bg-red-50 border-red-200">
                              <Ban size={9} /> Blacklisted
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-sans font-semibold text-gray-700">
                        {guest.phone || "—"}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-center">
                        {stay?.room ? (
                          <div className="flex items-center gap-1 justify-center text-blue-500">
                            <Bed size={12} className="text-blue-400 shrink-0" />
                            <span>{stay.room}</span>
                          </div>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                        {checkIn ? (
                          <>
                            <div className="text-xs font-bold">{checkIn.date}</div>
                            <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                              {checkIn.time || "2:00 PM"}
                            </div>
                          </>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800 font-sans text-center">
                        {checkOut ? (
                          <>
                            <div className="text-xs font-bold">{checkOut.date}</div>
                            <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                              {checkOut.time || "11:00 AM"}
                            </div>
                          </>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <ActionMenu
                          open={activeMenuId === guest.guestId}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setMenuPosition({
                              top: rect.top + rect.height / 2,
                              left: rect.left,
                            });
                            setActiveMenuId(
                              activeMenuId === guest.guestId ? null : guest.guestId
                            );
                          }}
                          onView={() => handleOpenView(guest.record)}
                          onEdit={() => handleOpenEdit(guest.record)}
                          onAddOns={() => {
                            if (!guest.currentStay) {
                              triggerToast(
                                "housekeeping",
                                "No Current Stay",
                                `${guest.guestName} has no active reservation for add-ons`
                              );
                              return;
                            }
                            handleOpenAddOns(guest.currentStay);
                          }}
                          extraItems={[
                            {
                              key: "checkout",
                              label: "Check-out",
                              icon: LogOut,
                              onClick: () => handleOpenCheckout(guest),
                            },
                            isBlacklisted(guest.guestId)
                              ? {
                                  key: "unblacklist",
                                  label: "Remove Blacklist",
                                  icon: ShieldCheck,
                                  iconClassName: "text-emerald-500",
                                  onClick: () => toggleBlacklist(guest),
                                }
                              : {
                                  key: "blacklist",
                                  label: "Blacklist Guest",
                                  icon: Ban,
                                  danger: true,
                                  onClick: () => toggleBlacklist(guest),
                                },
                          ]}
                          onDelete={() => setGuestToDelete(guest)}
                          deleteLabel="Delete Guest"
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

      {/* View Details */}
      {selectedGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSelectedGuest(null)}
          />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-0 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Guest Details
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                    {selectedGuest.guestId} · Booking {selectedGuest.bookingId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGuest(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {[
                  { id: "profile", label: "Guest Profile" },
                  { id: "stay", label: "Stay Overview" },
                  { id: "loyalty", label: "Loyalty & Rewards" },
                  { id: "complaints", label: "Complaints" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewTab(tab.id)}
                    className={`px-4 py-2.5 text-[11px] font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                      viewTab === tab.id
                        ? "border-purple-600 text-purple-700"
                        : "border-transparent text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {tab.label}
                    {tab.id === "complaints" && guestComplaints.length > 0 && (
                      <span className="ml-1.5 text-[9px] bg-rose-50 text-rose-600 border border-rose-100 px-1.5 py-0.5 rounded-md">
                        {guestComplaints.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-5">
              {viewTab === "profile" && (
                <div className="space-y-4">
                  <div
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                      isBlacklisted(selectedGuest.guestId)
                        ? "border-red-200 bg-red-50/60"
                        : "border-gray-100 bg-gray-50/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isBlacklisted(selectedGuest.guestId) ? (
                        <ShieldAlert size={18} className="text-red-500 shrink-0" />
                      ) : (
                        <ShieldCheck size={18} className="text-emerald-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900">
                          {isBlacklisted(selectedGuest.guestId)
                            ? "Guest is Blacklisted"
                            : "Guest in Good Standing"}
                        </p>
                        <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                          {isBlacklisted(selectedGuest.guestId)
                            ? "Flagged at booking on Rooms & Reservations"
                            : "Blacklist to flag this guest during booking"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBlacklist(selectedGuest)}
                      className={`shrink-0 inline-flex items-center gap-1.5 font-bold text-[10px] uppercase tracking-wide px-3 py-2 rounded-full border transition-all cursor-pointer ${
                        isBlacklisted(selectedGuest.guestId)
                          ? "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                          : "border-red-200 text-red-600 hover:bg-red-50"
                      }`}
                    >
                      {isBlacklisted(selectedGuest.guestId) ? (
                        <>
                          <ShieldCheck size={12} /> Remove Blacklist
                        </>
                      ) : (
                        <>
                          <Ban size={12} /> Blacklist Guest
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    ["Guest Name", selectedGuest.guestName],
                    ["Guest ID", `SKU - ${selectedGuest.guestId}`],
                    ["NIC / Passport", selectedGuest.idDocument || "—"],
                    ["Nationality", selectedGuest.nationality || "—"],
                    ["Phone", selectedGuest.phone || "—"],
                    ["Email", selectedGuest.email || "—"],
                    ["Adults", selectedGuest.adults != null ? selectedGuest.adults : "—"],
                    ["Children", selectedGuest.children != null ? selectedGuest.children : "—"],
                    ["Emergency Contact", selectedGuest.emergencyContactName || "—"],
                    ["Emergency Number", selectedGuest.emergencyContactPhone || "—"],
                    [
                      "Vehicle(s)",
                      selectedGuest.vehicleNumbers?.filter(Boolean).join(", ") || "—",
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
              )}

              {viewTab === "stay" && (
                <div className="space-y-6">
                  <section className="rounded-2xl border-2 border-purple-100 bg-purple-50/20 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-purple-700 font-bold uppercase tracking-wider">
                        Current Stay
                      </p>
                      {currentStay ? (
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${
                            mapStayStatus(currentStay.status).className
                          }`}
                        >
                          {mapStayStatus(currentStay.status).label}
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold text-gray-400 bg-white border border-gray-100 px-2 py-0.5 rounded-md">
                          No active stay
                        </span>
                      )}
                    </div>
                    {currentStay ? (
                      <StayBillCard
                        stay={currentStay}
                        bill={getBillForStay(currentStay, invoiceList)}
                        badge="Current"
                        showStatus
                      />
                    ) : (
                      <div className="border border-dashed border-purple-200 bg-white/70 rounded-2xl px-4 py-8 text-center">
                        <p className="text-xs font-bold text-gray-700">
                          No current reservation or stay
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1.5 font-medium">
                          This guest has no active booking right now. Previous stays are listed below.
                        </p>
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl border border-gray-200 bg-gray-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-gray-600 font-bold uppercase tracking-wider">
                        Previous Stays
                      </p>
                      <span className="text-[9px] font-bold text-gray-400 bg-white border border-gray-100 px-2 py-0.5 rounded-md">
                        {previousStays.length} record{previousStays.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    {previousStays.length === 0 ? (
                      <p className="text-xs text-gray-400 font-medium py-2">
                        No previous stays on record.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {previousStays.map((visit) => (
                          <StayBillCard
                            key={visit.id}
                            stay={visit}
                            bill={getBillForStay(visit, invoiceList)}
                            badge="Previous"
                            brief
                            expanded={!!expandedPrevStays[visit.id]}
                            onToggle={() =>
                              setExpandedPrevStays((prev) => ({
                                ...prev,
                                [visit.id]: !prev[visit.id],
                              }))
                            }
                          />
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {viewTab === "loyalty" && (
                <div className="space-y-5">
                  {!guestLoyalty ? (
                    <div className="border border-dashed border-gray-200 rounded-2xl px-4 py-10 text-center">
                      <Crown size={22} className="mx-auto text-gray-300 mb-2" />
                      <p className="text-xs font-bold text-gray-700">Not enrolled in loyalty</p>
                      <p className="text-[10px] text-gray-400 mt-1.5 font-medium max-w-xs mx-auto">
                        This guest has no loyalty membership on record. Points and rewards will appear once enrolled.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                            Member ID
                          </p>
                          <p className="text-sm font-bold text-gray-900 font-sans mt-0.5">
                            {guestLoyalty.memberId}
                          </p>
                          <p className="text-[10px] text-gray-400 font-medium mt-1">
                            Joined {guestLoyalty.joinDate}
                          </p>
                        </div>
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border"
                          style={{
                            color: GUEST_LOYALTY_TIERS[guestLoyalty.tier].color,
                            borderColor: GUEST_LOYALTY_TIERS[guestLoyalty.tier].color + "55",
                            background: GUEST_LOYALTY_TIERS[guestLoyalty.tier].bg,
                          }}
                        >
                          <Crown size={10} />
                          {GUEST_LOYALTY_TIERS[guestLoyalty.tier].label}
                        </span>
                      </div>

                      <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 space-y-3">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500 font-medium">Current balance</span>
                          <span className="text-purple-700 font-bold font-sans">
                            {guestLoyalty.points.toLocaleString()} pts
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-500 font-medium">Lifetime points</span>
                          <span className="text-gray-800 font-semibold font-sans">
                            {guestLoyalty.lifetimePoints.toLocaleString()} pts
                          </span>
                        </div>
                        <LoyaltyTierProgress
                          points={guestLoyalty.points}
                          tier={guestLoyalty.tier}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        {[
                          { label: "Visits", value: guestLoyalty.visits },
                          {
                            label: "Total Spent",
                            value: fmtCurrency(guestLoyalty.totalSpent),
                          },
                          {
                            label: "Tier Discount",
                            value: `${GUEST_LOYALTY_TIERS[guestLoyalty.tier].discount}%`,
                          },
                        ].map((s) => (
                          <div
                            key={s.label}
                            className="bg-white border border-gray-100 rounded-xl py-3 px-2"
                          >
                            <p className="text-xs font-bold text-gray-900 font-sans">{s.value}</p>
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mt-1">
                              {s.label}
                            </p>
                          </div>
                        ))}
                      </div>

                      <section className="space-y-2.5">
                        <div className="flex items-center gap-1.5">
                          <Gift size={12} className="text-purple-500" />
                          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                            Available Rewards
                          </p>
                        </div>
                        <div className="space-y-2">
                          {hotelLoyaltyRewards.map((reward) => {
                            const canRedeem = guestLoyalty.points >= reward.pointsCost;
                            return (
                              <div
                                key={reward.id}
                                className={`flex items-start justify-between gap-3 border rounded-xl px-3.5 py-2.5 ${
                                  canRedeem
                                    ? "border-purple-100 bg-purple-50/30"
                                    : "border-gray-100 bg-white"
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-gray-900">{reward.name}</p>
                                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 leading-relaxed">
                                    {reward.description}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <p
                                    className={`text-[11px] font-bold font-sans ${
                                      canRedeem ? "text-purple-700" : "text-gray-400"
                                    }`}
                                  >
                                    {reward.pointsCost.toLocaleString()} pts
                                  </p>
                                  <p
                                    className={`text-[9px] font-bold mt-0.5 ${
                                      canRedeem ? "text-emerald-600" : "text-gray-300"
                                    }`}
                                  >
                                    {canRedeem ? "Eligible" : "Need more"}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>

                      <section className="space-y-2.5">
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                          Recent Activity
                        </p>
                        {guestLoyalty.transactions.length === 0 ? (
                          <p className="text-xs text-gray-400 font-medium py-2">
                            No loyalty activity yet.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {guestLoyalty.transactions.map((tx) => (
                              <div
                                key={tx.id}
                                className="flex items-center justify-between gap-3 border border-gray-100 rounded-xl px-3.5 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-gray-800 truncate">
                                    {tx.description}
                                  </p>
                                  <p className="text-[10px] text-gray-400 font-sans mt-0.5">
                                    {tx.date}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 text-[11px] font-bold font-sans ${
                                    tx.points >= 0 ? "text-emerald-600" : "text-rose-500"
                                  }`}
                                >
                                  {tx.points >= 0 ? "+" : ""}
                                  {tx.points.toLocaleString()} pts
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </>
                  )}
                </div>
              )}

              {viewTab === "complaints" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                      Complaint history
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowComplaintForm((v) => !v)}
                      className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <Plus size={10} /> {showComplaintForm ? "Cancel" : "Add Complaint"}
                    </button>
                  </div>

                  {showComplaintForm && (
                    <form
                      onSubmit={handleAddComplaint}
                      className="border border-purple-100 bg-purple-50/30 rounded-2xl p-4 space-y-3"
                    >
                      <div>
                        <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                          Subject
                        </label>
                        <input
                          type="text"
                          value={complaintForm.subject}
                          onChange={(e) =>
                            setComplaintForm((p) => ({ ...p, subject: e.target.value }))
                          }
                          placeholder="e.g. AC not cooling"
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-purple-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                          Details
                        </label>
                        <textarea
                          value={complaintForm.details}
                          onChange={(e) =>
                            setComplaintForm((p) => ({ ...p, details: e.target.value }))
                          }
                          rows={3}
                          placeholder="Describe the issue…"
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-purple-500 resize-none"
                          required
                        />
                      </div>
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1.5">
                            Status
                          </label>
                          <select
                            value={complaintForm.status}
                            onChange={(e) =>
                              setComplaintForm((p) => ({ ...p, status: e.target.value }))
                            }
                            className="bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-purple-500 cursor-pointer"
                          >
                            <option value="Open">Open</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-2 rounded-full text-xs shadow-md cursor-pointer"
                        >
                          Save Complaint
                        </button>
                      </div>
                    </form>
                  )}

                  {guestComplaints.length === 0 ? (
                    <p className="text-xs text-gray-400 font-medium py-6 text-center">
                      No complaints recorded for this guest.
                    </p>
                  ) : (
                    guestComplaints.map((c) => (
                      <div
                        key={c.id}
                        className="border border-gray-100 rounded-2xl p-4 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-bold text-gray-900">{c.subject}</p>
                            <p className="text-[10px] text-gray-400 font-sans mt-0.5">
                              {c.date} · {c.room}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-md border ${
                              c.status === "Open"
                                ? "text-rose-600 bg-rose-50 border-rose-100"
                                : "text-emerald-600 bg-emerald-50 border-emerald-100"
                            }`}
                          >
                            {c.status}
                          </span>
                        </div>
                        <p className="text-gray-600 leading-relaxed">{c.details}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedGuest(null)}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Guest Details only */}
      {editGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setEditGuest(null)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Edit Guest Details
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                    {resolveGuestId(editGuest, enrichedList)} · Profile only
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditGuest(null)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSaveEditGuest}
              className="flex-1 overflow-y-auto flex flex-col min-h-0"
            >
              <div className="px-6 sm:px-8 py-6 space-y-4 flex-1">
                <div>
                  <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                    Guest Name
                  </label>
                  <input
                    type="text"
                    value={editForm.guestName}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, guestName: e.target.value }))
                    }
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      NIC or Passport
                    </label>
                    <input
                      type="text"
                      value={editForm.idDocument}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, idDocument: e.target.value }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Nationality
                    </label>
                    <input
                      type="text"
                      value={editForm.nationality}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, nationality: e.target.value }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Adults
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editForm.adults}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          adults: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Children
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editForm.children}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          children: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={editForm.phone}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, phone: e.target.value }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, email: e.target.value }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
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
                      value={editForm.emergencyContactName}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          emergencyContactName: e.target.value,
                        }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Emergency Contact Number
                    </label>
                    <input
                      type="text"
                      value={editForm.emergencyContactPhone}
                      onChange={(e) =>
                        setEditForm((p) => ({
                          ...p,
                          emergencyContactPhone: e.target.value,
                        }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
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
                      onClick={addEditVehicle}
                      className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <Plus size={10} /> Add Vehicle
                    </button>
                  </div>
                  <div className="space-y-2">
                    {editForm.vehicleNumbers.map((vehicle, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={vehicle}
                          onChange={(e) => updateEditVehicle(index, e.target.value)}
                          className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500"
                        />
                        {editForm.vehicleNumbers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeEditVehicle(index)}
                            className="shrink-0 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex gap-2 justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setEditGuest(null)}
                  className="px-4 py-2.5 text-xs text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add-ons: extras / food / extend */}
      {addOnGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setAddOnGuest(null)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-0 border-b border-gray-100 shrink-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">Add-ons</h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                    {addOnGuest.guestName} · {addOnGuest.room}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddOnGuest(null)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {[
                  { id: "extras", label: "Extra Add-ons" },
                  { id: "food", label: "Food to Room" },
                  { id: "extend", label: "Extend Stay" },
                  { id: "housekeeping", label: "Housekeeping" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAddOnTab(tab.id)}
                    className={`px-3.5 py-2.5 text-[11px] font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                      addOnTab === tab.id
                        ? "border-purple-600 text-purple-700"
                        : "border-transparent text-gray-400 hover:text-gray-600"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
              {addOnTab === "extras" && (
                <form onSubmit={handleSaveExtras} className="space-y-4">
                  <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                    Add items one by one
                  </p>

                  <div className="space-y-3">
                    {extraLines.map((row, index) => {
                      const addon = EXTRA_ADDONS.find((a) => a.id === row.addonId);
                      return (
                        <div
                          key={row.key}
                          className="border border-gray-100 rounded-2xl p-3 space-y-2 bg-gray-50/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] font-bold text-gray-400 uppercase">
                              Item {index + 1}
                            </span>
                            {extraLines.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExtraLines((prev) => prev.filter((_, i) => i !== index))
                                }
                                className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                          <select
                            value={row.addonId}
                            onChange={(e) =>
                              setExtraLines((prev) =>
                                prev.map((r, i) =>
                                  i === index ? { ...r, addonId: e.target.value } : r
                                )
                              )
                            }
                            className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-purple-500 cursor-pointer"
                          >
                            {EXTRA_ADDONS.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.label}
                              </option>
                            ))}
                          </select>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Unit Price
                              </label>
                              <div className="w-full bg-white border border-gray-100 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 font-sans">
                                {fmtCurrency(addon?.price || 0)}
                              </div>
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Qty
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={row.qty}
                                onChange={(e) =>
                                  setExtraLines((prev) =>
                                    prev.map((r, i) =>
                                      i === index ? { ...r, qty: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-purple-500 font-sans"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Line total
                              </label>
                              <div className="w-full bg-white border border-gray-100 rounded-xl px-3 py-2 text-xs font-bold text-purple-800 font-sans">
                                {fmtCurrency((addon?.price || 0) * (Number(row.qty) || 0))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setExtraLines((prev) => [...prev, emptyExtraLine()])}
                      className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <Plus size={10} /> Add Add-on
                    </button>
                  </div>

                  <div className="bg-purple-50/50 border border-purple-100 rounded-xl px-3.5 py-2.5 flex justify-between text-xs">
                    <span className="text-gray-500 font-semibold">Extras total</span>
                    <span className="font-bold text-purple-900 font-sans">
                      {fmtCurrency(extrasTotal)}
                    </span>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddOnGuest(null)}
                      className="px-4 py-2.5 text-xs text-gray-500 rounded-full hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer"
                    >
                      Post to Invoice
                    </button>
                  </div>
                </form>
              )}

              {addOnTab === "food" && (
                <form onSubmit={handleSaveFood} className="space-y-4">
                  <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                    Dishes for room service
                  </p>

                  <div className="space-y-3">
                    {foodLines.map((row, index) => {
                      const dishesForType = foodByCategory(row.category);
                      const food = availableFood.find((m) => m.id === row.menuItemId);
                      return (
                        <div
                          key={row.key}
                          className="border border-gray-100 rounded-2xl p-3 space-y-2 bg-gray-50/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] font-bold text-gray-400 uppercase">
                              Dish {index + 1}
                            </span>
                            {foodLines.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setFoodLines((prev) => prev.filter((_, i) => i !== index))
                                }
                                className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Dish Type
                              </label>
                              <select
                                value={row.category}
                                onChange={(e) => {
                                  const nextCat = e.target.value;
                                  const firstDish = foodByCategory(nextCat)[0];
                                  setFoodLines((prev) =>
                                    prev.map((r, i) =>
                                      i === index
                                        ? {
                                            ...r,
                                            category: nextCat,
                                            menuItemId: firstDish?.id || "",
                                          }
                                        : r
                                    )
                                  );
                                }}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-purple-500 cursor-pointer"
                              >
                                {FOOD_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {FOOD_CATEGORY_LABELS[cat] || cat}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Dish Name
                              </label>
                              <select
                                value={row.menuItemId}
                                onChange={(e) =>
                                  setFoodLines((prev) =>
                                    prev.map((r, i) =>
                                      i === index ? { ...r, menuItemId: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-purple-500 cursor-pointer"
                              >
                                {dishesForType.map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Unit Price
                              </label>
                              <div className="w-full bg-white border border-gray-100 rounded-xl px-3 py-2 text-xs font-semibold text-gray-700 font-sans">
                                {fmtCurrency(food?.price || 0)}
                              </div>
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Qty
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={row.qty}
                                onChange={(e) =>
                                  setFoodLines((prev) =>
                                    prev.map((r, i) =>
                                      i === index ? { ...r, qty: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-purple-500 font-sans"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 font-bold uppercase mb-1">
                                Line total
                              </label>
                              <div className="w-full bg-white border border-gray-100 rounded-xl px-3 py-2 text-xs font-bold text-purple-800 font-sans">
                                {fmtCurrency((food?.price || 0) * (Number(row.qty) || 0))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setFoodLines((prev) => [...prev, emptyFoodLine()])}
                      className="inline-flex items-center gap-1 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-100 font-bold text-[9px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <Plus size={10} /> Add Dish
                    </button>
                  </div>

                  <div className="bg-purple-50/50 border border-purple-100 rounded-xl px-3.5 py-2.5 flex justify-between text-xs">
                    <span className="text-gray-500 font-semibold">Food total</span>
                    <span className="font-bold text-purple-900 font-sans">
                      {fmtCurrency(foodTotal)}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400">
                    Delivered to room {addOnGuest.room} and posted to the guest invoice.
                  </p>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddOnGuest(null)}
                      className="px-4 py-2.5 text-xs text-gray-500 rounded-full hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer"
                    >
                      Order to Room
                    </button>
                  </div>
                </form>
              )}

              {addOnTab === "extend" && (
                <form onSubmit={handleExtendStay} className="space-y-4">
                  <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-400 font-bold uppercase text-[9px]">
                        Current checkout
                      </span>
                      <span className="font-semibold font-sans">{addOnGuest.checkOut}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400 font-bold uppercase text-[9px]">
                        Current nights
                      </span>
                      <span className="font-semibold">{addOnGuest.duration}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200/60 pt-2">
                      <span className="text-gray-400 font-bold uppercase text-[9px]">
                        New checkout
                      </span>
                      <span className="font-bold text-purple-700 font-sans">
                        {addNightsToCheckout(addOnGuest.checkOut, extendNights || 1)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Extra Nights
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={extendNights}
                      onChange={(e) => setExtendNights(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-sans"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddOnGuest(null)}
                      className="px-4 py-2.5 text-xs text-gray-500 rounded-full hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer"
                    >
                      Extend Stay
                    </button>
                  </div>
                </form>
              )}

              {addOnTab === "housekeeping" && (
                <form onSubmit={handleSaveHkRequest} className="space-y-4">
                  <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-gray-400 font-bold uppercase text-[9px]">Room</span>
                      <span className="font-semibold">{addOnGuest.room}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400 font-bold uppercase text-[9px]">Guest</span>
                      <span className="font-semibold">{addOnGuest.guestName}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 pt-1">
                      Sent to the Housekeeping board as Need Cleaning. Use Extra Add-ons for towels, toiletries, etc.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Priority *
                    </label>
                    <select
                      value={hkRequestForm.priority}
                      onChange={(e) =>
                        setHkRequestForm((p) => ({ ...p, priority: e.target.value }))
                      }
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 cursor-pointer"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                      Notes *
                    </label>
                    <textarea
                      value={hkRequestForm.notes}
                      onChange={(e) =>
                        setHkRequestForm((p) => ({ ...p, notes: e.target.value }))
                      }
                      rows={3}
                      placeholder="Describe the housekeeping task…"
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 resize-none placeholder-gray-400"
                      required
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAddOnGuest(null)}
                      className="px-4 py-2.5 text-xs text-gray-500 rounded-full hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-full text-xs shadow-md cursor-pointer"
                    >
                      Send Request
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Guest */}
      {guestToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setGuestToDelete(null)}
          />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-gray-900 text-sm font-bold">Delete Guest</h3>
            <p className="text-[10px] text-gray-400 mt-0.5">Warning Action Confirmation</p>
            <p className="text-xs text-gray-600 leading-relaxed my-5 font-semibold">
              Are you sure you want to delete guest{" "}
              <span className="font-bold text-gray-900">{guestToDelete.guestName}</span> (
              {guestToDelete.guestId})? This removes the guest and all related stay records
              from the directory.
            </p>
            <div className="flex gap-3 border-t border-gray-50 pt-4 mt-5">
              <button
                type="button"
                onClick={() => setGuestToDelete(null)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-550 font-semibold px-4 py-2.5 rounded-full text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const gid = guestToDelete.guestId;
                  setReservationsList((prev) =>
                    prev.filter((res) => resolveGuestId(res, prev) !== gid)
                  );
                  triggerToast(
                    "booking",
                    "Guest Removed",
                    `Removed ${guestToDelete.guestName} from directory`
                  );
                  setGuestToDelete(null);
                }}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold px-4 py-2.5 rounded-full text-xs shadow-md cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Check-out finalize */}
      {checkoutGuest && (() => {
        const stay = checkoutGuest.currentStay;
        const bill = stay ? getBillForStay(stay, invoiceList) : null;
        const loyalty = getLoyaltyForGuest(checkoutGuest.guestId);
        const dues = bill
          ? bill.paymentStatus === "paid"
            ? 0
            : bill.balanceDue != null
              ? bill.balanceDue
              : Math.max(0, (bill.total || 0) - (bill.advance || 0))
          : 0;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 sm:p-10">
            <div className="fixed inset-0 bg-black/40" onClick={() => setCheckoutGuest(null)} />
            <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
              <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0 flex justify-between items-start">
                <div>
                  <h3 className="text-gray-900 text-base font-bold tracking-tight">
                    Check-out Guest
                  </h3>
                  <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                    Finalize stay and settle dues
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutGuest(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    ["Guest Name", checkoutGuest.guestName],
                    ["Mobile Number", checkoutGuest.phone || "—"],
                    [
                      "Loyalty Status",
                      loyalty ? GUEST_LOYALTY_TIERS[loyalty.tier].label : "Not enrolled",
                    ],
                    ["Assigned Room", stay?.room || "—"],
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

                {!stay ? (
                  <div className="border border-dashed border-gray-200 bg-gray-50/60 rounded-2xl px-4 py-10 text-center">
                    <AlertTriangle size={22} className="mx-auto text-amber-400 mb-2" />
                    <p className="text-xs font-bold text-gray-700">No current stay to check out</p>
                    <p className="text-[10px] text-gray-400 mt-1.5 font-medium max-w-xs mx-auto">
                      {checkoutGuest.guestName} has no active (checked-in or reserved) stay right now. There is nothing to finalize.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="border border-gray-100 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/80 flex items-center justify-between">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                          Bill Summary{bill.estimated ? " (estimated)" : ""}
                        </p>
                        <span className="text-[9px] font-bold text-gray-400 font-sans">
                          {stay.bookingId}
                        </span>
                      </div>
                      <div className="p-4 space-y-2 text-xs">
                        {(bill.items || []).filter(Boolean).map((item, idx) => (
                          <div key={`${item.name}-${idx}`} className="flex justify-between gap-3 text-gray-600">
                            <span className="font-medium">
                              {item.qty > 1 ? `${item.qty}× ` : ""}
                              {item.name}
                            </span>
                            <span className="font-sans font-semibold shrink-0">
                              {fmtCurrency(item.qty * item.price)}
                            </span>
                          </div>
                        ))}
                        <div className="flex justify-between text-gray-600 border-t border-gray-100 pt-2">
                          <span>Subtotal</span>
                          <span className="font-sans font-semibold">{fmtCurrency(bill.subtotal || 0)}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Service Charge (10%)</span>
                          <span className="font-sans font-semibold">
                            {fmtCurrency(bill.serviceCharge || 0)}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span>Taxes (15%)</span>
                          <span className="font-sans font-semibold">{fmtCurrency(bill.tax || 0)}</span>
                        </div>
                        {(bill.discount || 0) > 0 && (
                          <div className="flex justify-between text-emerald-600">
                            <span>Discount</span>
                            <span className="font-sans font-semibold">−{fmtCurrency(bill.discount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between items-center border-t border-gray-100 pt-2">
                          <span className="font-bold text-gray-800">Bill Total</span>
                          <span className="font-bold text-gray-900 font-sans text-sm">
                            {fmtCurrency(bill.total || 0)}
                          </span>
                        </div>
                        {(bill.advance || 0) > 0 ? (
                          <div className="flex justify-between items-center rounded-xl px-3 py-2 border text-emerald-700 bg-emerald-50 border-emerald-200">
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                              Advance Paid
                              {bill.advancePaymentMethod
                                ? ` · ${bill.advancePaymentMethod}`
                                : ""}
                            </span>
                            <span className="font-bold font-sans text-sm">
                              −{fmtCurrency(bill.advance)}
                            </span>
                          </div>
                        ) : (
                          <div className="rounded-xl px-3 py-2 border border-gray-100 bg-gray-50/80 text-[10px] text-gray-400 font-medium">
                            No advance payment recorded on this booking
                          </div>
                        )}
                        <div
                          className={`flex justify-between items-center rounded-xl px-3 py-2 border ${
                            dues > 0
                              ? "text-amber-700 bg-amber-50 border-amber-200"
                              : "text-emerald-700 bg-emerald-50 border-emerald-200"
                          }`}
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wider">
                            Unpaid Dues
                          </span>
                          <span className="font-bold font-sans text-sm">{fmtCurrency(dues)}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-2">
                        Payment Method *
                      </label>
                      <select
                        value={checkoutPaymentMethod}
                        onChange={(e) => setCheckoutPaymentMethod(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 cursor-pointer"
                      >
                        {CHECKOUT_PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex gap-2 justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setCheckoutGuest(null)}
                  className="px-4 py-2.5 text-xs text-gray-500 hover:text-gray-800 rounded-full hover:bg-gray-50 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!stay}
                  onClick={handleConfirmCheckout}
                  className={`inline-flex items-center gap-1.5 font-semibold px-5 py-2.5 rounded-full text-xs transition-colors shadow-md ${
                    stay
                      ? "bg-purple-600 hover:bg-purple-700 text-white cursor-pointer"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                  }`}
                >
                  <LogOut size={13} />
                  {dues > 0 ? "Settle & Check-out" : "Confirm Check-out"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Check-out success */}
      {checkoutSuccess && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 sm:p-10">
          <div className="fixed inset-0 bg-black/40" onClick={() => setCheckoutSuccess(null)} />
          <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
            <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0 flex justify-between items-start">
              <div>
                <h3 className="text-gray-900 text-base font-bold tracking-tight">
                  Check-out Complete
                </h3>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                  {checkoutSuccess.bookingId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutSuccess(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-3">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900">{checkoutSuccess.guestName}</p>
                  <p className="text-[10px] text-gray-500 font-medium mt-1 font-sans">
                    {[checkoutSuccess.room, checkoutSuccess.loyaltyLabel]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  ["Mobile", checkoutSuccess.phone || "—"],
                  ["Checked Out", checkoutSuccess.checkedOutAt],
                  ["Check-In", checkoutSuccess.checkIn],
                  ["Check-Out", checkoutSuccess.checkOut],
                  ["Payment Method", checkoutSuccess.paymentMethod || "—"],
                  [
                    "Advance Applied",
                    (checkoutSuccess.bill?.advance || 0) > 0
                      ? fmtCurrency(checkoutSuccess.bill.advance)
                      : "None",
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

              <div className="bg-purple-50/50 border border-purple-100 rounded-xl px-3.5 py-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Service Charge</span>
                  <span className="font-sans font-semibold">
                    {fmtCurrency(checkoutSuccess.bill?.serviceCharge || 0)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Taxes</span>
                  <span className="font-sans font-semibold">
                    {fmtCurrency(checkoutSuccess.bill?.tax || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-purple-100 pt-1.5">
                  <span className="text-[9px] text-purple-600 uppercase tracking-wider font-bold">
                    Amount Settled
                  </span>
                  <span className="text-gray-900 font-bold font-sans text-sm">
                    {fmtCurrency(
                      checkoutSuccess.settled != null
                        ? checkoutSuccess.settled
                        : checkoutSuccess.bill?.balanceDue || 0
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex flex-col sm:flex-row gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrintCheckout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                <Printer size={13} /> Print
              </button>
              <button
                type="button"
                onClick={handleEmailCheckout}
                className="flex-1 inline-flex items-center justify-center gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                <Mail size={13} /> Send Email
              </button>
              <button
                type="button"
                onClick={() => setCheckoutSuccess(null)}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
