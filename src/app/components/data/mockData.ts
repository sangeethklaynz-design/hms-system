// ─── Currency helper ─────────────────────────────────────────────────────────
/** Formats a number as Sri Lankan Rupees: LKR 1,250 */
export const fmtCurrency = (n: number): string =>
  `LKR\u00a0${Math.round(n).toLocaleString("en-US")}`;

// ─── Types ────────────────────────────────────────────────────────────────────

export type TableStatus    = "available" | "occupied" | "reserved";
export type OrderStatus    = "pending" | "preparing" | "ready" | "served" | "cancelled";
export type OrderType      = "dine-in" | "takeaway" | "delivery";
export type PaymentStatus  = "unpaid" | "paid" | "partial";
export type PaymentMethod  = "cash" | "card" | "mobile";
export type KOTStatus      = "new" | "preparing" | "ready";
export type ReservationStatus = "confirmed" | "pending" | "cancelled" | "seated";

export interface MenuItem {
  id: string;
  name: string;
  category: "starters" | "soups" | "mains" | "desserts" | "drinks";
  price: number;
  image: string;
  description: string;
  available: boolean;
  popular?: boolean;
  ingredients?: string[];
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  qty: number;
  price: number;
  modifiers?: string;
}

export interface Order {
  id: string;
  tableId?: string;
  tableNumber?: number;
  items: OrderItem[];
  status: OrderStatus;
  type: OrderType;
  createdAt: string;
  total: number;
  notes?: string;
  waiter: string;
  customerName?: string;
  customerPhone?: string;
  address?: string;
}

export interface Table {
  id: string;
  number: number;
  capacity: number;
  status: TableStatus;
  currentOrderId?: string;
  reservedFor?: string;
  reservedAt?: string;
  section?: string;
}

export interface KOT {
  id: string;
  orderId: string;
  tableNumber?: number;
  items: OrderItem[];
  status: KOTStatus;
  createdAt: string;
  type: OrderType;
  waiter: string;
}

export interface Invoice {
  id: string;
  orderId: string;
  tableNumber?: number;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  createdAt: string;
  paidAt?: string;
  customerName?: string;
  type: OrderType;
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
  paymentStatus?: "paid" | "unpaid" | "upcoming";
  vendor?: string;
  source?: "manual" | "inventory";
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
}

export interface Reservation {
  id: string;
  customerName: string;
  phone: string;
  tableId?: string;
  tableNumber?: number;
  date: string;
  time: string;
  guests: number;
  status: ReservationStatus;
  notes?: string;
  email?: string;
}

// ─── Menu Items (Sri Lankan cuisine) ─────────────────────────────────────────

