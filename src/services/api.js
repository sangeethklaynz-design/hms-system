// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Generic fetch wrapper for API calls (fallback for auth and health checks)
 */
async function apiCall(endpoint, options = {}) {
  const { method = 'GET', body, headers = {} } = options;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  const token = localStorage.getItem('billify_token');
  if (token) {
    defaultHeaders.Authorization = `Bearer ${token}`;
  }

  const config = {
    method,
    headers: defaultHeaders,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const text = await response.text();
    const data = text ? JSON.parse(text) : {};

    if (!response.ok) {
      throw {
        status: response.status,
        message: data.message || `HTTP ${response.status}`,
        data,
      };
    }

    return data;
  } catch (error) {
    if (error.message === 'Failed to fetch') {
      throw {
        status: 0,
        message: `Cannot connect to API. Make sure the backend is running at ${API_BASE_URL}`,
      };
    }
    throw error;
  }
}

// ─── INITIAL MOCK DATA ──────────────────────────────────────────────────────────

const initialMenu = [
  {
    id: 1,
    name: "Rice & Curry",
    category: "mains",
    price: 850,
    image_url: "https://images.unsplash.com/photo-1743674453123-93356ade2891?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Steamed red rice with chicken curry, dhal, pol sambol & three vegetables",
    is_available: true,
    popular: true,
    MenuIngredients: [
      { inventory_item_id: 1, quantity_required: 0.2, InventoryItem: { name: "Chicken", measurement_unit: "kg" } },
      { inventory_item_id: 2, quantity_required: 0.15, InventoryItem: { name: "Basmati Rice", measurement_unit: "kg" } }
    ]
  },
  {
    id: 2,
    name: "Isso Vadai",
    category: "starters",
    price: 650,
    image_url: "https://images.unsplash.com/photo-1668236499396-a62d2d1cb0cf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Crispy lentil fritters topped with fresh prawn & green chilli",
    is_available: true,
    popular: true,
    MenuIngredients: [
      { inventory_item_id: 3, quantity_required: 0.1, InventoryItem: { name: "Fresh Prawns", measurement_unit: "kg" } }
    ]
  },
  {
    id: 3,
    name: "Watalappan",
    category: "desserts",
    price: 420,
    image_url: "https://images.unsplash.com/photo-1772469625117-412cb49042e6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Sri Lankan coconut custard steamed with kithul jaggery, cardamom & cashews",
    is_available: true,
    popular: true,
    MenuIngredients: [
      { inventory_item_id: 6, quantity_required: 0.05, InventoryItem: { name: "Kithul Jaggery", measurement_unit: "kg" } }
    ]
  },
  {
    id: 4,
    name: "King Coconut (Thambili)",
    category: "drinks",
    price: 200,
    image_url: "https://images.unsplash.com/photo-1743947063655-30e3b4e07db7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400",
    description: "Fresh orange king coconut served chilled — naturally sweet & hydrating",
    is_available: true,
    popular: true,
    MenuIngredients: [
      { inventory_item_id: 11, quantity_required: 1, InventoryItem: { name: "King Coconuts", measurement_unit: "units" } }
    ]
  }
];

const initialInventory = [
  { id: 1, name: "Chicken", category: "Meat & Poultry", department: "Kitchen", measurement_unit: "kg", current_stock: 8.5, min_stock: 12, cost_per_unit: 750, selling_price: 900, supplier: "Siyane Poultry Farms", location: "Freezer A", expiry_date: "2026-05-20", notes: "Keep frozen", last_restocked: "2026-04-04" },
  { id: 2, name: "Basmati Rice", category: "Dry Goods", department: "Kitchen", measurement_unit: "kg", current_stock: 28.0, min_stock: 15, cost_per_unit: 280, selling_price: 350, supplier: "Maliban Distributors", location: "Pantry B", expiry_date: "2026-10-12", notes: "Store in cool dry place", last_restocked: "2026-04-01" },
  { id: 3, name: "Fresh Prawns", category: "Seafood", department: "Kitchen", measurement_unit: "kg", current_stock: 3.5, min_stock: 6, cost_per_unit: 1800, selling_price: 2200, supplier: "Negombo Fish Market", location: "Freezer B", expiry_date: "2026-04-10", notes: "Use within 5 days", last_restocked: "2026-04-05" },
  { id: 6, name: "Kithul Jaggery", category: "Dry Goods", department: "Kitchen", measurement_unit: "kg", current_stock: 4.5, min_stock: 3, cost_per_unit: 350, selling_price: 450, supplier: "Kandy Spice Traders", location: "Pantry A", expiry_date: "2026-08-30", notes: "", last_restocked: "2026-03-28" },
  { id: 11, name: "King Coconuts", category: "Beverages", department: "Bar", measurement_unit: "units", current_stock: 48, min_stock: 30, cost_per_unit: 80, selling_price: 200, supplier: "Kurunegala Coconut Co.", location: "Bar Display", expiry_date: "2026-04-15", notes: "", last_restocked: "2026-04-06" }
];

