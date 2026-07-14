// ─── Currency helper ─────────────────────────────────────────────────────────
/** Formats a number as Sri Lankan Rupees: Rs. 1,250 */
export const fmtCurrency = (n: number): string =>
  `Rs.\u00a0${Math.round(n).toLocaleString("en-US")}`;

// ─── Types ────────────────────────────────────────────────────────────────────

export type RoomStatus = "Available" | "Occupied" | "Reserved" | "Maintenance";
export type ReservationStatus = "Confirmed" | "Pending" | "In Progress" | "Cancelled";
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
  description: string;
  availability: string; // e.g. "28/40 Rooms"
  status: RoomStatus;
  image: string;
}

export interface HotelReservation {
  id: string;
  guestName: string;
  bookingId: string;
  room: string;
  request: string;
  duration: number; // number of nights
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  phone?: string;
  email?: string;
}

export interface HousekeepingItem {
  id: string;
  roomType: string;
  roomNumber: string;
  floor: string;
  status: HousekeepingStatus;
  reservationStatus: "Checked-In" | "Checked-Out" | "Reserved";
  priority: "High" | "Medium" | "Low";
  notes: string;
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
  unit: string;
  currentStock: number;
  minStock: number;
  costPerUnit: number;
  supplier?: string;
  lastRestocked?: string;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  vendor?: string;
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
}

// ─── Hotel Rooms Data (Reference @04_Rooms.jpg) ───────────────────────────────

export const hotelRooms: Room[] = [
  {
    id: "r1",
    name: "Standard",
    type: "Standard Room",
    price: 15000, // Rs. 15,000 (~$50)
    guests: 2,
    size: 22,
    bedType: "Queen Bed",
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
    description: "Designed for family getaways, offering two spacious queen-sized beds, childproofing, loaded mini-bar, large wardrobe space, and dynamic layout configuration.",
    availability: "6/10 Rooms",
    status: "Available",
    image: "https://images.unsplash.com/photo-1566665797739-1674de7a421a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=600",
  },
];

// ─── Reservations Data (Reference @09_Reservation List.jpg) ───────────────────

