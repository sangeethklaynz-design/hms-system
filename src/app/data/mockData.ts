// ─── Currency helper ─────────────────────────────────────────────────────────
/** Formats a number as Sri Lankan Rupees: LKR 1,250 */
export const fmtCurrency = (n: number): string =>
  `LKR\u00a0${Math.round(n).toLocaleString("en-US")}`;

import {
  HOUSEKEEPING_CLEANERS,
  dummyAssigneesForStatus,
} from "../utils/housekeepingHelpers.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export type RoomStatus = "Available" | "Occupied" | "Reserved" | "Maintenance";
export type ReservationStatus =
  | "Pending"
  | "Confirmed"
  | "Checked-in"
  | "Checked-out"
  | "Cancelled"
  | "No-show";

export const RESERVATION_STATUS_OPTIONS: ReservationStatus[] = [
  "Pending",
  "Confirmed",
  "Checked-in",
  "Checked-out",
  "Cancelled",
  "No-show",
];

/** Map legacy labels to the current status set. */
export const normalizeReservationStatus = (
  status?: string | null
): ReservationStatus | string => {
  if (status === "In Progress") return "Checked-in";
  if (status === "Checked Out") return "Checked-out";
  return status || "Pending";
};

export const isCheckedInStay = (status?: string | null): boolean =>
  normalizeReservationStatus(status) === "Checked-in";
export type HousekeepingStatus = "Ready" | "Cleaning in Progress" | "Need Cleaning" | "Needs Inspection";
export type PaymentStatus = "unpaid" | "paid" | "partial";
export type PaymentMethod = "cash" | "card" | "mobile" | "bank transfer";

export interface Room {
  id: string;
  name: string;
  type: string;
  price: number;
  guests: number;
  size: number; // in m²
  bedType: string;
  facilities?: string[];
  description: string;
  availability: string; // e.g. "28/40 Rooms"
  status: RoomStatus;
  image: string;
}

export interface HotelReservation {
  id: string;
  guestName: string;
  guestId?: string;
  bookingId: string;
  room: string;
  request: string;
  duration: number; // nights for rooms; hours when durationUnit is "hours"
  durationUnit?: "nights" | "hours";
  serviceBooking?: boolean;
  guests?: number;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  adults?: number;
  children?: number;
  phone?: string;
  email?: string;
  idDocument?: string;
  nationality?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  vehicleNumbers?: string[];
  complaints?: GuestComplaint[];
  bookedAt?: string;
  /** Receptionist / staff who created the booking */
  bookedBy?: string;
  advancePayment?: number;
  advancePaymentMethod?: PaymentMethod | string;
}

export interface GuestComplaint {
  id: string;
  date: string;
  subject: string;
  details: string;
  status: "Open" | "Resolved";
}

/** Past guest profiles for Book Room autocomplete demos */
export interface HotelGuestProfile {
  guestId: string;
  guestName: string;
  phone: string;
  email: string;
  idDocument: string;
  nationality: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  vehicleNumbers: string[];
  adults?: number;
  children?: number;
}

export const demoHotelGuests: HotelGuestProfile[] = [
  {
    guestId: "10000001",
    guestName: "Thomas Jussy",
    phone: "+94 77 123 4567",
    email: "thomas.j@gmail.com",
    idDocument: "199012345678",
    nationality: "Sri Lankan",
    emergencyContactName: "Maria Jussy",
    emergencyContactPhone: "+94 77 987 6543",
    vehicleNumbers: ["WP CAB-1234", "KY-8821"],
    adults: 2,
    children: 0,
  },
  {
    guestId: "10000002",
    guestName: "Angela Corn",
    phone: "+94 71 555 0101",
    email: "angela.corn@email.com",
    idDocument: "N9876543",
    nationality: "British",
    emergencyContactName: "David Corn",
    emergencyContactPhone: "+44 7700 900123",
    vehicleNumbers: ["WP CAR-7788"],
    adults: 2,
    children: 1,
  },
  {
    guestId: "10000003",
    guestName: "Priya Fernando",
    phone: "+94 76 222 3344",
    email: "priya.f@email.com",
    idDocument: "198512345V",
    nationality: "Sri Lankan",
    emergencyContactName: "Ruwan Fernando",
    emergencyContactPhone: "+94 76 111 2233",
    vehicleNumbers: ["WP AAA-4521"],
    adults: 1,
    children: 0,
  },
  {
    guestId: "10000004",
    guestName: "James Chen",
    phone: "+65 9123 4567",
    email: "james.chen@email.com",
    idDocument: "E1234567A",
    nationality: "Singaporean",
    emergencyContactName: "Mei Chen",
    emergencyContactPhone: "+65 9876 5432",
    vehicleNumbers: ["SBA 1234A", "SGL 8890C"],
    adults: 2,
    children: 0,
  },
  {
    guestId: "10000005",
    guestName: "Sophie Müller",
    phone: "+49 170 1234567",
    email: "sophie.mueller@email.com",
    idDocument: "C01X2Y3Z4",
    nationality: "German",
    emergencyContactName: "Hans Müller",
    emergencyContactPhone: "+49 170 7654321",
    vehicleNumbers: ["B-SM 2045"],
    adults: 2,
    children: 1,
  },
  {
    guestId: "10000006",
    guestName: "Arjun Patel",
    phone: "+91 98 200 1122",
    email: "arjun.patel@email.com",
    idDocument: "A9876543",
    nationality: "Indian",
    emergencyContactName: "Neha Patel",
    emergencyContactPhone: "+91 98 200 3344",
    vehicleNumbers: ["KA 01 AB 4521"],
    adults: 2,
    children: 2,
  },
  {
    guestId: "10000007",
    guestName: "Emily Watson",
    phone: "+1 415 555 0198",
    email: "emily.watson@email.com",
    idDocument: "P7788123",
    nationality: "American",
    emergencyContactName: "Mark Watson",
    emergencyContactPhone: "+1 415 555 0199",
    vehicleNumbers: [],
    adults: 1,
    children: 0,
  },
  {
    guestId: "10000008",
    guestName: "Hiroshi Tanaka",
    phone: "+81 90 1234 5678",
    email: "h.tanaka@email.com",
    idDocument: "TR1234567",
    nationality: "Japanese",
    emergencyContactName: "Yuki Tanaka",
    emergencyContactPhone: "+81 90 8765 4321",
    vehicleNumbers: ["品川 500 あ 12-34"],
    adults: 2,
    children: 0,
  },
  {
    guestId: "10000009",
    guestName: "Amaya Silva",
    phone: "+94 75 888 2211",
    email: "amaya.silva@email.com",
    idDocument: "199512345V",
    nationality: "Sri Lankan",
    emergencyContactName: "Kasun Silva",
    emergencyContactPhone: "+94 75 888 2212",
    vehicleNumbers: ["WP CAC-9090"],
    adults: 2,
    children: 2,
  },
  {
    guestId: "10000010",
    guestName: "Lucas Bernard",
    phone: "+33 6 12 34 56 78",
    email: "lucas.bernard@email.com",
    idDocument: "FR19X8Y7Z6",
    nationality: "French",
    emergencyContactName: "Claire Bernard",
    emergencyContactPhone: "+33 6 98 76 54 32",
    vehicleNumbers: ["75-AB-1234"],
    adults: 1,
    children: 0,
  },
];

// ─── Hotel Guest Loyalty & Rewards ───────────────────────────────────────────

export type GuestLoyaltyTier = "bronze" | "silver" | "gold" | "platinum";

export interface GuestLoyaltyTxn {
  id: string;
  type: "earn" | "redeem" | "bonus";
  points: number;
  description: string;
  date: string;
  balanceAfter: number;
}

export interface GuestLoyaltyProfile {
  guestId: string;
  memberId: string;
  points: number;
  lifetimePoints: number;
  tier: GuestLoyaltyTier;
  visits: number;
  totalSpent: number;
  joinDate: string;
  transactions: GuestLoyaltyTxn[];
}

export interface HotelLoyaltyReward {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  category: "discount" | "freeitem" | "upgrade" | "special";
}

export const GUEST_LOYALTY_TIERS: Record<
  GuestLoyaltyTier,
  { label: string; minPts: number; maxPts: number | null; discount: number; color: string; bg: string }
> = {
  bronze:   { label: "Bronze",   minPts: 0,     maxPts: 999,   discount: 0,  color: "#cd7f32", bg: "rgba(205,127,50,0.15)" },
  silver:   { label: "Silver",   minPts: 1000,  maxPts: 4999,  discount: 5,  color: "#94a3b8", bg: "rgba(148,163,184,0.15)" },
  gold:     { label: "Gold",     minPts: 5000,  maxPts: 14999, discount: 10, color: "#ca8a04", bg: "rgba(202,138,4,0.12)" },
  platinum: { label: "Platinum", minPts: 15000, maxPts: null,  discount: 15, color: "#7c3aed", bg: "rgba(124,58,237,0.12)" },
};