const initialEmployees = [
  { id: 1, name: "Priya Senanayake", email: "priya@billify.com", phone: "+94 77 234 5678", salary: 55000, salary_type: "monthly", salary_advance: 0, department: "service", role: "Head Waiter", hire_date: "2023-01-15", status: "Active", attendance_percentage: 96 },
  { id: 2, name: "Nuwan Perera", email: "nuwan@billify.com", phone: "+94 71 345 6789", salary: 42000, salary_type: "monthly", salary_advance: 0, department: "service", role: "Waiter", hire_date: "2023-06-01", status: "Active", attendance_percentage: 89 },
  { id: 3, name: "Kumari Fernando", email: "kumari@billify.com", phone: "+94 76 456 7890", salary: 42000, salary_type: "monthly", salary_advance: 0, department: "service", role: "Waiter", hire_date: "2024-02-10", status: "Active", attendance_percentage: 100 }
];

const initialTables = [
  { id: 1, table_number: 1, capacity: 2, status: "Available", section: "Main Hall", Orders: [], Reservations: [] },
  { id: 2, table_number: 2, capacity: 4, status: "Occupied", section: "Main Hall", Orders: [{ id: "ord1", status: "Preparing" }], Reservations: [] },
  { id: 3, table_number: 3, capacity: 4, status: "Reserved", section: "Main Hall", Orders: [], Reservations: [{ customer_name: "Perera Family", reservation_time: "7:30 PM" }] },
  { id: 4, table_number: 4, capacity: 6, status: "Occupied", section: "Main Hall", Orders: [{ id: "ord2", status: "Completed" }], Reservations: [] }
];

const initialOrders = [
  {
    id: "ord1",
    order_type: "Dine in",
    table_id: 2,
    customer_name: null,
    cashier_name: "Priya",
    status: "Preparing",
    createdAt: "2026-04-06T18:30:00",
    total_amount: 2550,
    special_notes: "",
    Table: { table_number: 2 },
    MenuItems: [
      { id: 1, name: "Rice & Curry", price: 850, OrderItem: { quantity: 2, customizations: "" } },
      { id: 2, name: "Isso Vadai", price: 650, OrderItem: { quantity: 1, customizations: "" } },
      { id: 4, name: "King Coconut (Thambili)", price: 200, OrderItem: { quantity: 2, customizations: "" } }
    ]
  },
  {
    id: "ord2",
    order_type: "Dine in",
    table_id: 4,
    customer_name: null,
    cashier_name: "Nuwan",
    status: "Completed",
    createdAt: "2026-04-06T17:45:00",
    total_amount: 3620,
    special_notes: "",
    Table: { table_number: 4 },
    MenuItems: [
      { id: 3, name: "Watalappan", price: 420, OrderItem: { quantity: 2, customizations: "" } }
    ]
  }
];

const initialReservations = [
  { id: 1, customer_name: "Perera Family", phone: "+94 77 201 2345", email: "perera.family@gmail.com", preferred_table: 3, Table: { table_number: 3 }, reservation_date: "2026-04-06", reservation_time: "7:30 PM", guests: 4, status: "Confirmed", special_notes: "Birthday celebration" }
];

const initialInvoices = [
  {
    invoice_number: "inv001",
    status: "Paid",
    payment_method: "Card",
    total_paid: 3620,
    createdAt: "2026-04-06T17:45:00",
    updatedAt: "2026-04-06T20:10:00",
    Order: {
      id: "ord2",
      order_type: "Dine in",
      customer_name: "Mr. Jayawardena",
      total_amount: 3620,
      Table: { table_number: 4 }
    }
  }
];

const initialOutstandingBills = [
  { order_id: "ord1", table_number: 2, amount: 2550, date: "2026-04-06T18:30:00", customer_name: "Table 2" }
];

const initialSuppliers = [
  { id: 1, name: "Siyane Poultry Farms", contact_person: "Anura Kumara", phone: "+94 77 111 2222", balance: 12500 },
  { id: 2, name: "Negombo Fish Market", contact_person: "Nimal Silva", phone: "+94 77 333 4444", balance: 8400 }
];