export const menuItems: MenuItem[] = [
  {
    id: "m1", name: "Isso Vadai", category: "starters", price: 650,
    image: "https://images.unsplash.com/photo-1668236499396-a62d2d1cb0cf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Crispy lentil fritters topped with fresh prawn & green chilli",
    available: true, popular: true,
    ingredients: ["urad dhal", "prawns", "green chilli", "curry leaves", "onion"],
  },
  {
    id: "m2", name: "Fish Cutlets", category: "starters", price: 450,
    image: "https://images.unsplash.com/photo-1585325701956-60dd9c8553bc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Spiced tuna & potato croquettes, golden-fried and served with chilli sauce",
    available: true,
    ingredients: ["canned tuna", "potato", "onion", "green chilli", "breadcrumbs"],
  },
  {
    id: "m3", name: "Papadam & Chutneys", category: "starters", price: 280,
    image: "https://images.unsplash.com/photo-1572449787192-8747efce277c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Crispy papadam served with coconut sambol, pol sambol & mango chutney",
    available: true,
    ingredients: ["papadam", "coconut", "red onion", "lime", "mango"],
  },
  {
    id: "m14", name: "Mulligatawny Soup", category: "soups", price: 480,
    image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Spiced lentil & coconut soup with curry leaves, black pepper and a squeeze of lime",
    available: true, popular: true,
    ingredients: ["red lentils", "coconut milk", "curry leaves", "black pepper", "lime"],
  },
  {
    id: "m15", name: "Crab & Corn Soup", category: "soups", price: 620,
    image: "https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Silky lagoon crab and sweet corn soup finished with spring onion and white pepper",
    available: true,
    ingredients: ["lagoon crab", "sweet corn", "egg white", "spring onion", "white pepper"],
  },
  {
    id: "m4", name: "Rice & Curry", category: "mains", price: 850,
    image: "https://images.unsplash.com/photo-1743674453123-93356ade2891?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Steamed red rice with chicken curry, dhal, pol sambol & three vegetables",
    available: true, popular: true,
    ingredients: ["red rice", "chicken", "coconut milk", "dhal", "turmeric", "curry powder"],
  },
  {
    id: "m5", name: "Kottu Roti", category: "mains", price: 950,
    image: "https://images.unsplash.com/photo-1742281095650-dd3c50c08772?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Shredded godamba roti stir-fried with egg, chicken & vegetables",
    available: true, popular: true,
    ingredients: ["godamba roti", "chicken", "egg", "leeks", "carrot", "kottu sauce"],
  },
  {
    id: "m6", name: "Egg Hoppers", category: "mains", price: 680,
    image: "https://images.unsplash.com/photo-1738986588756-a08fe3af8741?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Bowl-shaped fermented rice flour hoppers with egg, served with seeni sambol",
    available: true,
    ingredients: ["rice flour", "coconut milk", "egg", "onion sambol", "chilli"],
  },
  {
    id: "m7", name: "Lamprais", category: "mains", price: 1250,
    image: "https://images.unsplash.com/photo-1599469487626-b481c629362d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Dutch-inspired parcel of rice, frikkadels, blachan & two curries baked in banana leaf",
    available: true, popular: true,
    ingredients: ["basmati rice", "meatballs", "banana leaf", "blachan", "seeni sambol"],
  },
  {
    id: "m8", name: "Devilled Prawns", category: "mains", price: 1650,
    image: "https://images.unsplash.com/photo-1627703567676-baf986fc608a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Large tiger prawns tossed in a tangy, fiery devilled sauce with peppers & onion",
    available: true, popular: true,
    ingredients: ["tiger prawns", "bell pepper", "onion", "tomato sauce", "chilli paste"],
  },
  {
    id: "m9", name: "Watalappan", category: "desserts", price: 420,
    image: "https://images.unsplash.com/photo-1772469625117-412cb49042e6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Sri Lankan coconut custard steamed with kithul jaggery, cardamom & cashews",
    available: true, popular: true,
    ingredients: ["coconut milk", "kithul jaggery", "eggs", "cardamom", "cashews"],
  },
  {
    id: "m10", name: "Kiri Peni", category: "desserts", price: 350,
    image: "https://images.unsplash.com/photo-1670843838196-0c1c15e85d5e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Chilled buffalo curd drizzled with kithul treacle — a timeless Sri Lankan classic",
    available: true,
    ingredients: ["buffalo curd", "kithul treacle"],
  },
  {
    id: "m11", name: "King Coconut (Thambili)", category: "drinks", price: 200,
    image: "https://images.unsplash.com/photo-1743947063655-30e3b4e07db7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Fresh orange king coconut served chilled — naturally sweet & hydrating",
    available: true, popular: true,
    ingredients: ["king coconut"],
  },
  {
    id: "m12", name: "Ceylon Tea", category: "drinks", price: 150,
    image: "https://images.unsplash.com/photo-1642698816122-b2a6b59ed769?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Premium single-origin Ceylon tea served with milk and kithul jaggery",
    available: true,
    ingredients: ["Ceylon tea leaves", "milk", "kithul jaggery"],
  },
  {
    id: "m13", name: "Faluda", category: "drinks", price: 380,
    image: "https://images.unsplash.com/photo-1628974675254-59de6cd4d819?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Chilled rose-flavoured drink with basil seeds, vermicelli, ice cream & jelly",
    available: true, popular: true,
    ingredients: ["rose syrup", "basil seeds", "vermicelli", "ice cream", "jelly"],
  },
];

// ─── Tables ───────────────────────────────────────────────────────────────────

export const tables: Table[] = [
  { id: "t1",  number: 1,  capacity: 2,  status: "available", section: "Main Hall" },
  { id: "t2",  number: 2,  capacity: 4,  status: "occupied",  currentOrderId: "ord1", section: "Main Hall" },
  { id: "t3",  number: 3,  capacity: 4,  status: "reserved",  reservedFor: "Perera Family",           reservedAt: "7:30 PM", section: "Main Hall" },
  { id: "t4",  number: 4,  capacity: 6,  status: "occupied",  currentOrderId: "ord2", section: "Main Hall" },
  { id: "t5",  number: 5,  capacity: 2,  status: "available", section: "Verandah" },
  { id: "t6",  number: 6,  capacity: 8,  status: "available", section: "Verandah" },
  { id: "t7",  number: 7,  capacity: 4,  status: "occupied",  currentOrderId: "ord3", section: "Verandah" },
  { id: "t8",  number: 8,  capacity: 2,  status: "reserved",  reservedFor: "Nimal Wijesekara, Party of 2", reservedAt: "8:00 PM", section: "Verandah" },
  { id: "t9",  number: 9,  capacity: 6,  status: "available", section: "Private Room" },
  { id: "t10", number: 10, capacity: 4,  status: "occupied",  currentOrderId: "ord4", section: "Private Room" },
  { id: "t11", number: 11, capacity: 2,  status: "available", section: "Bar" },
  { id: "t12", number: 12, capacity: 10, status: "reserved",  reservedFor: "Sampath Bank Ltd Event",   reservedAt: "9:00 PM", section: "Private Room" },
];