export const hotelLoyaltyRewards: HotelLoyaltyReward[] = [
  { id: "hlr1", name: "Late Check-Out", description: "Complimentary late check-out until 2:00 PM", pointsCost: 800, category: "upgrade" },
  { id: "hlr2", name: "Room Upgrade", description: "One-category room upgrade (subject to availability)", pointsCost: 2500, category: "upgrade" },
  { id: "hlr3", name: "Free Breakfast", description: "Complimentary breakfast for 2 guests", pointsCost: 1200, category: "freeitem" },
  { id: "hlr4", name: "5% Stay Discount", description: "5% off room charges on next stay", pointsCost: 1500, category: "discount" },
  { id: "hlr5", name: "Spa Voucher", description: "LKR 5,000 spa credit", pointsCost: 4000, category: "special" },
  { id: "hlr6", name: "Welcome Amenity", description: "Fruit basket & welcome drink on arrival", pointsCost: 600, category: "freeitem" },
];

export const guestLoyaltyProfiles: GuestLoyaltyProfile[] = [
  {
    guestId: "10000001",
    memberId: "LOY-1001",
    points: 6420,
    lifetimePoints: 12800,
    tier: "gold",
    visits: 8,
    totalSpent: 384000,
    joinDate: "2024-06-12",
    transactions: [
      { id: "glt1", type: "earn", points: 850, description: "Stay · Deluxe 502 · Jul 2026", date: "2026-07-14", balanceAfter: 6420 },
      { id: "glt2", type: "redeem", points: -800, description: "Late Check-Out redeemed", date: "2026-05-12", balanceAfter: 5570 },
      { id: "glt3", type: "earn", points: 620, description: "Stay · Deluxe 401 · May 2026", date: "2026-05-12", balanceAfter: 6370 },
      { id: "glt4", type: "bonus", points: 500, description: "Returning guest bonus", date: "2026-03-13", balanceAfter: 5750 },
    ],
  },
  {
    guestId: "10000002",
    memberId: "LOY-1002",
    points: 18100,
    lifetimePoints: 24500,
    tier: "platinum",
    visits: 12,
    totalSpent: 720000,
    joinDate: "2023-11-02",
    transactions: [
      { id: "glt5", type: "earn", points: 1100, description: "Stay · Suite 701 · May 2026", date: "2026-05-14", balanceAfter: 18100 },
      { id: "glt6", type: "redeem", points: -2500, description: "Room Upgrade redeemed", date: "2026-04-22", balanceAfter: 17000 },
    ],
  },
  {
    guestId: "10000003",
    memberId: "LOY-1003",
    points: 980,
    lifetimePoints: 2100,
    tier: "bronze",
    visits: 3,
    totalSpent: 63000,
    joinDate: "2025-09-18",
    transactions: [
      { id: "glt7", type: "earn", points: 420, description: "Stay · Standard 110 · May 2026", date: "2026-05-02", balanceAfter: 980 },
    ],
  },
  {
    guestId: "10000004",
    memberId: "LOY-1004",
    points: 3200,
    lifetimePoints: 5600,
    tier: "silver",
    visits: 5,
    totalSpent: 168000,
    joinDate: "2025-01-08",
    transactions: [
      { id: "glt8", type: "earn", points: 980, description: "Stay · Deluxe 303 · Jul 2026", date: "2026-07-12", balanceAfter: 3200 },
      { id: "glt9", type: "earn", points: 540, description: "Stay · Deluxe 202 · Apr 2026", date: "2026-04-30", balanceAfter: 2220 },
    ],
  },
  {
    guestId: "10000005",
    memberId: "LOY-1005",
    points: 5100,
    lifetimePoints: 8900,
    tier: "gold",
    visits: 6,
    totalSpent: 267000,
    joinDate: "2024-10-21",
    transactions: [
      { id: "glt10", type: "earn", points: 750, description: "Stay · Deluxe 305 · Apr 2026", date: "2026-04-19", balanceAfter: 5100 },
      { id: "glt11", type: "redeem", points: -1200, description: "Free Breakfast redeemed", date: "2026-04-16", balanceAfter: 4350 },
    ],
  },
  {
    guestId: "10000006",
    memberId: "LOY-1006",
    points: 1450,
    lifetimePoints: 1450,
    tier: "silver",
    visits: 2,
    totalSpent: 43500,
    joinDate: "2026-02-14",
    transactions: [
      { id: "glt12", type: "earn", points: 450, description: "Stay · Standard 110 · Jul 2026", date: "2026-07-15", balanceAfter: 1450 },
      { id: "glt13", type: "bonus", points: 1000, description: "Welcome enrollment bonus", date: "2026-02-14", balanceAfter: 1000 },
    ],
  },
  {
    guestId: "10000008",
    memberId: "LOY-1008",
    points: 720,
    lifetimePoints: 720,
    tier: "bronze",
    visits: 1,
    totalSpent: 21600,
    joinDate: "2026-06-01",
    transactions: [
      { id: "glt14", type: "bonus", points: 500, description: "New member bonus", date: "2026-06-01", balanceAfter: 500 },
      { id: "glt15", type: "earn", points: 220, description: "Advance booking points", date: "2026-07-01", balanceAfter: 720 },
    ],
  },
  {
    guestId: "10000010",
    memberId: "LOY-1010",
    points: 2400,
    lifetimePoints: 4100,
    tier: "silver",
    visits: 4,
    totalSpent: 123000,
    joinDate: "2025-05-30",
    transactions: [
      { id: "glt16", type: "earn", points: 680, description: "Stay · Deluxe 305 · Jun 2026", date: "2026-06-05", balanceAfter: 2400 },
    ],
  },
];

export interface HousekeepingItem {
  id: string;
  roomType: string;
  roomNumber: string;
  floor: string;
  status: HousekeepingStatus;
  reservationStatus: "Checked-In" | "Checked-Out" | "Reserved";
  priority: "High" | "Medium" | "Low" | "No Priority";
  notes: string;
  lastCleaned?: string;
  /** Dummy / display assignees for non-ready rooms (Ready rooms have none). */
  assignedCleaners?: string;
}

export type CleaningScheduleStatus = "Scheduled" | "In Progress" | "Completed" | "Skipped";
export type CleaningShift = "Morning" | "Afternoon" | "Evening";

export interface CleaningSchedule {
  id: string;
  roomNumber: string;
  roomType: string;
  floor: string;
  scheduledDate: string;
  timeSlot: string;
  shift: CleaningShift;
  assignedCleaner1: string;
  assignedCleaner2: string;
  status: CleaningScheduleStatus;
  notes?: string;
}

export type HousekeepingTaskType =
  | "Departure Clean"
  | "Stayover Service"
  | "Deep Clean"
  | "Turndown"
  | "Inspection";

export type HousekeepingTaskStatus = "Pending" | "In Progress" | "Completed";

export interface HousekeepingTask {
  id: string;
  roomNumber: string;
  taskType: HousekeepingTaskType;
  assignedTo: string;
  dueDate: string;
  dueTime: string;
  priority: "High" | "Medium" | "Low";
  status: HousekeepingTaskStatus;
  notes?: string;
  source?: "manual" | "checkout" | "guest-addon";
}

export type MaintenanceCategory = "Plumbing" | "Electrical" | "HVAC" | "Furniture" | "Other";
export type MaintenanceRequestStatus = "Open" | "In Progress" | "Resolved" | "On Hold";

export interface MaintenanceRequest {
  id: string;
  roomNumber: string;
  floor: string;
  issue: string;
  category: MaintenanceCategory;
  priority: "Urgent" | "High" | "Medium" | "Low";
  status: MaintenanceRequestStatus;
  reportedBy: string;
  reportedAt: string;
  assignedTo?: string;
  notes?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  type: "Maintenance" | "Meeting" | "Training" | "Event" | "Guest Service";
  day: number; // 1 to 31 representing day of May 2026
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  department?: string;
  unit: string;
  currentStock: number;
  minStock: number;
  costPerUnit: number;
  supplier?: string;
  lastRestocked?: string;
}

export type InventoryTxnType = "Stock In" | "Stock Out" | "Adjustment";

export interface InventoryTransaction {
  id: string;
  itemId: string;
  itemName: string;
  sku: string;
  type: InventoryTxnType;
  quantity: number;
  unit: string;
  date: string; // ISO date YYYY-MM-DD
  reference?: string;
  performedBy?: string;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  paymentStatus?: "paid" | "unpaid" | "upcoming";
  vendor?: string;
  /** "manual" = created in Expenses tab; "inventory" = from inventory / PO (read-only in Expenses) */
  source?: "manual" | "inventory";
  notes?: string;
  invoiceNumber?: string;
}

export interface Income {
  id: string;
  category: "rooms" | "restaurant" | "other";
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  paymentStatus?: "paid" | "unpaid" | "upcoming";
  sourceLabel?: string;
  /** "manual" = created in Income tab; rooms/restaurant = synced from operations (read-only) */
  source?: "manual" | "rooms" | "restaurant";
  reference?: string;
  notes?: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  salary: number;
  attendancePercent: number;
  joinDate: string;
  phone: string;
  status: "active" | "inactive";
  daysWorked: number;
  totalDays: number;
  leaveDaysPerMonth?: number;
  hasLogin?: boolean;
}

export interface ShiftRecord {
  id: string;
  terminal: string;
  cashierName: string;
  role: string;
  date: string;
  startTime: string;
  endTime?: string | null;
  cashFloat: number;
  totalSales?: number | null;
  status: "active" | "closed";
}