const initialPurchaseOrders = [
  {
    id: 1,
    po_number: "PO-2026-001",
    supplier_id: 1,
    Supplier: { name: "Siyane Poultry Farms" },
    total_amount: 45000,
    paid_amount: 45000,
    status: "Received",
    payment_terms: "Net 30",
    payment_status: "Paid",
    delivery_date: "2026-04-05",
    received_by: "Dilshan Rajapaksa",
    notes: "Weekly poultry restock — freezer A",
    createdAt: "2026-04-04T10:00:00",
    items: [
      { id: 1, name: "Chicken (whole)", quantity: 40, unit: "kg", unit_price: 750, subtotal: 30000 },
      { id: 2, name: "Chicken (boneless)", quantity: 20, unit: "kg", unit_price: 750, subtotal: 15000 },
    ],
  },
  {
    id: 2,
    po_number: "PO-2026-002",
    supplier_id: 2,
    Supplier: { name: "Negombo Fish Market" },
    total_amount: 32000,
    paid_amount: 23600,
    status: "Received",
    payment_terms: "Net 15",
    payment_status: "Partial",
    delivery_date: "2026-04-06",
    received_by: "Chamari Jayawardena",
    notes: "Fresh catch — use within 5 days",
    createdAt: "2026-04-05T12:00:00",
    items: [
      { id: 1, name: "Fresh Prawns", quantity: 12, unit: "kg", unit_price: 1800, subtotal: 21600 },
      { id: 2, name: "Tuna (Balaya)", quantity: 8, unit: "kg", unit_price: 1300, subtotal: 10400 },
    ],
  },
  {
    id: 3,
    po_number: "PO-2026-003",
    supplier_id: 1,
    Supplier: { name: "Siyane Poultry Farms" },
    total_amount: 28500,
    paid_amount: 0,
    status: "Pending",
    payment_terms: "Net 30",
    payment_status: "Unpaid",
    delivery_date: "2026-07-18",
    received_by: "",
    notes: "Standing order — confirm delivery slot",
    createdAt: "2026-07-16T09:30:00",
    items: [
      { id: 1, name: "Chicken (whole)", quantity: 25, unit: "kg", unit_price: 750, subtotal: 18750 },
      { id: 2, name: "Eggs (tray)", quantity: 30, unit: "trays", unit_price: 325, subtotal: 9750 },
    ],
  },
  {
    id: 4,
    po_number: "PO-2026-004",
    supplier_id: 2,
    Supplier: { name: "Negombo Fish Market" },
    total_amount: 18500,
    paid_amount: 18500,
    status: "Received",
    payment_terms: "Cash on delivery",
    payment_status: "Paid",
    delivery_date: "2026-03-28",
    received_by: "Dilshan Rajapaksa",
    notes: "Weekend seafood special menu prep",
    createdAt: "2026-03-27T14:00:00",
    items: [
      { id: 1, name: "Crab (lagoon)", quantity: 10, unit: "kg", unit_price: 950, subtotal: 9500 },
      { id: 2, name: "Cuttlefish", quantity: 6, unit: "kg", unit_price: 1500, subtotal: 9000 },
    ],
  },
  {
    id: 5,
    po_number: "PO-2026-005",
    supplier_id: 1,
    Supplier: { name: "Siyane Poultry Farms" },
    total_amount: 52000,
    paid_amount: 52000,
    status: "Received",
    payment_terms: "Net 30",
    payment_status: "Paid",
    delivery_date: "2026-03-15",
    received_by: "Chamari Jayawardena",
    notes: "Bulk order for banquet event",
    createdAt: "2026-03-14T08:00:00",
    items: [
      { id: 1, name: "Chicken (whole)", quantity: 50, unit: "kg", unit_price: 750, subtotal: 37500 },
      { id: 2, name: "Chicken (boneless)", quantity: 20, unit: "kg", unit_price: 725, subtotal: 14500 },
    ],
  },
];

// ─── STATE PERSISTENCE ──────────────────────────────────────────────────────────

const STORAGE_KEY = 'rms_in_memory_state';

const defaultState = {
  menu: initialMenu,
  inventory: initialInventory,
  employees: initialEmployees,
  tables: initialTables,
  orders: initialOrders,
  reservations: initialReservations,
  invoices: initialInvoices,
  outstandingBills: initialOutstandingBills,
  suppliers: initialSuppliers,
  purchaseOrders: initialPurchaseOrders,
  shifts: [],
  currentShift: null,
  terminals: [
    { id: 1, name: "Main Terminal" },
    { id: 2, name: "Bar Terminal" }
  ]
};

let inMemoryState = defaultState;
try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    inMemoryState = JSON.parse(stored);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultState));
  }
} catch (e) {
  console.warn("localStorage not available, running in memory only:", e);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryState));
  } catch (e) {
    // ignore
  }
}

// ─── MOCKED API ENDPOINTS ───────────────────────────────────────────────────────

/**
 * Authentication endpoints
 */
export const authAPI = {
  login: async (email, password) => {
    const rmsAccounts = {
      "admin@billify.com":      { role: "Admin",      name: "Admin User", password: "admin123" },
      "cashier@billify.com":    { role: "Cashier",    name: "Nuwan Perera", password: "cashier123" },
      "waiter@billify.com":     { role: "Waiter",     name: "Kumari Silva", password: "waiter123" },
      "chef@billify.com":       { role: "Chef",       name: "Tharaka Fernando", password: "kitchen123" },
      "accountant@billify.com": { role: "Accountant", name: "Nishani Perera", password: "accounts123" },
    };
    const acc = rmsAccounts[email.toLowerCase()];
    if (acc && password === acc.password) {
      const payload = { id: acc.role.toLowerCase() + "_id", role: acc.role, exp: Math.floor(Date.now() / 1000) + 8 * 3600 };
      const token = "header." + btoa(JSON.stringify(payload)) + ".signature";
      return { success: true, token, user: { name: acc.name, role: acc.role, permissions: [] } };
    }
    throw { status: 401, message: "Invalid credentials" };
  },

  registerAdmin: async (data) => ({ success: true }),
  registerStaff: async (data) => ({ success: true }),
};