// ─── Orders ───────────────────────────────────────────────────────────────────

export const orders: Order[] = [
  {
    id: "ord1", tableId: "t2", tableNumber: 2, type: "dine-in",
    items: [
      { menuItemId: "m4",  name: "Rice & Curry",          qty: 2, price: 850 },
      { menuItemId: "m1",  name: "Isso Vadai",             qty: 1, price: 650 },
      { menuItemId: "m11", name: "King Coconut (Thambili)", qty: 2, price: 200 },
    ],
    status: "preparing", createdAt: "2026-04-06T18:30:00", total: 2550, waiter: "Priya",
  },
  {
    id: "ord2", tableId: "t4", tableNumber: 4, type: "dine-in",
    items: [
      { menuItemId: "m7",  name: "Lamprais",      qty: 2, price: 1250 },
      { menuItemId: "m3",  name: "Papadam & Chutneys", qty: 1, price: 280 },
      { menuItemId: "m9",  name: "Watalappan",    qty: 2, price: 420 },
    ],
    status: "served", createdAt: "2026-04-06T17:45:00", total: 3620, waiter: "Nuwan",
  },
  {
    id: "ord3", tableId: "t7", tableNumber: 7, type: "dine-in",
    items: [
      { menuItemId: "m5",  name: "Kottu Roti", qty: 3, price: 950  },
      { menuItemId: "m2",  name: "Fish Cutlets", qty: 2, price: 450 },
      { menuItemId: "m12", name: "Ceylon Tea",  qty: 3, price: 150  },
    ],
    status: "ready", createdAt: "2026-04-06T19:00:00", total: 4200, waiter: "Kumari",
  },
  {
    id: "ord4", tableId: "t10", tableNumber: 10, type: "dine-in",
    items: [
      { menuItemId: "m6",  name: "Egg Hoppers", qty: 2, price: 680 },
      { menuItemId: "m10", name: "Kiri Peni",   qty: 2, price: 350 },
    ],
    status: "pending", createdAt: "2026-04-06T19:15:00", total: 2060, waiter: "Roshan",
    notes: "Extra pol sambol on the side",
  },
  {
    id: "ord5", type: "takeaway", customerName: "Samanthi Perera", customerPhone: "+94 77 345 6789",
    items: [
      { menuItemId: "m5", name: "Kottu Roti",  qty: 2, price: 950 },
      { menuItemId: "m2", name: "Fish Cutlets", qty: 1, price: 450 },
    ],
    status: "preparing", createdAt: "2026-04-06T19:10:00", total: 2350, waiter: "Priya",
  },
  {
    id: "ord6", type: "delivery", customerName: "Nilan Jayasuriya", customerPhone: "+94 71 456 7890",
    address: "No. 42, Galle Road, Colombo 03",
    items: [
      { menuItemId: "m4",  name: "Rice & Curry",           qty: 1, price: 850  },
      { menuItemId: "m11", name: "King Coconut (Thambili)", qty: 2, price: 200  },
    ],
    status: "pending", createdAt: "2026-04-06T19:20:00", total: 1250, waiter: "Nuwan",
  },
];

// ─── KOTs ─────────────────────────────────────────────────────────────────────

export const kots: KOT[] = [];

// ─── Invoices ─────────────────────────────────────────────────────────────────