export interface Invoice {
  id: string;
  bookingId?: string;
  roomName?: string;
  items: { name: string; qty: number; price: number }[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  createdAt: string;
  paidAt?: string;
  customerName?: string;
  /** Staff who took the original room/service/reservation booking */
  bookedBy?: string;
}

// ─── Hotel Rooms Data (Reference @04_Rooms.jpg) ───────────────────────────────

export const hotelRooms: Room[] = [
  {
    id: "r1",
    name: "Standard",
    type: "Standard Room",
    price: 15000, // LKR 15,000
    guests: 2,
    size: 22,
    bedType: "Queen Bed",
    facilities: ["TV", "Wi-Fi", "Air Conditioning", "Work Desk"],
    description: "Cozy, budget-friendly accommodation perfect for individuals or pairs, featuring a queen-sized bed, private bath, dedicated workspace, and all basic necessities.",
    availability: "28/40 Rooms",
    status: "Available",
    image: "https://images.unsplash.com/photo-1611891487122-2075b96244e1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "r2",
    name: "Deluxe",
    type: "Deluxe Room",
    price: 25000,
    guests: 2,
    size: 30,
    bedType: "King's Bed",
    facilities: ["TV", "Bathtub", "Mini Bar", "Wi-Fi", "Air Conditioning", "Safe"],
    description: "Spacious room designed for comfort and luxury. Offers scenic views, premium bedding, double vanity restroom, lounge chair, and smart entertainment center.",
    availability: "18/30 Rooms",
    status: "Available",
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "r3",
    name: "Suite",
    type: "Luxury Suite",
    price: 45000,
    guests: 3,
    size: 48,
    bedType: "King's Bed",
    facilities: ["TV", "Jacuzzi", "Bathtub", "Mini Bar", "Wi-Fi", "Balcony", "Ocean View", "Coffee Maker"],
    description: "Ultimate retreat featuring a separate living room area, private balcony overlooking the ocean, premium espresso station, custom bathtub, and butler service.",
    availability: "8/15 Rooms",
    status: "Available",
    image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "r4",
    name: "Single",
    type: "Single Room",
    price: 12000,
    guests: 1,
    size: 16,
    bedType: "1 Queen Bed",
    facilities: ["TV", "Wi-Fi", "Air Conditioning", "Work Desk"],
    description: "Designed for solo travelers and business professionals. Features high-speed Wi-Fi, compact study desk, private walk-in shower, and orthopedic bedding.",
    availability: "12/20 Rooms",
    status: "Available",
    image: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "r5",
    name: "Family",
    type: "Family Room",
    price: 35000,
    guests: 4,
    size: 42,
    bedType: "2 Queen Beds",
    facilities: ["TV", "Bathtub", "Mini Bar", "Wi-Fi", "Air Conditioning", "Safe"],
    description: "Designed for family getaways, offering two spacious queen-sized beds, childproofing, loaded mini-bar, large wardrobe space, and dynamic layout configuration.",
    availability: "6/10 Rooms",
    status: "Available",
    image: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
];

export const hotelServices: Room[] = [
  {
    id: "s1",
    name: "Ballroom",
    type: "Grand Ballroom",
    price: 25000,
    guests: 200,
    size: 450,
    bedType: "Banquet Setup",
    facilities: ["Sound System", "Stage Lighting", "Projector and Screen", "Catering Kitchen"],
    description: "Elegant grand ballroom for weddings, conferences, and gala events with flexible banquet and cocktail layouts.",
    availability: "2/3 Units",
    status: "Available",
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "s2",
    name: "Pool",
    type: "Pool Deck Rental",
    price: 12000,
    guests: 80,
    size: 320,
    bedType: "Poolside Lounge",
    facilities: ["Lifeguard", "Changing Rooms", "Shade Umbrellas", "Pool Heating"],
    description: "Resort pool deck available for private parties, poolside dinners, and daytime celebrations.",
    availability: "1/2 Units",
    status: "Available",
    image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "s3",
    name: "Summer Hut",
    type: "Beach Summer Hut",
    price: 8000,
    guests: 12,
    size: 45,
    bedType: "BBQ Setup",
    facilities: ["BBQ Pit", "Shade Umbrellas", "Parking", "Decor Package"],
    description: "Private summer hut with ocean breeze, ideal for intimate gatherings and casual beachside rentals.",
    availability: "3/5 Units",
    status: "Available",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
  {
    id: "s4",
    name: "Garden Pavilion",
    type: "Outdoor Pavilion",
    price: 15000,
    guests: 120,
    size: 280,
    bedType: "Ceremony Setup",
    facilities: ["Sound System", "Decor Package", "Parking", "Catering Kitchen"],
    description: "Open-air garden pavilion surrounded by tropical landscaping, perfect for ceremonies and outdoor receptions.",
    availability: "1/2 Units",
    status: "Available",
    image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
];

export const hotelReservations: HotelReservation[] = [
  // Current stays (Checked-in) — Rooms / Guests directory
  { id: "res1", guestId: "10000001", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, adults: 2, children: 0, checkIn: "Jul 14, 2026 · 2:00 PM", checkOut: "Jul 17, 2026 · 11:00 AM", status: "Checked-in", phone: "+94 77 123 4567", email: "thomas.j@gmail.com", idDocument: "199012345678", nationality: "Sri Lankan", emergencyContactName: "Maria Jussy", emergencyContactPhone: "+94 77 987 6543", vehicleNumbers: ["WP CAB-1234", "KY-8821"], complaints: [{ id: "c1", date: "Jul 15, 2026 · 9:15 AM", subject: "Noisy air conditioner", details: "AC unit in Deluxe 502 makes a loud rattling sound at night.", status: "Open" }] },
  { id: "res4", guestId: "10000004", guestName: "James Chen", bookingId: "LG-B00221", room: "Deluxe 303", request: "Quiet Room", duration: 5, adults: 2, children: 0, checkIn: "Jul 12, 2026 · 4:30 PM", checkOut: "Jul 17, 2026 · 10:00 AM", status: "Checked-in", phone: "+65 9123 4567", email: "james.chen@email.com", idDocument: "E1234567A", nationality: "Singaporean", emergencyContactName: "Mei Chen", emergencyContactPhone: "+65 9876 5432", vehicleNumbers: ["SBA 1234A", "SGL 8890C"], complaints: [] },
  { id: "res13", guestId: "10000006", guestName: "Arjun Patel", bookingId: "LG-B00310", room: "Standard 110", request: "Extra pillows", duration: 2, adults: 2, children: 2, checkIn: "Jul 15, 2026 · 1:00 PM", checkOut: "Jul 17, 2026 · 12:00 PM", status: "Checked-in", phone: "+91 98 200 1122", email: "arjun.patel@email.com", idDocument: "A9876543", nationality: "Indian", emergencyContactName: "Neha Patel", emergencyContactPhone: "+91 98 200 3344", vehicleNumbers: ["KA 01 AB 4521"], complaints: [] },

  // Confirmed upcoming
  { id: "res5", guestId: "10000005", guestName: "Sophie Müller", bookingId: "DY 12101", room: "Suite 702", request: "Airport Transfer", duration: 3, adults: 2, children: 1, checkIn: "Jul 18, 2026 · 5:00 PM", checkOut: "Jul 21, 2026 · 11:00 AM", status: "Confirmed", phone: "+49 170 1234567", email: "sophie.mueller@email.com", idDocument: "C01X2Y3Z4", nationality: "German", emergencyContactName: "Hans Müller", emergencyContactPhone: "+49 170 7654321", vehicleNumbers: ["B-SM 2045"], complaints: [{ id: "c3", date: "Apr 16, 2026 · 8:20 AM", subject: "Wi-Fi intermittent", details: "Connection drops every few minutes.", status: "Open" }] },
  { id: "res14", guestId: "10000008", guestName: "Hiroshi Tanaka", bookingId: "DY 12120", room: "Deluxe 202", request: "Non-smoking room", duration: 4, adults: 2, children: 0, checkIn: "Jul 19, 2026 · 3:00 PM", checkOut: "Jul 23, 2026 · 11:00 AM", status: "Confirmed", phone: "+81 90 1234 5678", email: "h.tanaka@email.com", idDocument: "TR1234567", nationality: "Japanese", emergencyContactName: "Yuki Tanaka", emergencyContactPhone: "+81 90 8765 4321", vehicleNumbers: ["品川 500 あ 12-34"], complaints: [] },
  { id: "res15", guestId: "10000009", guestName: "Amaya Silva", bookingId: "LG-B00340", room: "Family 401", request: "Baby cot", duration: 3, adults: 2, children: 2, checkIn: "Jul 20, 2026 · 2:00 PM", checkOut: "Jul 23, 2026 · 11:00 AM", status: "Confirmed", phone: "+94 75 888 2211", email: "amaya.silva@email.com", idDocument: "199512345V", nationality: "Sri Lankan", emergencyContactName: "Kasun Silva", emergencyContactPhone: "+94 75 888 2212", vehicleNumbers: ["WP CAC-9090"], complaints: [] },

  // Pending
  { id: "res3", guestId: "10000003", guestName: "Priya Fernando", bookingId: "DY 12055", room: "Standard 106", request: "None", duration: 4, adults: 1, children: 0, checkIn: "Jul 20, 2026 · 3:00 PM", checkOut: "Jul 24, 2026 · 11:00 AM", status: "Pending", phone: "+94 76 222 3344", email: "priya.f@email.com", idDocument: "198512345V", nationality: "Sri Lankan", emergencyContactName: "Ruwan Fernando", emergencyContactPhone: "+94 76 111 2233", vehicleNumbers: ["WP AAA-4521"], complaints: [{ id: "c2", date: "May 9, 2026 · 6:40 PM", subject: "Slow room service", details: "Dinner order took over 55 minutes to arrive.", status: "Resolved" }] },
  { id: "res16", guestId: "10000007", guestName: "Emily Watson", bookingId: "LG-B00355", room: "Suite 701", request: "High floor", duration: 2, adults: 1, children: 0, checkIn: "Jul 22, 2026 · 4:00 PM", checkOut: "Jul 24, 2026 · 11:00 AM", status: "Pending", phone: "+1 415 555 0198", email: "emily.watson@email.com", idDocument: "P7788123", nationality: "American", emergencyContactName: "Mark Watson", emergencyContactPhone: "+1 415 555 0199", vehicleNumbers: [], complaints: [] },

  // Past guests only (Checked-out) — appear in directory without current room/dates
  { id: "res2", guestId: "10000002", guestName: "Angela Corn", bookingId: "LG-B00108", room: "Suite 701", request: "Early Check-In", duration: 2, adults: 2, children: 1, checkIn: "May 12, 2026 · 1:00 PM", checkOut: "May 14, 2026 · 12:00 PM", status: "Checked-out", phone: "+94 71 555 0101", email: "angela.corn@email.com", idDocument: "N9876543", nationality: "British", emergencyContactName: "David Corn", emergencyContactPhone: "+44 7700 900123", vehicleNumbers: ["WP CAR-7788"], complaints: [] },
  { id: "res17", guestId: "10000010", guestName: "Lucas Bernard", bookingId: "DY 11950", room: "Deluxe 305", request: "None", duration: 3, adults: 1, children: 0, checkIn: "Jun 2, 2026 · 2:00 PM", checkOut: "Jun 5, 2026 · 11:00 AM", status: "Checked-out", phone: "+33 6 12 34 56 78", email: "lucas.bernard@email.com", idDocument: "FR19X8Y7Z6", nationality: "French", emergencyContactName: "Claire Bernard", emergencyContactPhone: "+33 6 98 76 54 32", vehicleNumbers: ["75-AB-1234"], complaints: [] },

  // Previous stays / history for returning guests
  { id: "res6", guestId: "10000001", guestName: "Thomas Jussy", bookingId: "DY 12048", room: "Deluxe 401", request: "Late Check-Out", duration: 2, adults: 2, children: 0, checkIn: "May 10, 2026 · 2:00 PM", checkOut: "May 12, 2026 · 11:00 AM", status: "Checked-out", phone: "+94 77 123 4567", email: "thomas.j@gmail.com", idDocument: "199012345678", nationality: "Sri Lankan", emergencyContactName: "Maria Jussy", emergencyContactPhone: "+94 77 987 6543", vehicleNumbers: ["WP CAB-1234"] },
  { id: "res11", guestId: "10000001", guestName: "Thomas Jussy", bookingId: "DY 11988", room: "Standard 209", request: "Late Check-Out", duration: 3, adults: 2, children: 0, checkIn: "Mar 10, 2026 · 4:00 PM", checkOut: "Mar 13, 2026 · 11:00 AM", status: "Checked-out", phone: "+94 77 123 4567", email: "thomas.j@gmail.com", idDocument: "199012345678", nationality: "Sri Lankan", emergencyContactName: "Maria Jussy", emergencyContactPhone: "+94 77 987 6543", vehicleNumbers: ["WP CAB-1234"] },
  { id: "res7", guestId: "10000002", guestName: "Angela Corn", bookingId: "LG-B00109", room: "Suite 701", request: "Extra Towels", duration: 2, adults: 2, children: 1, checkIn: "Apr 20, 2026 · 2:00 PM", checkOut: "Apr 22, 2026 · 11:00 AM", status: "Checked-out", phone: "+94 71 555 0101", email: "angela.corn@email.com", idDocument: "N9876543", nationality: "British", emergencyContactName: "David Corn", emergencyContactPhone: "+44 7700 900123", vehicleNumbers: ["WP CAR-7788"] },
  { id: "res8", guestId: "10000003", guestName: "Priya Fernando", bookingId: "DY 12060", room: "Standard 110", request: "None", duration: 1, adults: 1, children: 0, checkIn: "May 1, 2026 · 1:00 PM", checkOut: "May 2, 2026 · 12:00 PM", status: "Checked-out", phone: "+94 76 222 3344", email: "priya.f@email.com", idDocument: "198512345V", nationality: "Sri Lankan", emergencyContactName: "Ruwan Fernando", emergencyContactPhone: "+94 76 111 2233", vehicleNumbers: ["WP AAA-4521"] },
  { id: "res9", guestId: "10000004", guestName: "James Chen", bookingId: "LG-B00200", room: "Deluxe 202", request: "Late Check-Out", duration: 2, adults: 2, children: 0, checkIn: "Apr 28, 2026 · 3:00 PM", checkOut: "Apr 30, 2026 · 11:00 AM", status: "Checked-out", phone: "+65 9123 4567", email: "james.chen@email.com", idDocument: "E1234567A", nationality: "Singaporean", emergencyContactName: "Mei Chen", emergencyContactPhone: "+65 9876 5432", vehicleNumbers: ["SBA 1234A"] },
  { id: "res10", guestId: "10000005", guestName: "Sophie Müller", bookingId: "DY 12090", room: "Deluxe 305", request: "None", duration: 4, adults: 2, children: 1, checkIn: "Apr 15, 2026 · 2:00 PM", checkOut: "Apr 19, 2026 · 10:00 AM", status: "Checked-out", phone: "+49 170 1234567", email: "sophie.mueller@email.com", idDocument: "C01X2Y3Z4", nationality: "German", emergencyContactName: "Hans Müller", emergencyContactPhone: "+49 170 7654321", vehicleNumbers: ["B-SM 2045"] },

  // Cancelled bookings (Reservations tab)
  { id: "res12", guestId: "10000002", guestName: "Angela Corn", bookingId: "LG-B00088", room: "Deluxe 502", request: "None", duration: 1, adults: 2, children: 1, checkIn: "Mar 5, 2026 · 2:00 PM", checkOut: "Mar 6, 2026 · 11:00 AM", status: "Cancelled", phone: "+94 71 555 0101", email: "angela.corn@email.com", idDocument: "N9876543", nationality: "British", emergencyContactName: "David Corn", emergencyContactPhone: "+44 7700 900123", vehicleNumbers: ["WP CAR-7788"] },
  { id: "res18", guestId: "10000007", guestName: "Emily Watson", bookingId: "LG-B00290", room: "Standard 106", request: "None", duration: 2, adults: 1, children: 0, checkIn: "Jun 10, 2026 · 3:00 PM", checkOut: "Jun 12, 2026 · 11:00 AM", status: "Cancelled", phone: "+1 415 555 0198", email: "emily.watson@email.com", idDocument: "P7788123", nationality: "American", emergencyContactName: "Mark Watson", emergencyContactPhone: "+1 415 555 0199", vehicleNumbers: [], complaints: [] },
  { id: "res19", guestId: "10000010", guestName: "Lucas Bernard", bookingId: "DY 11999", room: "Suite 702", request: "Ocean view", duration: 2, adults: 1, children: 0, checkIn: "May 20, 2026 · 2:00 PM", checkOut: "May 22, 2026 · 11:00 AM", status: "Cancelled", phone: "+33 6 12 34 56 78", email: "lucas.bernard@email.com", idDocument: "FR19X8Y7Z6", nationality: "French", emergencyContactName: "Claire Bernard", emergencyContactPhone: "+33 6 98 76 54 32", vehicleNumbers: ["75-AB-1234"], complaints: [] },
];

// ─── Housekeeping Data (Reference @19_Housekeeping.jpg) ───────────────────────

const HK_CLEANERS = HOUSEKEEPING_CLEANERS;

const PHYSICAL_HOTEL_ROOMS: { code: string; roomType: string; floor: string }[] = [
  { code: "ST01", roomType: "Standard", floor: "1st" },
  { code: "ST02", roomType: "Standard", floor: "1st" },
  { code: "ST03", roomType: "Standard", floor: "1st" },
  { code: "ST04", roomType: "Standard", floor: "1st" },
  { code: "ST05", roomType: "Standard", floor: "1st" },
  { code: "DX01", roomType: "Deluxe", floor: "2nd" },
  { code: "DX02", roomType: "Deluxe", floor: "2nd" },
  { code: "DX03", roomType: "Deluxe", floor: "2nd" },
  { code: "DX04", roomType: "Deluxe", floor: "2nd" },
  { code: "DX05", roomType: "Deluxe", floor: "2nd" },
  { code: "SU01", roomType: "Suite", floor: "4th" },
  { code: "SU02", roomType: "Suite", floor: "4th" },
  { code: "SU03", roomType: "Suite", floor: "4th" },
  { code: "S01", roomType: "Single", floor: "1st" },
  { code: "S02", roomType: "Single", floor: "1st" },
  { code: "S03", roomType: "Single", floor: "2nd" },
  { code: "S04", roomType: "Single", floor: "2nd" },
  { code: "FA01", roomType: "Family", floor: "3rd" },
  { code: "FA02", roomType: "Family", floor: "3rd" },
  { code: "FA03", roomType: "Family", floor: "3rd" },
];

const SCHEDULE_TIME_SLOTS: { timeSlot: string; shift: CleaningShift }[] = [
  { timeSlot: "06:00 AM – 08:00 AM", shift: "Morning" },
  { timeSlot: "08:00 AM – 10:00 AM", shift: "Morning" },
  { timeSlot: "10:00 AM – 12:00 PM", shift: "Morning" },
  { timeSlot: "12:00 PM – 02:00 PM", shift: "Afternoon" },
  { timeSlot: "02:00 PM – 04:00 PM", shift: "Afternoon" },
  { timeSlot: "04:00 PM – 06:00 PM", shift: "Afternoon" },
  { timeSlot: "06:00 PM – 08:00 PM", shift: "Evening" },
];

function hkRoomLabel(code: string) {
  return `Room- ${code}`;
}

function hkCleanerAt(index: number) {
  return HK_CLEANERS[index % HK_CLEANERS.length];
}

const HK_LAST_CLEANED_SAMPLES = [
  "Jul 17, 2026 · 10:30 AM",
  "Jul 17, 2026 · 9:15 AM",
  "Jul 16, 2026 · 4:00 PM",
  "Jul 17, 2026 · 8:45 AM",
  "Jul 17, 2026 · 11:00 AM",
  "Jul 17, 2026 · 7:30 AM",
  "Jul 16, 2026 · 6:20 PM",
  "Jul 15, 2026 · 3:45 PM",
  "Jul 17, 2026 · 6:10 AM",
  "Jul 16, 2026 · 2:55 PM",
];

const HK_STATUS_CYCLE: HousekeepingStatus[] = [
  "Ready",
  "Cleaning in Progress",
  "Need Cleaning",
  "Needs Inspection",
];

const HK_RESERVATION_BY_STATUS: Record<
  HousekeepingStatus,
  HousekeepingItem["reservationStatus"]
> = {
  Ready: "Checked-In",
  "Cleaning in Progress": "Checked-Out",
  "Need Cleaning": "Reserved",
  "Needs Inspection": "Checked-In",
};

export function buildHousekeepingList(): HousekeepingItem[] {
  return PHYSICAL_HOTEL_ROOMS.map((room, index) => {
    const status = HK_STATUS_CYCLE[index % HK_STATUS_CYCLE.length];
    const reservationStatus = HK_RESERVATION_BY_STATUS[status];
    const priority =
      status === "Need Cleaning" ? ("Medium" as const) : ("No Priority" as const);
    const lastCleaned = HK_LAST_CLEANED_SAMPLES[index % HK_LAST_CLEANED_SAMPLES.length];
    const assignedCleaners = dummyAssigneesForStatus(status, index);

    return {
      id: `hk${index + 1}`,
      roomType: room.roomType,
      roomNumber: hkRoomLabel(room.code),
      floor: room.floor,
      status,
      reservationStatus,
      priority,
      notes:
        index % 3 === 0
          ? "Routine turnover — no special requests."
          : "Standard daily housekeeping notes.",
      lastCleaned,
      assignedCleaners,
    };
  });
}

export function buildHousekeepingSchedules(forDate = "2026-07-17"): CleaningSchedule[] {
  return PHYSICAL_HOTEL_ROOMS.map((room, index) => {
    const slot = SCHEDULE_TIME_SLOTS[index % SCHEDULE_TIME_SLOTS.length];
    let status: CleaningScheduleStatus = "Scheduled";
    if (index % 6 === 1) status = "In Progress";
    if (index % 9 === 0) status = "Completed";
    return {
      id: `sch${index + 1}`,
      roomNumber: hkRoomLabel(room.code),
      roomType: room.roomType,
      floor: room.floor,
      scheduledDate: forDate,
      timeSlot: slot.timeSlot,
      shift: slot.shift,
      assignedCleaner1: hkCleanerAt(index),
      assignedCleaner2: hkCleanerAt(index + 1),
      status,
      notes: index % 4 === 0 ? "Two-cleaner 2-hour turnover block" : undefined,
    };
  });
}

export const housekeepingList: HousekeepingItem[] = buildHousekeepingList();

export const housekeepingSchedules: CleaningSchedule[] = buildHousekeepingSchedules();

const HK_TASK_TYPES: HousekeepingTaskType[] = [
  "Departure Clean",
  "Stayover Service",
  "Deep Clean",
  "Turndown",
  "Inspection",
];

const HK_TASK_TIMES = [
  "08:00 AM",
  "09:30 AM",
  "10:00 AM",
  "11:00 AM",
  "12:30 PM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
];

export function buildHousekeepingTasks(forDate = "2026-07-17"): HousekeepingTask[] {
  const DAILY_CAP = 8;
  const loads = Object.fromEntries(HK_CLEANERS.map((c) => [c, 0])) as Record<string, number>;
  const rooms = buildHousekeepingList().filter((r) => r.status !== "Ready");
  const tasks: HousekeepingTask[] = [];

  const pickCleaner = (index: number) => {
    const available = HK_CLEANERS.filter((c) => loads[c] < DAILY_CAP);
    if (available.length === 0) return null;
    return available[index % available.length];
  };

  rooms.forEach((room, index) => {
    const cleaner = pickCleaner(index);
    if (!cleaner) return;
    loads[cleaner] += 1;
    const status: HousekeepingTaskStatus =
      room.status === "Cleaning in Progress" ? "In Progress" : "Pending";

    tasks.push({
      id: `ht${index + 1}`,
      roomNumber: room.roomNumber,
      taskType: HK_TASK_TYPES[index % HK_TASK_TYPES.length],
      assignedTo: cleaner,
      dueDate: forDate,
      dueTime: HK_TASK_TIMES[index % HK_TASK_TIMES.length],
      priority: room.status === "Need Cleaning" ? "Medium" : index % 3 === 0 ? "High" : "Low",
      status,
      notes: index % 4 === 0 ? "Assigned from daily turnover board" : undefined,
    });
  });

  tasks.push({
    id: "ht-completed",
    roomNumber: "Room- ST03",
    taskType: "Stayover Service",
    assignedTo: HK_CLEANERS[0],
    dueDate: "2026-07-16",
    dueTime: "03:00 PM",
    priority: "Low",
    status: "Completed",
  });

  return tasks;
}

export const housekeepingTasks: HousekeepingTask[] = buildHousekeepingTasks();

export const maintenanceRequests: MaintenanceRequest[] = [
  { id: "mr1", roomNumber: "Room- 209", floor: "2nd", issue: "AC not cooling properly", category: "HVAC", priority: "High", status: "Open", reportedBy: "Kumari Fernando", reportedAt: "Jul 17, 2026 · 8:10 AM", notes: "Guest complained about warm room" },
  { id: "mr2", roomNumber: "Room- 303", floor: "3rd", issue: "Leaking bathroom faucet", category: "Plumbing", priority: "Medium", status: "In Progress", reportedBy: "Chamari Jayawardena", reportedAt: "Jul 16, 2026 · 4:45 PM", assignedTo: "Tharaka Dias" },
  { id: "mr3", roomNumber: "Room- 502", floor: "5th", issue: "Balcony door latch broken", category: "Furniture", priority: "Urgent", status: "Open", reportedBy: "Nuwan Perera", reportedAt: "Jul 17, 2026 · 9:30 AM", notes: "Security concern — room blocked from sale" },
  { id: "mr4", roomNumber: "Room- 106", floor: "1st", issue: "Bathroom light flickering", category: "Electrical", priority: "Low", status: "On Hold", reportedBy: "Sanduni Peiris", reportedAt: "Jul 15, 2026 · 2:20 PM", assignedTo: "Tharaka Dias", notes: "Awaiting spare parts" },
  { id: "mr5", roomNumber: "Room- 410", floor: "4th", issue: "Minibar fridge noisy", category: "Other", priority: "Medium", status: "Resolved", reportedBy: "Chamari Jayawardena", reportedAt: "Jul 14, 2026 · 11:00 AM", assignedTo: "Tharaka Dias" },
  { id: "mr6", roomNumber: "Lobby", floor: "Ground", issue: "Elevator lobby carpet stain", category: "Other", priority: "Low", status: "Open", reportedBy: "Malith Gunaratne", reportedAt: "Jul 17, 2026 · 7:00 AM" },
];

// ─── Calendar Events Data (Reference @15_Calendar.jpg) ────────────────────────

export const calendarEvents: CalendarEvent[] = [
  { id: "ce1", title: "Maintenance Check", time: "07:30 PM", type: "Maintenance", day: 1 },
  { id: "ce2", title: "Staff Meeting", time: "08:30 PM", type: "Meeting", day: 3 },
  { id: "ce3", title: "Marketing Strategy", time: "10:30 AM", type: "Meeting", day: 5 },
  { id: "ce4", title: "Final reports Submi...", time: "07:30 PM", type: "Meeting", day: 7 },
  { id: "ce5", title: "Room Inspection", time: "07:30 PM", type: "Maintenance", day: 9 },
  { id: "ce6", title: "Fire Safety Training", time: "03:30 PM", type: "Training", day: 11 },
  { id: "ce7", title: "VIP Guest Arrival", time: "07:30 PM", type: "Meeting", day: 13 },
  { id: "ce8", title: "Team Building Activi...", time: "09:30 PM", type: "Event", day: 15 },
  { id: "ce9", title: "Housekeeping Train...", time: "10:30 PM", type: "Training", day: 17 },
  { id: "ce10", title: "Inventory Check", time: "07:30 PM", type: "Maintenance", day: 19 },
  { id: "ce11", title: "Guest Welcome Eve...", time: "06:30 AM-08:00 PM", type: "Guest Service", day: 21 },
  { id: "ce12", title: "Fire Drill", time: "09:30 AM", type: "Maintenance", day: 25 },
  { id: "ce13", title: "Monthly Performan...", time: "04:30 PM", type: "Meeting", day: 27 },
  { id: "ce14", title: "End of Month Celeb...", time: "07:30 PM", type: "Event", day: 30 },
];

// ─── Hotel Inventory (Hotel Supplies) ─────────────────────────────────────────

export const inventoryItems: InventoryItem[] = [
  { id: "inv1",  name: "Hotel Toiletries Kit",  category: "Guest Amenities",     department: "Hotel",        unit: "kits",   currentStock: 120, minStock: 200, costPerUnit: 450,  supplier: "Araliya Amenities Pvt Ltd", lastRestocked: "2026-04-04" },
  { id: "inv2",  name: "King Bed Sheets",       category: "Linens & Room Supplies", department: "Hotel",        unit: "pieces", currentStock: 45,  minStock: 30,  costPerUnit: 3500, supplier: "Lanka Weaving Mills",       lastRestocked: "2026-04-01" },
  { id: "inv3",  name: "Bath Towels",           category: "Linens & Room Supplies", department: "Housekeeping", unit: "pieces", currentStock: 85,  minStock: 60,  costPerUnit: 1800, supplier: "Lanka Weaving Mills",       lastRestocked: "2026-04-05" },
  { id: "inv4",  name: "Pillow Covers",         category: "Linens & Room Supplies", department: "Housekeeping", unit: "pieces", currentStock: 15,  minStock: 50,  costPerUnit: 600,  supplier: "Lanka Weaving Mills",       lastRestocked: "2026-04-05" },
  { id: "inv5",  name: "Cleaning Detergent",    category: "Housekeeping Supplies",  department: "Housekeeping", unit: "liters", currentStock: 25,  minStock: 20,  costPerUnit: 850,  supplier: "Clean Lanka Chemicals",     lastRestocked: "2026-04-03" },
  { id: "inv6",  name: "Hotel Slippers (Pairs)", category: "Guest Amenities",     department: "Hotel",        unit: "pairs",  currentStock: 180, minStock: 150, costPerUnit: 250,  supplier: "Araliya Amenities Pvt Ltd", lastRestocked: "2026-03-28" },
  { id: "inv7",  name: "Room Air Freshener",    category: "Housekeeping Supplies",  department: "Housekeeping", unit: "cans",   currentStock: 8,   minStock: 15,  costPerUnit: 780,  supplier: "Clean Lanka Chemicals",     lastRestocked: "2026-04-05" },
  { id: "inv8",  name: "Mini-bar Soft Drinks",  category: "Beverages",              department: "Bar",          unit: "cans",   currentStock: 320, minStock: 200, costPerUnit: 150,  supplier: "Ceylon Cold Stores PLC",    lastRestocked: "2026-04-02" },
  { id: "inv9",  name: "Tea & Coffee Bags",     category: "Guest Amenities",        department: "Restaurant",   unit: "packs",  currentStock: 450, minStock: 300, costPerUnit: 45,   supplier: "Dilmah Tea Distributors",   lastRestocked: "2026-04-06" },
  { id: "inv10", name: "Hand Sanitizer (500ml)", category: "Housekeeping Supplies",  department: "Housekeeping", unit: "bottles",currentStock: 14,  minStock: 10,  costPerUnit: 980,  supplier: "Clean Lanka Chemicals",     lastRestocked: "2026-04-01" },
];

/** Recent inventory stock movements (demo — last ~7 days from Jul 17, 2026) */
export const inventoryTransactions: InventoryTransaction[] = [
  { id: "itxn1", itemId: "inv1", itemName: "Hotel Toiletries Kit", sku: "GUE-HOT-001", type: "Stock Out", quantity: 12, unit: "kits", date: "2026-07-17", reference: "Room restock · Floor 5", performedBy: "Kumari Fernando" },
  { id: "itxn2", itemId: "inv8", itemName: "Mini-bar Soft Drinks", sku: "BEV-MIN-008", type: "Stock In", quantity: 48, unit: "cans", date: "2026-07-16", reference: "PO-8821 · Ceylon Cold Stores", performedBy: "Roshan Silva" },
  { id: "itxn3", itemId: "inv3", itemName: "Bath Towels", sku: "LIN-BAT-003", type: "Stock Out", quantity: 20, unit: "pieces", date: "2026-07-16", reference: "Housekeeping issue", performedBy: "Chamari Jayawardena" },
  { id: "itxn4", itemId: "inv9", itemName: "Tea & Coffee Bags", sku: "GUE-TEA-009", type: "Stock In", quantity: 100, unit: "packs", date: "2026-07-15", reference: "PO-8815 · Dilmah", performedBy: "Priya Senanayake" },
  { id: "itxn5", itemId: "inv4", itemName: "Pillow Covers", sku: "LIN-PIL-004", type: "Adjustment", quantity: -5, unit: "pieces", date: "2026-07-15", reference: "Damaged / discarded", performedBy: "Kumari Fernando" },
  { id: "itxn6", itemId: "inv2", itemName: "King Bed Sheets", sku: "LIN-KIN-002", type: "Stock Out", quantity: 8, unit: "pieces", date: "2026-07-14", reference: "Suite turnaround", performedBy: "Chamari Jayawardena" },
  { id: "itxn7", itemId: "inv5", itemName: "Cleaning Detergent", sku: "HK-DET-005", type: "Stock In", quantity: 10, unit: "liters", date: "2026-07-13", reference: "PO-8802 · Clean Lanka", performedBy: "Roshan Silva" },
  { id: "itxn8", itemId: "inv7", itemName: "Room Air Freshener", sku: "HK-AIR-007", type: "Stock Out", quantity: 6, unit: "cans", date: "2026-07-12", reference: "Floor 2 / 3 restock", performedBy: "Kumari Fernando" },
  { id: "itxn9", itemId: "inv6", itemName: "Hotel Slippers (Pairs)", sku: "GUE-SLP-006", type: "Stock Out", quantity: 15, unit: "pairs", date: "2026-07-11", reference: "New arrivals kit", performedBy: "Nuwan Perera" },
  { id: "itxn10", itemId: "inv10", itemName: "Hand Sanitizer (500ml)", sku: "HK-SAN-010", type: "Stock In", quantity: 24, unit: "bottles", date: "2026-07-11", reference: "PO-8790 · Clean Lanka", performedBy: "Priya Senanayake" },
];

// ─── Hotel Expenses ───────────────────────────────────────────────────────────

export const expenses: Expense[] = [
  { id: "exp1",  category: "supplies",    description: "Bulk toiletries & guest kit purchase", amount: 90000, date: "2026-04-04", paymentMethod: "card", paymentStatus: "paid", vendor: "Araliya Amenities Pvt Ltd", source: "inventory", invoiceNumber: "EXP-0001", notes: "Synced from inventory purchase order" },
  { id: "exp2",  category: "utilities",   description: "CEB Electricity bill - Hotel main building", amount: 185000, date: "2026-04-01", paymentMethod: "bank_transfer", paymentStatus: "unpaid", vendor: "Ceylon Electricity Board", source: "manual", invoiceNumber: "EXP-0002" },
  { id: "exp3",  category: "other",       description: "Linen washing and dry cleaning services",  amount: 45000, date: "2026-04-05", paymentMethod: "cash", paymentStatus: "paid", vendor: "QuickClean Laundry Services", source: "manual", invoiceNumber: "EXP-0003" },
  { id: "exp4",  category: "maintenance", description: "Central AC chiller unit routine servicing",  amount: 60000, date: "2026-04-03", paymentMethod: "card", paymentStatus: "paid", vendor: "Kelvin Engineering Services", source: "manual", invoiceNumber: "EXP-0004" },
  { id: "exp5",  category: "supplies",    description: "Restocking mini-bar and restaurant drinks",amount: 32000, date: "2026-04-05", paymentMethod: "card", paymentStatus: "unpaid", vendor: "Ceylon Cold Stores PLC", source: "inventory", invoiceNumber: "EXP-0005", notes: "Synced from inventory purchase order" },
  { id: "exp6",  category: "marketing",   description: "Online travel agency ads (Booking/Agoda)", amount: 55000, date: "2026-04-02", paymentMethod: "card", paymentStatus: "paid", vendor: "Lanka OTA Advertisers", source: "manual", invoiceNumber: "EXP-0006" },
  { id: "exp7",  category: "utilities",   description: "NWSDB Water utility bill - Rooms & Spa",    amount: 72000, date: "2026-04-01", paymentMethod: "bank_transfer", paymentStatus: "unpaid", vendor: "NWSDB", source: "manual", invoiceNumber: "EXP-0007" },
  { id: "exp8",  category: "other",       description: "Lobby TV replacements (Smart 4K TVs)",       amount: 110000,date: "2026-03-28", paymentMethod: "card", paymentStatus: "paid", vendor: "Singer Sri Lanka PLC", source: "inventory", invoiceNumber: "EXP-0008", notes: "Synced from inventory purchase order" },
  { id: "exp9",  category: "supplies",    description: "Industrial vacuum cleaners and detergents",amount: 28000, date: "2026-04-02", paymentMethod: "card", paymentStatus: "paid", vendor: "Clean Lanka Chemicals", source: "inventory", invoiceNumber: "EXP-0009", notes: "Synced from inventory purchase order" },
  { id: "exp10", category: "utilities",   description: "Scheduled generator maintenance contract",   amount: 95000, date: "2026-07-25", paymentMethod: "bank_transfer", paymentStatus: "upcoming", vendor: "Kelvin Engineering Services", source: "manual", invoiceNumber: "EXP-0010" },
];

// ─── Hotel Income ─────────────────────────────────────────────────────────────

export const incomes: Income[] = [
  { id: "inc1", category: "rooms", description: "Deluxe DX02 - Thomas Jussy", amount: 45000, date: "2026-07-15", paymentMethod: "card", paymentStatus: "paid", sourceLabel: "Room DX02", source: "rooms", reference: "INV-2026-001" },
  { id: "inc2", category: "rooms", description: "Suite SU01 - Angela Corn", amount: 25000, date: "2026-07-14", paymentMethod: "bank_transfer", paymentStatus: "paid", sourceLabel: "Room SU01", source: "rooms", reference: "INV-2026-002" },
  { id: "inc3", category: "restaurant", description: "Room Service - Priya Fernando", amount: 12800, date: "2026-07-15", paymentMethod: "card", paymentStatus: "paid", sourceLabel: "Restaurant", source: "restaurant", reference: "INV-2026-003" },
  { id: "inc4", category: "restaurant", description: "Walk-in Dining - James Chen", amount: 8500, date: "2026-07-16", paymentMethod: "cash", paymentStatus: "paid", sourceLabel: "Restaurant", source: "restaurant", reference: "INV-2026-004" },
  { id: "inc5", category: "other", description: "Spa Package - Sophie Müller", amount: 15000, date: "2026-07-13", paymentMethod: "card", paymentStatus: "paid", sourceLabel: "Spa", source: "manual", reference: "INC-0001", notes: "Couple massage package" },
  { id: "inc6", category: "other", description: "Laundry Service - Arjun Patel", amount: 3200, date: "2026-07-12", paymentMethod: "cash", paymentStatus: "unpaid", sourceLabel: "Laundry", source: "manual", reference: "INC-0002" },
  { id: "inc7", category: "rooms", description: "Conference Hall - Emily Watson", amount: 60000, date: "2026-07-10", paymentMethod: "bank_transfer", paymentStatus: "paid", sourceLabel: "Events", source: "manual", reference: "INC-0003" },
  { id: "inc8", category: "restaurant", description: "Banquet Catering - Hiroshi Tanaka", amount: 75000, date: "2026-07-20", paymentMethod: "bank_transfer", paymentStatus: "upcoming", sourceLabel: "Banquet", source: "manual", reference: "INC-0004", notes: "Wedding reception deposit" },
];

// ─── Hotel Employees (Front Desk, Housekeeping, etc.) ───────────────────────

export const employees: Employee[] = [
  { id: "e1",  name: "Priya Senanayake",    role: "Front Desk Manager",  department: "Front Office",  salary: 75000, attendancePercent: 96, joinDate: "2023-01-15", phone: "+94 77 234 5678", status: "active",   daysWorked: 26, totalDays: 27, leaveDaysPerMonth: 2, hasLogin: true },
  { id: "e2",  name: "Nuwan Perera",        role: "Receptionist",        department: "Front Office",  salary: 48000, attendancePercent: 89, joinDate: "2023-06-01", phone: "+94 71 345 6789", status: "active",   daysWorked: 24, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "e3",  name: "Kumari Fernando",     role: "Housekeeper",         department: "Housekeeping",  salary: 42000, attendancePercent: 100, joinDate: "2024-02-10", phone: "+94 76 456 7890", status: "active",  daysWorked: 27, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "e4",  name: "Roshan Silva",        role: "Night Auditor",       department: "Finance",       salary: 62000, attendancePercent: 93, joinDate: "2022-11-20", phone: "+94 77 567 8901", status: "active",   daysWorked: 25, totalDays: 27, leaveDaysPerMonth: 3, hasLogin: true },
  { id: "e5",  name: "Dilshan Rajapaksa",   role: "General Manager",     department: "Management",    salary: 175000, attendancePercent: 98, joinDate: "2021-03-05", phone: "+94 72 678 9012", status: "active",   daysWorked: 26, totalDays: 27, leaveDaysPerMonth: 3, hasLogin: true },
  { id: "e6",  name: "Chamari Jayawardena", role: "Executive Housekeeper", department: "Housekeeping", salary: 80000, attendancePercent: 92, joinDate: "2022-07-18", phone: "+94 75 789 0123", status: "active",   daysWorked: 25, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "e7",  name: "Kasun Wijesinghe",    role: "Concierge",           department: "Guest Services", salary: 55000, attendancePercent: 85, joinDate: "2023-09-12", phone: "+94 77 890 1234", status: "active",   daysWorked: 23, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "e8",  name: "Malith Gunaratne",    role: "Bellboy",             department: "Guest Services", salary: 38000, attendancePercent: 78, joinDate: "2024-01-08", phone: "+94 71 901 2345", status: "active",   daysWorked: 21, totalDays: 27, leaveDaysPerMonth: 2 },
  { id: "e9",  name: "Nishani Bandara",     role: "Finance Director",    department: "Finance",       salary: 110000, attendancePercent: 100, joinDate: "2021-08-01", phone: "+94 72 012 3456", status: "active",  daysWorked: 27, totalDays: 27, leaveDaysPerMonth: 3, hasLogin: true },
  { id: "e10", name: "Tharaka Dias",        role: "Maintenance Engineer",department: "Maintenance",   salary: 65000, attendancePercent: 70, joinDate: "2025-01-15", phone: "+94 77 123 4567", status: "inactive", daysWorked: 19, totalDays: 27, leaveDaysPerMonth: 2 },
];

export const hotelShiftHistory: ShiftRecord[] = [
  { id: "hs1", terminal: "POS-1", cashierName: "Hemath Perera", role: "Cashier", date: "2026-06-30", startTime: "21:00", endTime: null, cashFloat: 100, totalSales: null, status: "active" },
  { id: "hs2", terminal: "POS-1", cashierName: "Tharushi Wickrama", role: "Cashier", date: "2026-06-30", startTime: "20:28", endTime: "20:45", cashFloat: 500, totalSales: 0, status: "closed" },
  { id: "hs3", terminal: "Front Desk-1", cashierName: "Nuwan Perera", role: "Receptionist", date: "2026-06-30", startTime: "08:00", endTime: "16:00", cashFloat: 2000, totalSales: 185000, status: "closed" },
  { id: "hs4", terminal: "POS-2", cashierName: "Roshan Silva", role: "Night Auditor", date: "2026-06-29", startTime: "14:15", endTime: "22:00", cashFloat: 1500, totalSales: 92000, status: "closed" },
  { id: "hs5", terminal: "Front Desk-1", cashierName: "Priya Senanayake", role: "Front Desk Manager", date: "2026-06-29", startTime: "07:45", endTime: "15:30", cashFloat: 2500, totalSales: 142500, status: "closed" },
  { id: "hs6", terminal: "POS-1", cashierName: "Nishani Bandara", role: "Finance Director", date: "2026-06-28", startTime: "09:00", endTime: "17:00", cashFloat: 1000, totalSales: 67800, status: "closed" },
];

export const restaurantShiftHistory: ShiftRecord[] = [
  { id: "rs1", terminal: "POS-1", cashierName: "Tharushi Wickrama", role: "Cashier", date: "2026-06-30", startTime: "21:00", endTime: null, cashFloat: 100, totalSales: null, status: "active" },
  { id: "rs2", terminal: "POS-1", cashierName: "Roshan Bandara", role: "Bartender", date: "2026-06-30", startTime: "20:28", endTime: "20:45", cashFloat: 500, totalSales: 0, status: "closed" },
  { id: "rs3", terminal: "POS-2", cashierName: "Malith Gunaratne", role: "Accountant", date: "2026-06-30", startTime: "11:00", endTime: "19:30", cashFloat: 800, totalSales: 124500, status: "closed" },
  { id: "rs4", terminal: "POS-1", cashierName: "Tharushi Wickrama", role: "Cashier", date: "2026-06-29", startTime: "10:00", endTime: "18:00", cashFloat: 600, totalSales: 98500, status: "closed" },
];

// ─── Chart Data ───────────────────────────────────────────────────────────────

export const revenueData = [
  { day: "Mon", revenue: 85000,  orders: 34, checkIn: 54000,  roomService: 19000, laundry: 12000 },
  { day: "Tue", revenue: 112000, orders: 42, checkIn: 72000,  roomService: 25000, laundry: 15000 },
  { day: "Wed", revenue: 78000,  orders: 28, checkIn: 49000,  roomService: 18000, laundry: 11000 },
  { day: "Thu", revenue: 135000, orders: 51, checkIn: 87000,  roomService: 30000, laundry: 18000 },
  { day: "Fri", revenue: 168000, orders: 63, checkIn: 108000, roomService: 38000, laundry: 22000 },
  { day: "Sat", revenue: 220000, orders: 78, checkIn: 142000, roomService: 48000, laundry: 30000 },
  { day: "Sun", revenue: 155000, orders: 57, checkIn: 99000,  roomService: 35000, laundry: 21000 },
];

export const categoryRevenue = [
  { name: "Room Bookings", value: 65 },
  { name: "Food & Minibar", value: 20 },
  { name: "Spa & Wellness", value: 10 },
  { name: "Laundry Services", value: 5 },
];

export const monthlyRevenue = [
  { month: "Jan", revenue: 2240000 },
  { month: "Feb", revenue: 1980000 },
  { month: "Mar", revenue: 2650000 },
  { month: "Apr", revenue: 2450000 },
  { month: "May", revenue: 2890000 },
  { month: "Jun", revenue: 2720000 },
  { month: "Jul", revenue: 3050000 },
  { month: "Aug", revenue: 3280000 },
  { month: "Sep", revenue: 3010000 },
  { month: "Oct", revenue: 3450000 },
  { month: "Nov", revenue: 3680000 },
  { month: "Dec", revenue: 4200000 },
];

export const expenseBreakdown = [
  { category: "Room Amenities", amount: 90000 },
  { category: "Utilities",      amount: 257000 },
  { category: "Laundry & Linen", amount: 45000 },
  { category: "Maintenance",    amount: 60000 },
  { category: "Marketing",      amount: 55000 },
  { category: "Equipment",      amount: 110000 },
  { category: "Cleaning",       amount: 28000 },
];

// ─── Invoices Data ────────────────────────────────────────────────────────────

export const invoices: Invoice[] = [
  {
    id: "INV-2026-001",
    bookingId: "DY 12042",
    roomName: "Deluxe 502",
    items: [
      { name: "Deluxe Room (3 nights)", qty: 1, price: 75000 },
      { name: "Laundry service", qty: 2, price: 1500 },
      { name: "Mini-bar items", qty: 5, price: 750 },
      { name: "Room Service: Kottu Roti", qty: 1, price: 950 },
    ],
    subtotal: 78200,
    tax: 11730,
    discount: 5000,
    total: 84930,
    paymentStatus: "unpaid",
    createdAt: "2026-07-14T14:00:00",
    customerName: "Thomas Jussy",
  },
  {
    id: "INV-2026-002",
    bookingId: "LG-B00108",
    roomName: "Suite 701",
    items: [
      { name: "Suite Room (2 nights)", qty: 1, price: 90000 },
      { name: "Room Service Breakfast", qty: 2, price: 1800 },
      { name: "Airport Transfer", qty: 1, price: 4500 },
    ],
    subtotal: 96300,
    tax: 14445,
    discount: 0,
    total: 110745,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-05-14T12:00:00",
    paidAt: "2026-05-14T12:10:00",
    customerName: "Angela Corn",
  },
  {
    id: "INV-2026-003",
    bookingId: "DY 12055",
    roomName: "Standard 106",
    items: [
      { name: "Standard Room Stay (4 nights)", qty: 1, price: 60000 },
      { name: "Extra Toiletries Kit", qty: 1, price: 600 },
      { name: "Room Service: Rice & Curry", qty: 2, price: 850 },
    ],
    subtotal: 62300,
    tax: 9345,
    discount: 0,
    total: 71645,
    paymentStatus: "unpaid",
    createdAt: "2026-07-20T15:00:00",
    customerName: "Priya Fernando",
  },
  {
    id: "INV-2026-004",
    bookingId: "LG-B00221",
    roomName: "Deluxe 303",
    items: [
      { name: "Deluxe Room Stay (5 nights)", qty: 1, price: 125000 },
      { name: "Extra Pillow", qty: 2, price: 800 },
      { name: "Mini-bar Soft Drink", qty: 4, price: 250 },
    ],
    subtotal: 127600,
    tax: 19140,
    discount: 5000,
    total: 141740,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-07-12T16:30:00",
    paidAt: "2026-07-12T16:45:00",
    customerName: "James Chen",
  },
  {
    id: "INV-2026-004b",
    bookingId: "LG-B00310",
    roomName: "Standard 110",
    items: [
      { name: "Standard Room Stay (2 nights)", qty: 1, price: 30000 },
      { name: "Extra pillows", qty: 2, price: 400 },
    ],
    subtotal: 30800,
    tax: 4620,
    discount: 0,
    total: 35420,
    paymentStatus: "partial",
    paymentMethod: "cash",
    createdAt: "2026-07-15T13:00:00",
    customerName: "Arjun Patel",
  },
  {
    id: "INV-2026-005",
    bookingId: "DY 12101",
    roomName: "Suite 702",
    items: [
      { name: "Suite Room Stay (3 nights)", qty: 1, price: 135000 },
      { name: "Airport Transfer", qty: 1, price: 4500 },
    ],
    subtotal: 139500,
    tax: 20925,
    discount: 0,
    total: 160425,
    paymentStatus: "unpaid",
    createdAt: "2026-07-18T17:00:00",
    customerName: "Sophie Müller",
  },
  {
    id: "INV-2026-006",
    bookingId: "DY 11988",
    roomName: "Standard 209",
    items: [
      { name: "Standard Room Stay (3 nights)", qty: 1, price: 45000 },
      { name: "Laundry service", qty: 1, price: 1500 },
      { name: "Mini-bar Soft Drink", qty: 3, price: 250 },
    ],
    subtotal: 47250,
    tax: 7088,
    discount: 0,
    total: 54338,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-03-13T11:00:00",
    paidAt: "2026-03-13T11:20:00",
    customerName: "Thomas Jussy",
  },
  {
    id: "INV-2026-007",
    bookingId: "LG-B00109",
    roomName: "Suite 701",
    items: [
      { name: "Suite Room (2 nights)", qty: 1, price: 90000 },
      { name: "Extra Towels", qty: 2, price: 400 },
      { name: "Room Service: Fish Cutlets", qty: 1, price: 450 },
    ],
    subtotal: 91250,
    tax: 13688,
    discount: 2000,
    total: 102938,
    paymentStatus: "paid",
    paymentMethod: "cash",
    createdAt: "2026-04-22T11:00:00",
    paidAt: "2026-04-22T11:10:00",
    customerName: "Angela Corn",
  },
  {
    id: "INV-2026-008",
    bookingId: "LG-B00200",
    roomName: "Deluxe 202",
    items: [
      { name: "Deluxe Room Stay (2 nights)", qty: 1, price: 50000 },
      { name: "Room Service: Isso Vadai", qty: 2, price: 650 },
    ],
    subtotal: 51300,
    tax: 7695,
    discount: 0,
    total: 58995,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-04-30T11:00:00",
    paidAt: "2026-04-30T11:05:00",
    customerName: "James Chen",
  },
  {
    id: "INV-2026-009",
    bookingId: "DY 12090",
    roomName: "Deluxe 305",
    items: [
      { name: "Deluxe Room Stay (4 nights)", qty: 1, price: 100000 },
      { name: "Spa Treatment", qty: 1, price: 8500 },
    ],
    subtotal: 108500,
    tax: 16275,
    discount: 0,
    total: 124775,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-04-19T10:00:00",
    paidAt: "2026-04-19T10:15:00",
    customerName: "Sophie Müller",
  },
  {
    id: "INV-2026-010",
    bookingId: "DY 12060",
    roomName: "Standard 110",
    items: [
      { name: "Standard Room Stay (1 night)", qty: 1, price: 15000 },
      { name: "Mini-bar Soft Drink", qty: 2, price: 250 },
    ],
    subtotal: 15500,
    tax: 2325,
    discount: 0,
    total: 17825,
    paymentStatus: "paid",
    paymentMethod: "cash",
    createdAt: "2026-05-02T12:00:00",
    paidAt: "2026-05-02T12:05:00",
    customerName: "Priya Fernando",
  },
  {
    id: "INV-2026-011",
    bookingId: "DY 12048",
    roomName: "Deluxe 401",
    items: [
      { name: "Deluxe Room Stay (2 nights)", qty: 1, price: 50000 },
      { name: "Laundry service", qty: 1, price: 1500 },
    ],
    subtotal: 51500,
    tax: 7725,
    discount: 0,
    total: 59225,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-05-12T11:00:00",
    paidAt: "2026-05-12T11:12:00",
    customerName: "Thomas Jussy",
  },
];