/**
 * Orders endpoints
 */
export const ordersAPI = {
  getAll: async () => ({ success: true, data: inMemoryState.orders }),
  
  create: async (orderData) => {
    const orderId = `ord${Date.now()}`;
    const table = inMemoryState.tables.find(t => t.id === orderData.table_id || t.table_number === orderData.table_id);
    
    const dbItems = orderData.items.map(item => {
      const menu = inMemoryState.menu.find(m => String(m.id).replace(/^m/, '') === String(item.menu_item_id));
      return {
        id: menu ? menu.id : item.menu_item_id,
        name: menu ? menu.name : 'Unknown Item',
        price: menu ? menu.price : 0,
        OrderItem: {
          quantity: item.quantity,
          customizations: item.customizations
        }
      };
    });
    
    const total_amount = dbItems.reduce((sum, item) => sum + item.price * item.OrderItem.quantity, 0);
    
    const newOrder = {
      id: orderId,
      order_type: orderData.order_type,
      table_id: orderData.table_id,
      customer_name: orderData.customer_name,
      cashier_name: orderData.cashier_name || 'Staff',
      status: 'Pending',
      createdAt: new Date().toISOString(),
      total_amount,
      special_notes: orderData.special_notes || '',
      Table: table ? { table_number: table.table_number } : undefined,
      MenuItems: dbItems
    };
    
    inMemoryState.orders.push(newOrder);
    
    inMemoryState.outstandingBills.push({
      order_id: orderId,
      table_number: table ? table.table_number : 'N/A',
      amount: total_amount,
      date: newOrder.createdAt,
      customer_name: orderData.customer_name || (table ? `Table ${table.table_number}` : 'Customer')
    });
    
    if (orderData.order_type === 'Dine in' && table) {
      table.status = 'Occupied';
      table.Orders = [{ id: orderId, status: 'Pending' }];
    }
    
    saveState();
    return { success: true, orderId };
  },

  delete: async (orderId) => {
    inMemoryState.orders = inMemoryState.orders.filter(o => String(o.id) !== String(orderId));
    inMemoryState.outstandingBills = inMemoryState.outstandingBills.filter(b => String(b.order_id) !== String(orderId));
    saveState();
    return { success: true };
  },

  update: async (orderId, orderData) => {
    const order = inMemoryState.orders.find(o => String(o.id) === String(orderId));
    if (!order) return { success: false, message: 'Order not found' };

    const table = orderData.table_id
      ? inMemoryState.tables.find(t => t.id === orderData.table_id || t.table_number === orderData.table_id)
      : null;

    const dbItems = orderData.items.map(item => {
      const menu = inMemoryState.menu.find(m => String(m.id).replace(/^m/, '') === String(item.menu_item_id));
      return {
        id: menu ? menu.id : item.menu_item_id,
        name: menu ? menu.name : 'Unknown Item',
        price: menu ? menu.price : 0,
        OrderItem: {
          quantity: item.quantity,
          customizations: item.customizations,
        },
      };
    });

    const total_amount = dbItems.reduce((sum, item) => sum + item.price * item.OrderItem.quantity, 0);

    order.order_type = orderData.order_type;
    order.table_id = orderData.table_id;
    order.customer_name = orderData.customer_name;
    order.cashier_name = orderData.cashier_name || order.cashier_name;
    order.special_notes = orderData.special_notes || '';
    order.MenuItems = dbItems;
    order.total_amount = total_amount;
    order.Table = table ? { table_number: table.table_number } : undefined;

    const bill = inMemoryState.outstandingBills.find(b => String(b.order_id) === String(orderId));
    if (bill) {
      bill.amount = total_amount;
      bill.table_number = table ? table.table_number : bill.table_number;
      bill.customer_name = orderData.customer_name || bill.customer_name;
    }

    saveState();
    return { success: true };
  },
};

/**
 * Kitchen KOT endpoints
 */
export const kitchenAPI = {
  getKOTs: async () => ({ success: true, data: inMemoryState.orders }),
  
  updateKOTStatus: async (orderId, action) => {
    const order = inMemoryState.orders.find(o => String(o.id) === String(orderId));
    if (order) {
      if (action === 'start_cooking') {
        order.status = 'Preparing';
      } else if (action === 'mark_ready') {
        order.status = 'Ready';
      }
      saveState();
    }
    return { success: true };
  },
};

/**
 * Tables endpoints
 */