export const invoices: Invoice[] = [
  {
    id: "inv001", orderId: "ord2", tableNumber: 4, type: "dine-in",
    items: [
      { menuItemId: "m7", name: "Lamprais",           qty: 2, price: 1250 },
      { menuItemId: "m3", name: "Papadam & Chutneys", qty: 1, price: 280  },
      { menuItemId: "m9", name: "Watalappan",         qty: 2, price: 420  },
    ],
    subtotal: 3620, tax: 543, discount: 0, total: 4163,
    paymentStatus: "paid", paymentMethod: "card",
    createdAt: "2026-04-06T17:45:00", paidAt: "2026-04-06T20:10:00",
    customerName: "Mr. Jayawardena",
  },
  {
    id: "inv002", orderId: "ord5b", type: "takeaway",
    items: [
      { menuItemId: "m8",  name: "Devilled Prawns",          qty: 1, price: 1650 },
      { menuItemId: "m11", name: "King Coconut (Thambili)",   qty: 1, price: 200  },
    ],
    subtotal: 1850, tax: 278, discount: 200, total: 1928,
    paymentStatus: "paid", paymentMethod: "cash",
    createdAt: "2026-04-06T16:30:00", paidAt: "2026-04-06T18:45:00",
    customerName: "Mrs. Wijesekara",
  },
  {
    id: "inv003", orderId: "ord1", tableNumber: 2, type: "dine-in",
    items: [
      { menuItemId: "m4",  name: "Rice & Curry",           qty: 2, price: 850 },
      { menuItemId: "m1",  name: "Isso Vadai",              qty: 1, price: 650 },
      { menuItemId: "m11", name: "King Coconut (Thambili)", qty: 2, price: 200 },
    ],
    subtotal: 2550, tax: 383, discount: 0, total: 2933,
    paymentStatus: "unpaid", createdAt: "2026-04-06T18:30:00",
    customerName: "Table 2",
  },
  {
    id: "inv004", orderId: "ord3", tableNumber: 7, type: "dine-in",
    items: [
      { menuItemId: "m5",  name: "Kottu Roti",   qty: 3, price: 950 },
      { menuItemId: "m2",  name: "Fish Cutlets", qty: 2, price: 450 },
      { menuItemId: "m12", name: "Ceylon Tea",   qty: 3, price: 150 },
    ],
    subtotal: 4200, tax: 630, discount: 0, total: 4830,
    paymentStatus: "unpaid", createdAt: "2026-04-06T19:00:00",
    customerName: "Table 7",
  },
];

// ─── Inventory ────────────────────────────────────────────────────────────────

export const inventoryItems: InventoryItem[] = [
  { id: "inv1",  name: "Chicken",         category: "Meat & Poultry", unit: "kg",     currentStock: 8.5, minStock: 12, costPerUnit: 750,  supplier: "Siyane Poultry Farms",    lastRestocked: "2026-04-04" },
  { id: "inv2",  name: "Basmati Rice",    category: "Dry Goods",      unit: "kg",     currentStock: 28,  minStock: 15, costPerUnit: 280,  supplier: "Maliban Distributors",    lastRestocked: "2026-04-01" },
  { id: "inv3",  name: "Fresh Prawns",    category: "Seafood",        unit: "kg",     currentStock: 3.5, minStock: 6,  costPerUnit: 1800, supplier: "Negombo Fish Market",     lastRestocked: "2026-04-05" },
  { id: "inv4",  name: "Tuna (Balaya)",   category: "Seafood",        unit: "kg",     currentStock: 6.2, minStock: 4,  costPerUnit: 1200, supplier: "Negombo Fish Market",     lastRestocked: "2026-04-05" },
  { id: "inv5",  name: "Coconut Milk",    category: "Dairy",          unit: "liters", currentStock: 14,  minStock: 8,  costPerUnit: 150,  supplier: "Ambewela Farm Products",  lastRestocked: "2026-04-03" },
  { id: "inv6",  name: "Kithul Jaggery",  category: "Dry Goods",      unit: "kg",     currentStock: 4.5, minStock: 3,  costPerUnit: 350,  supplier: "Kandy Spice Traders",     lastRestocked: "2026-03-28" },
  { id: "inv7",  name: "Buffalo Curd",    category: "Dairy",          unit: "kg",     currentStock: 1.5, minStock: 4,  costPerUnit: 280,  supplier: "Ambewela Farm Products",  lastRestocked: "2026-04-05" },
  { id: "inv8",  name: "Curry Powder",    category: "Spices",         unit: "kg",     currentStock: 5.5, minStock: 2,  costPerUnit: 450,  supplier: "Kandy Spice Traders",     lastRestocked: "2026-04-02" },
  { id: "inv9",  name: "Rice Flour",      category: "Dry Goods",      unit: "kg",     currentStock: 18,  minStock: 10, costPerUnit: 120,  supplier: "Maliban Distributors",    lastRestocked: "2026-04-06" },
  { id: "inv10", name: "Dhal (Lentils)",  category: "Dry Goods",      unit: "kg",     currentStock: 8,   minStock: 5,  costPerUnit: 220,  supplier: "Cargills Food City",      lastRestocked: "2026-04-01" },
  { id: "inv11", name: "King Coconuts",   category: "Beverages",      unit: "units",  currentStock: 48,  minStock: 30, costPerUnit: 80,   supplier: "Kurunegala Coconut Co.",  lastRestocked: "2026-04-06" },
  { id: "inv12", name: "Green Chillies",  category: "Produce",        unit: "kg",     currentStock: 3.5, minStock: 2,  costPerUnit: 380,  supplier: "Dambulla Dedicated ECA",  lastRestocked: "2026-04-06" },
];