export const hotelReservations: HotelReservation[] = [
  { id: "res1", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Confirmed", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res2", guestName: "Thomas Jussy", bookingId: "LG-B00108", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Confirmed", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res3", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Pending", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res4", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "In Progress", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res5", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Pending", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res6", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Confirmed", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res7", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "In Progress", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res8", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Confirmed", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res9", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "In Progress", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res10", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Pending", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res11", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Confirmed", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
  { id: "res12", guestName: "Thomas Jussy", bookingId: "DY 12042", room: "Deluxe 502", request: "Late Check-Out", duration: 3, checkIn: "May 10, 2026", checkOut: "May 13, 2026", status: "Confirmed", phone: "+94 77 123 4567", email: "thomas.j@gmail.com" },
];

// ─── Housekeeping Data (Reference @19_Housekeeping.jpg) ───────────────────────

export const housekeepingList: HousekeepingItem[] = [
  { id: "hk1", roomType: "Standard", roomNumber: "Room- 106", floor: "1st", status: "Ready", reservationStatus: "Checked-In", priority: "High", notes: "Guest requested extra pillows." },
  { id: "hk2", roomType: "Deluxe", roomNumber: "Room- 202", floor: "2nd", status: "Cleaning in Progress", reservationStatus: "Checked-Out", priority: "Low", notes: "Guest requested extra coffee." },
  { id: "hk3", roomType: "Standard", roomNumber: "Room- 205", floor: "2nd", status: "Ready", reservationStatus: "Checked-In", priority: "High", notes: "Guest requested extra towel." },
  { id: "hk4", roomType: "Standard", roomNumber: "Room- 110", floor: "1st", status: "Need Cleaning", reservationStatus: "Reserved", priority: "Medium", notes: "Guest requested extra slippers." },
  { id: "hk5", roomType: "Deluxe", roomNumber: "Room- 303", floor: "3rd", status: "Cleaning in Progress", reservationStatus: "Checked-Out", priority: "High", notes: "Guest requested extra kettle." },
  { id: "hk6", roomType: "Standard", roomNumber: "Room- 209", floor: "2nd", status: "Ready", reservationStatus: "Checked-In", priority: "High", notes: "Guest requested extra pillows." },
  { id: "hk7", roomType: "Deluxe", roomNumber: "Room- 305", floor: "3rd", status: "Ready", reservationStatus: "Checked-In", priority: "Low", notes: "Guest requested extra towel." },
  { id: "hk8", roomType: "Standard", roomNumber: "Room- 502", floor: "5th", status: "Ready", reservationStatus: "Reserved", priority: "High", notes: "Guest requested extra tea." },
  { id: "hk9", roomType: "Suite", roomNumber: "Room- 410", floor: "4th", status: "Needs Inspection", reservationStatus: "Checked-In", priority: "Medium", notes: "Guest requested extra clip." },
  { id: "hk10", roomType: "Standard", roomNumber: "Room- 111", floor: "1st", status: "Cleaning in Progress", reservationStatus: "Reserved", priority: "Low", notes: "Guest requested extra tea." },
  { id: "hk11", roomType: "Standard", roomNumber: "Room- 405", floor: "4th", status: "Cleaning in Progress", reservationStatus: "Reserved", priority: "High", notes: "Guest requested extra water." },
  { id: "hk12", roomType: "Deluxe", roomNumber: "Room- 301", floor: "3rd", status: "Ready", reservationStatus: "Checked-In", priority: "Low", notes: "Guest requested extra coffee." },
  { id: "hk13", roomType: "Standard", roomNumber: "Room- 402", floor: "4th", status: "Ready", reservationStatus: "Checked-In", priority: "High", notes: "Guest requested extra pillows." },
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
  { id: "inv1",  name: "Hotel Toiletries Kit",  category: "Guest Amenities",     unit: "kits",   currentStock: 120, minStock: 200, costPerUnit: 450,  supplier: "Araliya Amenities Pvt Ltd", lastRestocked: "2026-04-04" },
  { id: "inv2",  name: "King Bed Sheets",       category: "Linens & Room Supplies", unit: "pieces", currentStock: 45,  minStock: 30,  costPerUnit: 3500, supplier: "Lanka Weaving Mills",       lastRestocked: "2026-04-01" },
  { id: "inv3",  name: "Bath Towels",           category: "Linens & Room Supplies", unit: "pieces", currentStock: 85,  minStock: 60,  costPerUnit: 1800, supplier: "Lanka Weaving Mills",       lastRestocked: "2026-04-05" },
  { id: "inv4",  name: "Pillow Covers",         category: "Linens & Room Supplies", unit: "pieces", currentStock: 15,  minStock: 50,  costPerUnit: 600,  supplier: "Lanka Weaving Mills",       lastRestocked: "2026-04-05" },
  { id: "inv5",  name: "Cleaning Detergent",    category: "Housekeeping Supplies",  unit: "liters", currentStock: 25,  minStock: 20,  costPerUnit: 850,  supplier: "Clean Lanka Chemicals",     lastRestocked: "2026-04-03" },
  { id: "inv6",  name: "Hotel Slippers (Pairs)", category: "Guest Amenities",     unit: "pairs",  currentStock: 180, minStock: 150, costPerUnit: 250,  supplier: "Araliya Amenities Pvt Ltd", lastRestocked: "2026-03-28" },
  { id: "inv7",  name: "Room Air Freshener",    category: "Housekeeping Supplies",  unit: "cans",   currentStock: 8,   minStock: 15,  costPerUnit: 780,  supplier: "Clean Lanka Chemicals",     lastRestocked: "2026-04-05" },
  { id: "inv8",  name: "Mini-bar Soft Drinks",  category: "Beverages",              unit: "cans",   currentStock: 320, minStock: 200, costPerUnit: 150,  supplier: "Ceylon Cold Stores PLC",    lastRestocked: "2026-04-02" },
  { id: "inv9",  name: "Tea & Coffee Bags",     category: "Guest Amenities",        unit: "packs",  currentStock: 450, minStock: 300, costPerUnit: 45,   supplier: "Dilmah Tea Distributors",   lastRestocked: "2026-04-06" },
  { id: "inv10", name: "Hand Sanitizer (500ml)", category: "Housekeeping Supplies",  unit: "bottles",currentStock: 14,  minStock: 10,  costPerUnit: 980,  supplier: "Clean Lanka Chemicals",     lastRestocked: "2026-04-01" },
];

// ─── Hotel Expenses ───────────────────────────────────────────────────────────

export const expenses: Expense[] = [
  { id: "exp1",  category: "Room Amenities", description: "Bulk toiletries & guest kit purchase", amount: 90000, date: "2026-04-04", paymentMethod: "card",          vendor: "Araliya Amenities Pvt Ltd" },
  { id: "exp2",  category: "Utilities",      description: "CEB Electricity bill - Hotel main building", amount: 185000, date: "2026-04-01", paymentMethod: "bank transfer",  vendor: "Ceylon Electricity Board" },
  { id: "exp3",  category: "Laundry & Linen", description: "Linen washing and dry cleaning services",  amount: 45000, date: "2026-04-05", paymentMethod: "cash",           vendor: "QuickClean Laundry Services" },
  { id: "exp4",  category: "Maintenance",    description: "Central AC chiller unit routine servicing",  amount: 60000, date: "2026-04-03", paymentMethod: "card",           vendor: "Kelvin Engineering Services" },
  { id: "exp5",  category: "Beverages",      description: "Restocking mini-bar and restaurant drinks",amount: 32000, date: "2026-04-05", paymentMethod: "card",           vendor: "Ceylon Cold Stores PLC"      },
  { id: "exp6",  category: "Marketing",      description: "Online travel agency ads (Booking/Agoda)", amount: 55000, date: "2026-04-02", paymentMethod: "card",           vendor: "Lanka OTA Advertisers"       },
  { id: "exp7",  category: "Utilities",      description: "NWSDB Water utility bill - Rooms & Spa",    amount: 72000, date: "2026-04-01", paymentMethod: "bank transfer",  vendor: "NWSDB"                       },
  { id: "exp8",  category: "Equipment",      description: "Lobby TV replacements (Smart 4K TVs)",       amount: 110000,date: "2026-03-28", paymentMethod: "card",           vendor: "Singer Sri Lanka PLC"        },
  { id: "exp9",  category: "Cleaning",       description: "Industrial vacuum cleaners and detergents",amount: 28000, date: "2026-04-02", paymentMethod: "card",           vendor: "Clean Lanka Chemicals"       },
];

// ─── Hotel Employees (Front Desk, Housekeeping, etc.) ───────────────────────

export const employees: Employee[] = [
  { id: "e1",  name: "Priya Senanayake",    role: "Front Desk Manager",  department: "Front Office",  salary: 75000, attendancePercent: 96, joinDate: "2023-01-15", phone: "+94 77 234 5678", status: "active",   daysWorked: 26, totalDays: 27 },
  { id: "e2",  name: "Nuwan Perera",        role: "Receptionist",        department: "Front Office",  salary: 48000, attendancePercent: 89, joinDate: "2023-06-01", phone: "+94 71 345 6789", status: "active",   daysWorked: 24, totalDays: 27 },
  { id: "e3",  name: "Kumari Fernando",     role: "Housekeeper",         department: "Housekeeping",  salary: 42000, attendancePercent: 100, joinDate: "2024-02-10", phone: "+94 76 456 7890", status: "active",  daysWorked: 27, totalDays: 27 },
  { id: "e4",  name: "Roshan Silva",        role: "Night Auditor",       department: "Finance",       salary: 62000, attendancePercent: 93, joinDate: "2022-11-20", phone: "+94 77 567 8901", status: "active",   daysWorked: 25, totalDays: 27 },
  { id: "e5",  name: "Dilshan Rajapaksa",   role: "General Manager",     department: "Management",    salary: 175000, attendancePercent: 98, joinDate: "2021-03-05", phone: "+94 72 678 9012", status: "active",   daysWorked: 26, totalDays: 27 },
  { id: "e6",  name: "Chamari Jayawardena", role: "Executive Housekeeper", department: "Housekeeping", salary: 80000, attendancePercent: 92, joinDate: "2022-07-18", phone: "+94 75 789 0123", status: "active",   daysWorked: 25, totalDays: 27 },
  { id: "e7",  name: "Kasun Wijesinghe",    role: "Concierge",           department: "Guest Services", salary: 55000, attendancePercent: 85, joinDate: "2023-09-12", phone: "+94 77 890 1234", status: "active",   daysWorked: 23, totalDays: 27 },
  { id: "e8",  name: "Malith Gunaratne",    role: "Bellboy",             department: "Guest Services", salary: 38000, attendancePercent: 78, joinDate: "2024-01-08", phone: "+94 71 901 2345", status: "active",   daysWorked: 21, totalDays: 27 },
  { id: "e9",  name: "Nishani Bandara",     role: "Finance Director",    department: "Finance",       salary: 110000, attendancePercent: 100, joinDate: "2021-08-01", phone: "+94 72 012 3456", status: "active",  daysWorked: 27, totalDays: 27 },
  { id: "e10", name: "Tharaka Dias",        role: "Maintenance Engineer",department: "Maintenance",   salary: 65000, attendancePercent: 70, joinDate: "2025-01-15", phone: "+94 77 123 4567", status: "inactive", daysWorked: 19, totalDays: 27 },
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
    ],
    subtotal: 77250,
    tax: 11588,
    discount: 5000,
    total: 83838,
    paymentStatus: "paid",
    paymentMethod: "card",
    createdAt: "2026-05-13T11:00:00",
    paidAt: "2026-05-13T11:15:00",
    customerName: "Thomas Jussy",
  },
  {
    id: "INV-2026-002",
    bookingId: "LG-B00108",
    roomName: "Standard 106",
    items: [
      { name: "Standard Room (2 nights)", qty: 1, price: 30000 },
      { name: "Room Service Breakfast", qty: 2, price: 1800 },
    ],
    subtotal: 31800,
    tax: 4770,
    discount: 0,
    total: 36570,
    paymentStatus: "paid",
    paymentMethod: "cash",
    createdAt: "2026-05-12T09:30:00",
    paidAt: "2026-05-12T09:40:00",
    customerName: "Perera Family",
  },
  {
    id: "INV-2026-003",
    bookingId: "DY 12043",
    roomName: "Standard 102",
    items: [
      { name: "Standard Room Stay (1 night)", qty: 1, price: 15000 },
      { name: "Extra Toiletries Kit", qty: 1, price: 600 }
    ],
    subtotal: 15600,
    tax: 2340,
    discount: 0,
    total: 17940,
    paymentStatus: "unpaid",
    createdAt: "2026-05-14T10:00:00",
    customerName: "Sarah Connor",
  },
  {
    id: "INV-2026-004",
    bookingId: "DY 12044",
    roomName: "Suite 401",
    items: [
      { name: "Suite Room Stay (3 nights)", qty: 1, price: 135000 },
      { name: "Extra Pillow", qty: 2, price: 800 }
    ],
    subtotal: 136600,
    tax: 20490,
    discount: 5000,
    total: 152090,
    paymentStatus: "unpaid",
    createdAt: "2026-05-15T14:00:00",
    customerName: "Bruce Wayne",
  },
  {
    id: "INV-2026-005",
    bookingId: "DY 12045",
    roomName: "Standard 105",
    items: [
      { name: "Standard Room Stay (2 nights)", qty: 1, price: 30000 },
      { name: "Mini-bar Soft Drink", qty: 4, price: 250 }
    ],
    subtotal: 31000,
    tax: 4650,
    discount: 0,
    total: 35650,
    paymentStatus: "unpaid",
    createdAt: "2026-05-16T11:00:00",
    customerName: "Peter Parker",
  },
];