export const tablesAPI = {
  getAll: async () => ({ success: true, data: inMemoryState.tables }),

  create: async (tableData) => {
    const newTable = {
      id: inMemoryState.tables.length + 1,
      table_number: Number(tableData.table_number),
      capacity: Number(tableData.capacity),
      status: 'Available',
      section: tableData.section || 'Main Hall',
      Orders: [],
      Reservations: []
    };
    inMemoryState.tables.push(newTable);
    saveState();
    return { success: true, data: newTable };
  },

  updateStatus: async (tableId, status) => {
    const table = inMemoryState.tables.find(t => String(t.id) === String(tableId));
    if (table) {
      table.status = status;
      saveState();
    }
    return { success: true };
  },
};

/**
 * Reservations endpoints
 */
export const reservationsAPI = {
  getAll: async () => {
    const total = inMemoryState.reservations.length;
    const confirmed = inMemoryState.reservations.filter(r => r.status.toLowerCase() === 'confirmed').length;
    const pending = inMemoryState.reservations.filter(r => r.status.toLowerCase() === 'pending').length;
    const seated = inMemoryState.reservations.filter(r => r.status.toLowerCase() === 'seated').length;
    
    return {
      success: true,
      data: inMemoryState.reservations,
      kpis: { total, confirmed, pending, seated }
    };
  },

  create: async (reservationData) => {
    const table = inMemoryState.tables.find(t => String(t.id) === String(reservationData.preferred_table));
    const newRes = {
      id: inMemoryState.reservations.length + 1,
      customer_name: reservationData.customer_name,
      phone: reservationData.phone,
      email: reservationData.email,
      preferred_table: reservationData.preferred_table,
      Table: table ? { table_number: table.table_number } : undefined,
      reservation_date: reservationData.reservation_date,
      reservation_time: reservationData.reservation_time,
      guests: Number(reservationData.guests),
      status: reservationData.status || 'Pending',
      special_notes: reservationData.special_notes || ''
    };
    inMemoryState.reservations.push(newRes);
    saveState();
    return { success: true, data: newRes };
  },

  update: async (reservationId, reservationData) => {
    const index = inMemoryState.reservations.findIndex(r => String(r.id) === String(reservationId));
    if (index > -1) {
      const table = inMemoryState.tables.find(t => String(t.id) === String(reservationData.preferred_table));
      inMemoryState.reservations[index] = {
        ...inMemoryState.reservations[index],
        ...reservationData,
        Table: table ? { table_number: table.table_number } : inMemoryState.reservations[index].Table
      };
      saveState();
      return { success: true, data: inMemoryState.reservations[index] };
    }
    throw { status: 404, message: "Reservation not found" };
  },

  delete: async (reservationId) => {
    inMemoryState.reservations = inMemoryState.reservations.filter(r => String(r.id) !== String(reservationId));
    saveState();
    return { success: true };
  },
};

/**
 * Sales endpoints
 */
export const salesAPI = {
  getDashboard: async () => ({
    success: true,
    invoices: inMemoryState.invoices,
    outstandingBills: inMemoryState.outstandingBills
  }),

  processPayment: async (orderId, paymentMethod) => {
    const order = inMemoryState.orders.find(o => String(o.id) === String(orderId));
    if (order) {
      order.status = 'Completed';
    }
    const billIndex = inMemoryState.outstandingBills.findIndex(b => String(b.order_id) === String(orderId));
    if (billIndex > -1) {
      const bill = inMemoryState.outstandingBills[billIndex];
      inMemoryState.outstandingBills.splice(billIndex, 1);
      inMemoryState.invoices.push({
        invoice_number: `inv${Date.now().toString().slice(-4)}`,
        status: "Paid",
        payment_method: paymentMethod,
        total_paid: bill.amount,
        createdAt: bill.date,
        updatedAt: new Date().toISOString(),
        Order: order ? {
          id: order.id,
          order_type: order.order_type,
          customer_name: order.customer_name,
          total_amount: order.total_amount,
          Table: order.Table
        } : {
          id: bill.order_id,
          order_type: bill.table_number !== 'N/A' ? "Dine in" : "Take away",
          customer_name: bill.customer_name,
          total_amount: bill.amount
        }
      });
    }
    saveState();
    return { success: true };
  },
};

/**
 * Menu endpoints
 */