// ─── Expenses ─────────────────────────────────────────────────────────────────

export const expenses: Expense[] = [
  { id: "exp1",  category: "Ingredients",  description: "Weekly chicken & meat purchase",   amount: 45000, date: "2026-04-04", paymentMethod: "card", paymentStatus: "paid", vendor: "Siyane Poultry Farms", source: "inventory", notes: "Synced from inventory purchase order" },
  { id: "exp2",  category: "Utilities",    description: "CEB electricity bill",             amount: 28000, date: "2026-04-01", paymentMethod: "bank transfer", paymentStatus: "unpaid", vendor: "Ceylon Electricity Board", source: "manual" },
  { id: "exp3",  category: "Ingredients",  description: "Dairy & produce restock",          amount: 15000, date: "2026-04-05", paymentMethod: "cash", paymentStatus: "paid", vendor: "Ambewela Farm Products", source: "inventory" },
  { id: "exp4",  category: "Maintenance",  description: "Kitchen equipment service",        amount: 18000, date: "2026-04-03", paymentMethod: "card", paymentStatus: "paid", vendor: "Kelvin Engineering", source: "manual" },
  { id: "exp5",  category: "Ingredients",  description: "Seafood order — Negombo",          amount: 32000, date: "2026-04-05", paymentMethod: "card", paymentStatus: "unpaid", vendor: "Negombo Fish Market", source: "inventory" },
  { id: "exp6",  category: "Marketing",    description: "Social media & flyer printing",    amount: 12000, date: "2026-04-02", paymentMethod: "card", paymentStatus: "paid", vendor: "Digital Lanka Agency", source: "manual" },
  { id: "exp7",  category: "Utilities",    description: "NWSDB water & gas bill",           amount: 16000, date: "2026-04-01", paymentMethod: "bank transfer", paymentStatus: "unpaid", vendor: "NWSDB", source: "manual" },
  { id: "exp8",  category: "Equipment",    description: "Commercial blender replacement",   amount: 15000, date: "2026-03-28", paymentMethod: "card", paymentStatus: "paid", vendor: "Singer Sri Lanka", source: "inventory" },
  { id: "exp9",  category: "Ingredients",  description: "Grocery & beverage restock",       amount: 38000, date: "2026-04-02", paymentMethod: "card", paymentStatus: "paid", vendor: "Cargills Food City", source: "inventory" },
  { id: "exp10", category: "Cleaning",     description: "Cleaning supplies & detergents",   amount: 8500,  date: "2026-07-20", paymentMethod: "cash", paymentStatus: "upcoming", vendor: "Clean Lanka Pvt Ltd", source: "manual" },
];

// ─── Employees ────────────────────────────────────────────────────────────────

export const employees: Employee[] = [
  { id: "e1",  name: "Priya Senanayake",    role: "Head Waiter",      department: "Front of House", salary: 55000, attendancePercent: 96, joinDate: "2023-01-15", phone: "+94 77 234 5678", status: "active",   daysWorked: 26, totalDays: 27 },
  { id: "e2",  name: "Nuwan Perera",        role: "Waiter",           department: "Front of House", salary: 42000, attendancePercent: 89, joinDate: "2023-06-01", phone: "+94 71 345 6789", status: "active",   daysWorked: 24, totalDays: 27 },
  { id: "e3",  name: "Kumari Fernando",     role: "Waiter",           department: "Front of House", salary: 42000, attendancePercent: 100, joinDate: "2024-02-10", phone: "+94 76 456 7890", status: "active",  daysWorked: 27, totalDays: 27 },
  { id: "e4",  name: "Roshan Silva",        role: "Cashier",          department: "Finance",        salary: 48000, attendancePercent: 93, joinDate: "2022-11-20", phone: "+94 77 567 8901", status: "active",   daysWorked: 25, totalDays: 27 },
  { id: "e5",  name: "Dilshan Rajapaksa",   role: "Head Chef",        department: "Kitchen",        salary: 95000, attendancePercent: 98, joinDate: "2021-03-05", phone: "+94 72 678 9012", status: "active",   daysWorked: 26, totalDays: 27 },
  { id: "e6",  name: "Chamari Jayawardena", role: "Sous Chef",        department: "Kitchen",        salary: 65000, attendancePercent: 92, joinDate: "2022-07-18", phone: "+94 75 789 0123", status: "active",   daysWorked: 25, totalDays: 27 },
  { id: "e7",  name: "Kasun Wijesinghe",    role: "Bartender",        department: "Bar",            salary: 50000, attendancePercent: 85, joinDate: "2023-09-12", phone: "+94 77 890 1234", status: "active",   daysWorked: 23, totalDays: 27 },
  { id: "e8",  name: "Malith Gunaratne",    role: "Delivery Rider",   department: "Delivery",       salary: 38000, attendancePercent: 78, joinDate: "2024-01-08", phone: "+94 71 901 2345", status: "active",   daysWorked: 21, totalDays: 27 },
  { id: "e9",  name: "Nishani Bandara",     role: "Accountant",       department: "Finance",        salary: 75000, attendancePercent: 100, joinDate: "2021-08-01", phone: "+94 72 012 3456", status: "active",  daysWorked: 27, totalDays: 27 },
  { id: "e10", name: "Tharaka Dias",        role: "Kitchen Helper",   department: "Kitchen",        salary: 32000, attendancePercent: 70, joinDate: "2025-01-15", phone: "+94 77 123 4567", status: "inactive", daysWorked: 19, totalDays: 27 },
];

