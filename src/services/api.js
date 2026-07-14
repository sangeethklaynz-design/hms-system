// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Generic fetch wrapper for API calls
 */
async function apiCall(endpoint, options = {}) {
  const { method = 'GET', body, headers = {} } = options;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  // Add token to Authorization header if it exists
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

/**
 * Authentication endpoints
 */
export const authAPI = {
  // Login with email and password
  login: (email, password) =>
    apiCall('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  // Register admin with activation key
  registerAdmin: (data) =>
    apiCall('/auth/register-admin', {
      method: 'POST',
      body: data,
    }),

  // Register staff (requires admin token)
  registerStaff: (data) =>
    apiCall('/auth/register-staff', {
      method: 'POST',
      body: data,
    }),
};

/**
 * Orders endpoints
 */
export const ordersAPI = {
  getAll: () => apiCall('/orders'),
  
  create: (orderData) =>
    apiCall('/orders', {
      method: 'POST',
      body: orderData,
    }),

  delete: (orderId) =>
    apiCall(`/orders/${orderId}`, {
      method: 'DELETE',
    }),
};

/**
 * Kitchen KOT endpoints
 */
export const kitchenAPI = {
  getKOTs: () => apiCall('/kitchen'),
  
  updateKOTStatus: (orderId, action) =>
    apiCall(`/kitchen/${orderId}/status`, {
      method: 'PATCH',
      body: { action },
    }),
};

export const tablesAPI = {
  getAll: () => apiCall('/tables'),

  create: (tableData) =>
    apiCall('/tables', {
      method: 'POST',
      body: tableData,
    }),

  updateStatus: (tableId, status) =>
    apiCall(`/tables/${tableId}/status`, {
      method: 'PATCH',
      body: { status },
    }),
};

export const reservationsAPI = {
  getAll: () => apiCall('/reservations'),

  create: (reservationData) =>
    apiCall('/reservations', {
      method: 'POST',
      body: reservationData,
    }),

  update: (reservationId, reservationData) =>
    apiCall(`/reservations/${reservationId}`, {
      method: 'PUT',
      body: reservationData,
    }),

  delete: (reservationId) =>
    apiCall(`/reservations/${reservationId}`, {
      method: 'DELETE',
    }),
};

export const salesAPI = {
  getDashboard: () => apiCall('/sales'),

  processPayment: (orderId, paymentMethod) =>
    apiCall('/sales/pay', {
      method: 'POST',
      body: { order_id: orderId, payment_method: paymentMethod },
    }),
};

/**
 * Menu endpoints
 */
export const menuAPI = {
  getAll: () => apiCall('/menu'),

  create: (menuData) =>
    apiCall('/menu', {
      method: 'POST',
      body: menuData,
    }),

  update: (menuItemId, menuData) =>
    apiCall(`/menu/${menuItemId}`, {
      method: 'PUT',
      body: menuData,
    }),

  toggleAvailability: (menuItemId) =>
    apiCall(`/menu/${menuItemId}/toggle`, {
      method: 'PATCH',
    }),

  delete: (menuItemId) =>
    apiCall(`/menu/${menuItemId}`, {
      method: 'DELETE',
    }),
};

/**
 * Inventory endpoints
 */
export const inventoryAPI = {
  getAll: () => apiCall('/inventory'),

  create: (inventoryData) =>
    apiCall('/inventory', {
      method: 'POST',
      body: inventoryData,
    }),

  update: (itemId, inventoryData) =>
    apiCall(`/inventory/${itemId}`, {
      method: 'PUT',
      body: inventoryData,
    }),

  restock: (itemId, quantity) =>
    apiCall(`/inventory/${itemId}/restock`, {
      method: 'PATCH',
      body: { amount: quantity },
    }),

  delete: (itemId) =>
    apiCall(`/inventory/${itemId}`, {
      method: 'DELETE',
    }),
};

/**
 * Employees endpoints
 */
export const employeesAPI = {
  getAll: () => apiCall('/employees'),

  create: (employeeData) =>
    apiCall('/employees', {
      method: 'POST',
      body: employeeData,
    }),

  update: (employeeId, employeeData) =>
    apiCall(`/employees/${employeeId}`, {
      method: 'PUT',
      body: employeeData,
    }),

  markAttendance: (employeeId) =>
    apiCall(`/employees/${employeeId}/attendance`, {
      method: 'POST',
    }),

  delete: (employeeId) =>
    apiCall(`/employees/${employeeId}`, {
      method: 'DELETE',
    }),
};

/**
 * POS Shift Management
 */
export const posAPI = {
  getTerminals: () => apiCall('/pos/terminals'),
  createTerminal: (data) => apiCall('/pos/terminals', { method: 'POST', body: data }),
  getShifts: () => apiCall('/pos/shifts'),
  getCurrentShift: () => apiCall('/pos/shifts/current'),
  openShift: (data) => apiCall('/pos/shifts/open', { method: 'POST', body: data }),
  closeShift: (data) => apiCall('/pos/shifts/close', { method: 'POST', body: data }),
};

/**
 * Supplier & Purchasing Management
 */
export const suppliersAPI = {
  getSuppliers: () => apiCall('/suppliers'),
  createSupplier: (data) => apiCall('/suppliers', { method: 'POST', body: data }),
  getPurchaseOrders: () => apiCall('/suppliers/po'),
  createPurchaseOrder: (data) => apiCall('/suppliers/po', { method: 'POST', body: data }),
  updatePOStatus: (id, status) => apiCall(`/suppliers/po/${id}/status`, { method: 'PATCH', body: { status } }),
  addPayment: (supplierId, data) => apiCall(`/suppliers/${supplierId}/pay`, { method: 'POST', body: data }),
  getLedger: (supplierId) => apiCall(`/suppliers/${supplierId}/ledger`),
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
    cashier_name: cashierName,
    special_notes: order.notes || '',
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