export const menuAPI = {
  getAll: async () => ({ success: true, data: inMemoryState.menu }),

  create: async (menuData) => {
    const newItem = {
      id: inMemoryState.menu.length + 1,
      name: menuData.name,
      category: menuData.category,
      price: Number(menuData.price),
      image_url: menuData.image_url || menuData.image_path || "",
      description: menuData.description,
      is_available: menuData.is_available ?? true,
      popular: menuData.popular ?? false,
      MenuIngredients: (menuData.ingredients || []).map(ing => ({
        inventory_item_id: ing.inventory_item_id,
        quantity_required: ing.quantity_required,
        InventoryItem: inMemoryState.inventory.find(inv => String(inv.id) === String(ing.inventory_item_id))
      }))
    };
    inMemoryState.menu.push(newItem);
    saveState();
    return { success: true, data: newItem };
  },

  update: async (menuItemId, menuData) => {
    const index = inMemoryState.menu.findIndex(m => String(m.id) === String(menuItemId));
    if (index > -1) {
      inMemoryState.menu[index] = {
        ...inMemoryState.menu[index],
        ...menuData,
        price: Number(menuData.price),
        MenuIngredients: (menuData.ingredients || []).map(ing => ({
          inventory_item_id: ing.inventory_item_id,
          quantity_required: ing.quantity_required,
          InventoryItem: inMemoryState.inventory.find(inv => String(inv.id) === String(ing.inventory_item_id))
        }))
      };
      saveState();
      return { success: true, data: inMemoryState.menu[index] };
    }
    throw { status: 404, message: "Menu item not found" };
  },

  toggleAvailability: async (menuItemId) => {
    const item = inMemoryState.menu.find(m => String(m.id) === String(menuItemId));
    if (item) {
      item.is_available = !item.is_available;
      saveState();
    }
    return { success: true };
  },

  delete: async (menuItemId) => {
    inMemoryState.menu = inMemoryState.menu.filter(m => String(m.id) !== String(menuItemId));
    saveState();
    return { success: true };
  },
};

/**
 * Inventory endpoints
 */
export const inventoryAPI = {
  getAll: async () => ({ success: true, data: inMemoryState.inventory }),

  create: async (inventoryData) => {
    const newItem = {
      id: inMemoryState.inventory.length + 1,
      name: inventoryData.name,
      category: inventoryData.category,
      department: inventoryData.department || 'Kitchen',
      measurement_unit: inventoryData.measurement_unit || 'kg',
      current_stock: Number(inventoryData.current_stock || 0),
      min_stock: Number(inventoryData.min_stock || 0),
      cost_per_unit: Number(inventoryData.cost_per_unit || 0),
      selling_price: Number(inventoryData.selling_price || 0),
      supplier: inventoryData.supplier || '',
      location: inventoryData.location || '',
      expiry_date: inventoryData.expiry_date || null,
      notes: inventoryData.notes || '',
      last_restocked: new Date().toISOString().split('T')[0]
    };
    inMemoryState.inventory.push(newItem);
    saveState();
    return { success: true, data: newItem };
  },

  update: async (itemId, inventoryData) => {
    const index = inMemoryState.inventory.findIndex(inv => String(inv.id) === String(itemId));
    if (index > -1) {
      inMemoryState.inventory[index] = {
        ...inMemoryState.inventory[index],
        ...inventoryData,
        current_stock: Number(inventoryData.current_stock ?? inMemoryState.inventory[index].current_stock),
        min_stock: Number(inventoryData.min_stock ?? inMemoryState.inventory[index].min_stock),
        cost_per_unit: Number(inventoryData.cost_per_unit ?? inMemoryState.inventory[index].cost_per_unit),
        selling_price: Number(inventoryData.selling_price ?? inMemoryState.inventory[index].selling_price),
      };
      saveState();
      return { success: true, data: inMemoryState.inventory[index] };
    }
    throw { status: 404, message: "Inventory item not found" };
  },

  restock: async (itemId, quantity) => {
    const item = inMemoryState.inventory.find(inv => String(inv.id) === String(itemId));
    if (item) {
      item.current_stock = (item.current_stock || 0) + Number(quantity);
      item.last_restocked = new Date().toISOString().split('T')[0];
      saveState();
    }
    return { success: true };
  },

  delete: async (itemId) => {
    inMemoryState.inventory = inMemoryState.inventory.filter(inv => String(inv.id) !== String(itemId));
    saveState();
    return { success: true };
  },
};

/**
 * Employees endpoints
 */
export const employeesAPI = {
  getAll: async () => ({ success: true, data: inMemoryState.employees }),

  create: async (employeeData) => {
    const newEmp = {
      id: inMemoryState.employees.length + 1,
      name: employeeData.name,
      email: employeeData.email,
      phone: employeeData.phone,
      salary: Number(employeeData.salary || 0),
      salary_type: employeeData.salary_type || 'monthly',
      salary_advance: Number(employeeData.salary_advance || 0),
      department: employeeData.department,
      role: employeeData.role,
      hire_date: employeeData.hire_date || new Date().toISOString().split('T')[0],
      status: employeeData.status || 'Active',
      attendance_percentage: 100
    };
    inMemoryState.employees.push(newEmp);
    saveState();
    return { success: true, data: newEmp };
  },

  update: async (employeeId, employeeData) => {
    const index = inMemoryState.employees.findIndex(emp => String(emp.id) === String(employeeId));
    if (index > -1) {
      inMemoryState.employees[index] = {
        ...inMemoryState.employees[index],
        ...employeeData,
        salary: Number(employeeData.salary ?? inMemoryState.employees[index].salary),
        salary_advance: Number(employeeData.salary_advance ?? inMemoryState.employees[index].salary_advance),
      };
      saveState();
      return { success: true, data: inMemoryState.employees[index] };
    }
    throw { status: 404, message: "Employee not found" };
  },

  markAttendance: async (employeeId) => {
    const emp = inMemoryState.employees.find(emp => String(emp.id) === String(employeeId));
    if (emp) {
      emp.attendance_percentage = Math.min(100, (emp.attendance_percentage || 0) + 1);
      saveState();
    }
    return { success: true };
  },

  delete: async (employeeId) => {
    inMemoryState.employees = inMemoryState.employees.filter(emp => String(emp.id) !== String(employeeId));
    saveState();
    return { success: true };
  },
};