// ─── Reservations ─────────────────────────────────────────────────────────────

export const reservations: Reservation[] = [
  { id: "r1", customerName: "Perera Family",              phone: "+94 77 201 2345", tableId: "t3",  tableNumber: 3,  date: "2026-04-06", time: "7:30 PM", guests: 4,  status: "confirmed", notes: "Birthday celebration",            email: "perera.family@gmail.com" },
  { id: "r2", customerName: "Nimal Wijesekara, Party of 2", phone: "+94 71 202 3456", tableId: "t8",  tableNumber: 8,  date: "2026-04-06", time: "8:00 PM", guests: 2,  status: "confirmed", email: "nimal.w@gmail.com" },
  { id: "r3", customerName: "Sampath Bank Ltd Event",     phone: "+94 72 203 4567", tableId: "t12", tableNumber: 12, date: "2026-04-06", time: "9:00 PM", guests: 10, status: "confirmed", notes: "Corporate team dinner",           email: "events@sampathbank.lk" },
  { id: "r4", customerName: "Malini Rathnayake",          phone: "+94 76 204 5678", date: "2026-04-07",                               time: "7:00 PM", guests: 3,  status: "pending",   email: "malini.r@gmail.com" },
  { id: "r5", customerName: "Rohan & Kanthi Seneviratne", phone: "+94 77 205 6789", date: "2026-04-07",                               time: "8:30 PM", guests: 6,  status: "confirmed", notes: "Wedding anniversary — need flowers", email: "rohan.s@gmail.com" },
  { id: "r6", customerName: "Dilrukshi Wickramasinghe",   phone: "+94 71 206 7890", tableId: "t1",  tableNumber: 1,  date: "2026-04-05", time: "7:00 PM", guests: 2,  status: "seated" },
  { id: "r7", customerName: "Asanka Weerasekara",         phone: "+94 75 207 8901", date: "2026-04-04",                               time: "8:00 PM", guests: 4,  status: "cancelled", notes: "Cancelled due to illness" },
];

// ─── Chart Data ───────────────────────────────────────────────────────────────

export const revenueData = [
  { day: "Mon", revenue: 85000,  orders: 34, dineIn: 54000,  takeaway: 19000, delivery: 12000 },
  { day: "Tue", revenue: 112000, orders: 42, dineIn: 72000,  takeaway: 25000, delivery: 15000 },
  { day: "Wed", revenue: 78000,  orders: 28, dineIn: 49000,  takeaway: 18000, delivery: 11000 },
  { day: "Thu", revenue: 135000, orders: 51, dineIn: 87000,  takeaway: 30000, delivery: 18000 },
  { day: "Fri", revenue: 168000, orders: 63, dineIn: 108000, takeaway: 38000, delivery: 22000 },
  { day: "Sat", revenue: 220000, orders: 78, dineIn: 142000, takeaway: 48000, delivery: 30000 },
  { day: "Sun", revenue: 155000, orders: 57, dineIn: 99000,  takeaway: 35000, delivery: 21000 },
];

export const categoryRevenue = [
  { name: "Mains",    value: 48 },
  { name: "Drinks",   value: 20 },
  { name: "Starters", value: 20 },
  { name: "Desserts", value: 12 },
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
  { category: "Ingredients", amount: 130000 },
  { category: "Utilities",   amount: 44000  },
  { category: "Maintenance", amount: 18000  },
  { category: "Marketing",   amount: 12000  },
  { category: "Equipment",   amount: 15000  },
  { category: "Cleaning",    amount: 8500   },
];

// ─── Loyalty & Membership ─────────────────────────────────────────────────────

export type LoyaltyTier = "bronze" | "silver" | "gold" | "platinum";

export interface LoyaltyMember {
  id: string;
  memberId: string; // BLF-XXXX
  name: string;
  phone: string;
  email?: string;
  joinDate: string;
  points: number;          // current redeemable points
  lifetimePoints: number;  // all-time earned
  tier: LoyaltyTier;
  visits: number;
  totalSpent: number;
  lastVisit?: string;
  notes?: string;
}

export interface LoyaltyTransaction {
  id: string;
  memberId: string;
  type: "earn" | "redeem" | "bonus" | "expire";
  points: number;
  description: string;
  date: string;
  orderId?: string;
  balanceAfter: number;
}

export interface LoyaltyReward {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  category: "discount" | "freeitem" | "upgrade" | "special";
  active: boolean;
  redemptions: number;
}

export const LOYALTY_TIERS: Record<LoyaltyTier, { label: string; minPts: number; maxPts: number | null; discount: number; color: string; bg: string }> = {
  bronze:   { label: "Bronze",   minPts: 0,     maxPts: 999,   discount: 0,  color: "#cd7f32", bg: "rgba(205,127,50,0.15)"  },
  silver:   { label: "Silver",   minPts: 1000,  maxPts: 4999,  discount: 5,  color: "#adb5bd", bg: "rgba(173,181,189,0.15)" },
  gold:     { label: "Gold",     minPts: 5000,  maxPts: 14999, discount: 10, color: "#ffd700", bg: "rgba(255,215,0,0.15)"   },
  platinum: { label: "Platinum", minPts: 15000, maxPts: null,  discount: 15, color: "#e5e4e2", bg: "rgba(229,228,226,0.15)" },
};

export const loyaltyMembers: LoyaltyMember[] = [
  { id: "lm1",  memberId: "BLF-0001", name: "Anura Perera",         phone: "+94 77 201 0001", email: "anura.p@gmail.com",      joinDate: "2024-01-12", points: 8420,  lifetimePoints: 18200, tier: "gold",     visits: 42, totalSpent: 182000, lastVisit: "2026-04-05" },
  { id: "lm2",  memberId: "BLF-0002", name: "Nadeesha Wijesekara",  phone: "+94 71 202 0002", email: "nadeesha.w@yahoo.com",   joinDate: "2024-02-20", points: 3150,  lifetimePoints: 6300,  tier: "silver",   visits: 28, totalSpent: 63000,  lastVisit: "2026-04-04" },
  { id: "lm3",  memberId: "BLF-0003", name: "Chaminda Fernando",    phone: "+94 76 203 0003",                                  joinDate: "2023-08-05", points: 22100, lifetimePoints: 42500, tier: "platinum", visits: 87, totalSpent: 425000, lastVisit: "2026-04-06" },
  { id: "lm4",  memberId: "BLF-0004", name: "Kumari Jayawardena",   phone: "+94 75 204 0004", email: "kumari.j@gmail.com",     joinDate: "2025-03-18", points: 480,   lifetimePoints: 480,   tier: "bronze",   visits: 6,  totalSpent: 4800,   lastVisit: "2026-03-30" },
  { id: "lm5",  memberId: "BLF-0005", name: "Rohan Bandara",        phone: "+94 72 205 0005", email: "rohan.b@slt.lk",         joinDate: "2023-11-10", points: 11200, lifetimePoints: 29800, tier: "platinum", visits: 65, totalSpent: 298000, lastVisit: "2026-04-05" },
  { id: "lm6",  memberId: "BLF-0006", name: "Dilrukshi Silva",      phone: "+94 77 206 0006",                                  joinDate: "2025-01-07", points: 1840,  lifetimePoints: 3600,  tier: "silver",   visits: 15, totalSpent: 36000,  lastVisit: "2026-04-02" },
  { id: "lm7",  memberId: "BLF-0007", name: "Malith Gunawardena",   phone: "+94 71 207 0007", email: "malith.g@gmail.com",     joinDate: "2024-07-22", points: 6380,  lifetimePoints: 9800,  tier: "gold",     visits: 31, totalSpent: 98000,  lastVisit: "2026-04-03" },
  { id: "lm8",  memberId: "BLF-0008", name: "Thilini Rathnayake",   phone: "+94 76 208 0008", email: "thilini.r@hotmail.com",  joinDate: "2025-06-14", points: 290,   lifetimePoints: 290,   tier: "bronze",   visits: 3,  totalSpent: 2900,   lastVisit: "2026-03-15" },
  { id: "lm9",  memberId: "BLF-0009", name: "Kasun Wickramasinghe", phone: "+94 75 209 0009",                                  joinDate: "2024-04-01", points: 2900,  lifetimePoints: 7200,  tier: "silver",   visits: 22, totalSpent: 72000,  lastVisit: "2026-04-01" },
  { id: "lm10", memberId: "BLF-0010", name: "Ayesha Farook",        phone: "+94 72 210 0010", email: "ayesha.f@gmail.com",     joinDate: "2023-05-29", points: 17500, lifetimePoints: 51000, tier: "platinum", visits: 102, totalSpent: 510000, lastVisit: "2026-04-06" },
];