/**
 * POS Shift Management
 */
export const posAPI = {
  getTerminals: async () => ({ success: true, data: inMemoryState.terminals }),
  createTerminal: async (data) => {
    const newTerminal = { id: inMemoryState.terminals.length + 1, name: data.name };
    inMemoryState.terminals.push(newTerminal);
    saveState();
    return { success: true, data: newTerminal };
  },
  getShifts: async () => ({ success: true, data: inMemoryState.shifts }),
  getCurrentShift: async () => ({ success: true, data: inMemoryState.currentShift }),
  openShift: async (data) => {
    const newShift = {
      id: inMemoryState.shifts.length + 1,
      terminal_id: data.terminal_id,
      starting_cash: Number(data.starting_cash || 0),
      status: 'Open',
      openedAt: new Date().toISOString()
    };
    inMemoryState.currentShift = newShift;
    inMemoryState.shifts.push(newShift);
    saveState();
    return { success: true, data: newShift };
  },
  closeShift: async (data) => {
    if (inMemoryState.currentShift) {
      inMemoryState.currentShift.status = 'Closed';
      inMemoryState.currentShift.ending_cash = Number(data.ending_cash || 0);
      inMemoryState.currentShift.closedAt = new Date().toISOString();
      inMemoryState.currentShift = null;
    }
    saveState();
    return { success: true };
  },
};

/**
 * Supplier & Purchasing Management
 */
export const suppliersAPI = {
  getSuppliers: async () => ({ success: true, data: inMemoryState.suppliers }),
  createSupplier: async (data) => {
    const newSupplier = {
      id: inMemoryState.suppliers.length + 1,
      name: data.name,
      contact_person: data.contact_person,
      phone: data.phone,
      balance: Number(data.balance || 0)
    };
    inMemoryState.suppliers.push(newSupplier);
    saveState();
    return { success: true, data: newSupplier };
  },
  getPurchaseOrders: async () => ({ success: true, data: inMemoryState.purchaseOrders }),
  getPurchaseHistoryBySupplier: async (supplierId) => {
    const supplier = inMemoryState.suppliers.find((s) => String(s.id) === String(supplierId));
    const history = inMemoryState.purchaseOrders.filter(
      (po) =>
        String(po.supplier_id) === String(supplierId) ||
        (supplier && po.Supplier?.name === supplier.name)
    );
    return { success: true, data: history.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) };
  },
  createPurchaseOrder: async (data) => {
    const supplier = inMemoryState.suppliers.find(s => s.id === data.supplier_id);
    const newPO = {
      id: inMemoryState.purchaseOrders.length + 1,
      po_number: `PO-2026-00${inMemoryState.purchaseOrders.length + 1}`,
      supplier_id: data.supplier_id,
      Supplier: { name: supplier ? supplier.name : "Unknown Supplier" },
      total_amount: Number(data.total_amount || 0),
      paid_amount: 0,
      status: "Pending",
      payment_terms: data.payment_terms || "Net 30",
      payment_status: "Unpaid",
      delivery_date: data.delivery_date || null,
      received_by: "",
      notes: data.notes || "",
      items: data.items || [],
      createdAt: new Date().toISOString()
    };
    inMemoryState.purchaseOrders.push(newPO);
    saveState();
    return { success: true, data: newPO };
  },
  updatePOStatus: async (id, status) => {
    const po = inMemoryState.purchaseOrders.find(p => String(p.id) === String(id));
    if (po) {
      po.status = status;
      saveState();
    }
    return { success: true };
  },
  addPayment: async (supplierId, data) => {
    const supplier = inMemoryState.suppliers.find(s => String(s.id) === String(supplierId));
    if (supplier) {
      supplier.balance = Math.max(0, supplier.balance - Number(data.amount));
      saveState();
    }
    return { success: true };
  },
  updateSupplier: async (id, data) => {
    const index = inMemoryState.suppliers.findIndex(s => String(s.id) === String(id));
    if (index > -1) {
      inMemoryState.suppliers[index] = {
        ...inMemoryState.suppliers[index],
        ...data,
        balance: Number(data.balance ?? inMemoryState.suppliers[index].balance)
      };
      saveState();
      return { success: true, data: inMemoryState.suppliers[index] };
    }
    throw { status: 404, message: "Supplier not found" };
  },
  deleteSupplier: async (id) => {
    inMemoryState.suppliers = inMemoryState.suppliers.filter(s => String(s.id) !== String(id));
    saveState();
    return { success: true };
  },
  getLedger: async (supplierId) => {
    return {
      success: true,
      data: [
        { id: 1, date: "2026-04-04", description: "Invoice PO-2026-001 received", debit: 45000, credit: 0, balance: 45000 },
        { id: 2, date: "2026-04-05", description: "Payment made via Bank Transfer", debit: 0, credit: 32500, balance: 12500 }
      ]
    };
  },
};