export const loyaltyTransactions: LoyaltyTransaction[] = [
  { id: "lt1",  memberId: "lm1",  type: "earn",   points: 850,  description: "Dine-in – Table 4 · LKR 8,500",        date: "2026-04-05", orderId: "ord2",  balanceAfter: 8420  },
  { id: "lt2",  memberId: "lm3",  type: "redeem", points: -500, description: "Free Watalappan redeemed",              date: "2026-04-06", balanceAfter: 22100 },
  { id: "lt3",  memberId: "lm5",  type: "earn",   points: 1200, description: "Dine-in – Table 7 · LKR 12,000",       date: "2026-04-05", balanceAfter: 11200 },
  { id: "lt4",  memberId: "lm10", type: "bonus",  points: 1000, description: "Birthday bonus points",                 date: "2026-04-01", balanceAfter: 17500 },
  { id: "lt5",  memberId: "lm2",  type: "earn",   points: 420,  description: "Takeaway · LKR 4,200",                 date: "2026-04-04", balanceAfter: 3150  },
  { id: "lt6",  memberId: "lm7",  type: "earn",   points: 630,  description: "Dine-in – Table 2 · LKR 6,300",        date: "2026-04-03", balanceAfter: 6380  },
  { id: "lt7",  memberId: "lm3",  type: "earn",   points: 1450, description: "Dine-in – Private Room · LKR 14,500",  date: "2026-04-06", balanceAfter: 22600 },
  { id: "lt8",  memberId: "lm10", type: "redeem", points: -1000, description: "10% discount voucher redeemed",        date: "2026-04-06", balanceAfter: 16500 },
  { id: "lt9",  memberId: "lm6",  type: "earn",   points: 380,  description: "Takeaway · LKR 3,800",                 date: "2026-04-02", balanceAfter: 1840  },
  { id: "lt10", memberId: "lm1",  type: "earn",   points: 1100, description: "Dine-in – Table 5 · LKR 11,000",       date: "2026-03-28", balanceAfter: 7570  },
];

export const loyaltyRewards: LoyaltyReward[] = [
  { id: "rw1", name: "Free Ceylon Tea",       description: "Redeem for one free Ceylon Tea",              pointsCost: 150,  category: "freeitem", active: true,  redemptions: 84  },
  { id: "rw2", name: "Free Watalappan",       description: "Redeem for one free Watalappan dessert",       pointsCost: 500,  category: "freeitem", active: true,  redemptions: 61  },
  { id: "rw3", name: "5% Discount Voucher",   description: "5% off entire bill on next visit",            pointsCost: 800,  category: "discount", active: true,  redemptions: 132 },
  { id: "rw4", name: "Free King Coconut",     description: "One complimentary Thambili",                  pointsCost: 250,  category: "freeitem", active: true,  redemptions: 47  },
  { id: "rw5", name: "10% Discount Voucher",  description: "10% off entire bill on next visit",           pointsCost: 1500, category: "discount", active: true,  redemptions: 58  },
  { id: "rw6", name: "Complimentary Starter", description: "Free starter of choice (up to LKR 700)",     pointsCost: 700,  category: "freeitem", active: true,  redemptions: 29  },
  { id: "rw7", name: "Birthday Meal Upgrade", description: "Complimentary dessert on birthday month",    pointsCost: 0,    category: "upgrade",  active: true,  redemptions: 18  },
  { id: "rw8", name: "Chef's Table Experience", description: "Exclusive 4-course tasting menu for 2",   pointsCost: 8000, category: "special",  active: true,  redemptions: 5   },
];