const statusFromApi = (status = '') => status.toLowerCase().replace('completed', 'served');
const statusToApi = (status = '') => status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();

export function mapApiTable(table) {
  const activeOrder = Array.isArray(table.Orders) ? table.Orders[0] : null;
  const activeReservation = Array.isArray(table.Reservations) ? table.Reservations[0] : null;

  const mapped = {
    id: String(table.id),
    number: table.table_number,
    capacity: table.capacity,
    status: statusFromApi(table.status),
    currentOrderId: activeOrder ? String(activeOrder.id) : undefined,
    section: table.section,
  };

  // Add reservation details if reservation exists and table is reserved
  if (activeReservation && table.status === 'Reserved') {
    mapped.reservedFor = activeReservation.customer_name;
    mapped.reservedAt = activeReservation.reservation_time;
  }

  return mapped;
}

export function mapApiOrder(order) {
  const items = Array.isArray(order.MenuItems)
    ? order.MenuItems.map((item) => ({
        menuItemId: String(item.id),
        name: item.name,
        qty: item.OrderItem?.quantity ?? item.OrderItem?.dataValues?.quantity ?? 1,
        price: Number(item.price ?? 0),
        modifiers: item.OrderItem?.customizations ?? item.OrderItem?.dataValues?.customizations ?? '',
      }))
    : order.items || [];

  const tableNumber = order.Table?.table_number ?? order.tableNumber;

  return {
    id: String(order.id),
    type: order.order_type === 'Dine in' ? 'dine-in' : order.order_type === 'Take away' ? 'takeaway' : 'delivery',
    tableId: order.table_id ? String(order.table_id) : undefined,
    tableNumber,
    customerName: order.customer_name,
    items,
    status: statusFromApi(order.status),
    createdAt: order.createdAt,
    total: Number(order.total_amount ?? order.total ?? 0),
    notes: order.special_notes,
    waiter: order.cashier_name || 'Staff',
  };
}

export function mapUiOrderToApi(order, cashierName = 'Alex') {
  return {
    order_type: order.type === 'dine-in' ? 'Dine in' : order.type === 'takeaway' ? 'Take away' : 'Delivery',
    table_id: order.type === 'dine-in' ? Number(order.tableId) : null,
    customer_name: order.customerName || null,
    special_notes: order.notes || '',
    cashier_name: cashierName,
    items: order.items.map((item) => ({
      menu_item_id: Number(String(item.menuItemId).replace(/^m/, '')),
      quantity: item.qty,
      customizations: item.modifiers || '',
    })),
  };
}

export function mapUiStatusToApi(status) {
  return statusToApi(status);
}

export function mapApiInvoice(invoice) {
  const order = invoice.Order || {};
  const tableNumber = order.Table?.table_number;
  const total = Number(invoice.total_paid ?? order.total_amount ?? 0);

  return {
    id: invoice.invoice_number || `rec-${order.id || Date.now()}`,
    orderId: order.id ? String(order.id) : undefined,
    tableNumber,
    items: [],
    subtotal: total,
    tax: 0,
    discount: 0,
    total,
    paymentStatus: invoice.status === 'Paid' ? 'paid' : 'unpaid',
    paymentMethod: invoice.payment_method ? invoice.payment_method.toLowerCase() : undefined,
    createdAt: invoice.createdAt,
    paidAt: invoice.status === 'Paid' ? invoice.updatedAt : undefined,
    customerName: order.customer_name || (tableNumber ? `Table ${tableNumber}` : 'Customer'),
    type: order.order_type === 'Dine in' ? 'dine-in' : order.order_type === 'Take away' ? 'takeaway' : 'delivery',
  };
}

export function mapOutstandingBillToInvoice(bill) {
  const amount = Number(bill.amount ?? 0);

  return {
    id: `rec-${bill.order_id}`,
    orderId: String(bill.order_id),
    tableNumber: bill.table_number === 'N/A' ? undefined : bill.table_number,
    items: [],
    subtotal: amount,
    tax: 0,
    discount: 0,
    total: amount,
    paymentStatus: 'unpaid',
    createdAt: bill.date,
    customerName: bill.customer_name || (bill.table_number !== 'N/A' ? `Table ${bill.table_number}` : 'Customer'),
    type: bill.table_number && bill.table_number !== 'N/A' ? 'dine-in' : 'takeaway',
  };
}

export default apiCall;
