import { useState, useMemo } from "react";
import { useOutletContext } from "react-router";
import { 
  FileText, Box, Users, Home, Search, ChevronDown, 
  MoreVertical, Plus, X, Trash2, Edit, Eye, AlertTriangle, CreditCard, Pencil,
  History, BarChart3, Package
} from "lucide-react";
import { fmtCurrency } from "../data/mockData";
import { useAuth } from "../context/AuthContext";
import { ActionMenu } from "./ActionMenu";

function poStatusClass(status) {
  const s = (status || "").toUpperCase();
  if (s === "APPROVED" || s === "RECEIVED") return "bg-emerald-50 text-emerald-700 border-emerald-100";
  if (s === "PENDING") return "bg-amber-50 text-amber-700 border-amber-100";
  if (s === "CANCEL" || s === "CANCELLED") return "bg-red-50 text-red-600 border-red-100";
  return "bg-gray-100 text-gray-600 border-gray-200";
}

function buildOpsSupplierReport(supplier, purchases) {
  const totalValue = purchases.reduce((sum, po) => sum + (po.amount || 0), 0);
  const totalPaid = purchases.reduce(
    (sum, po) => sum + (po.paid_amount ?? (po.status === "APPROVED" ? po.amount : 0)),
    0
  );
  const orderCount = purchases.length;
  const received = purchases.filter((po) => po.status === "APPROVED").length;
  const pending = purchases.filter((po) => po.status === "PENDING").length;
  const avgOrder = orderCount ? totalValue / orderCount : 0;
  const byMonth = {};
  purchases.forEach((po) => {
    const month = new Date(po.date).toLocaleString("en-US", { month: "short", year: "numeric" });
    byMonth[month] = (byMonth[month] || 0) + (po.amount || 0);
  });
  const monthEntries = Object.entries(byMonth).sort((a, b) => new Date(a[0]) - new Date(b[0]));
  const maxMonthSpend = monthEntries.reduce((max, [, v]) => Math.max(max, v), 0) || 1;
  return {
    totalValue,
    totalPaid,
    orderCount,
    received,
    pending,
    avgOrder,
    monthEntries,
    maxMonthSpend,
    outstanding: supplier?.balance || 0,
  };
}

export function Operations() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const { inventoryList = [], setExpenseList, triggerToast } = useOutletContext();

  const [activeTab, setActiveTab] = useState("po"); // "po", "stock", "suppliers", "warehouses"
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // State for mock data
  const [purchaseOrders, setPurchaseOrders] = useState([
    {
      id: "PO-969268", supplier: "coca cola", items: 1, amount: 1100.0, status: "PENDING",
      date: "2026-05-25", expectedDate: "2026-05-28", payment_terms: "Net 15", payment_status: "Unpaid",
      paid_amount: 0, received_by: "", notes: "Deliver to main storage",
      itemsList: [{ productId: "p1", name: "Potato", quantity: 1, cost: 1100.0 }],
    },
    {
      id: "PO-120421", supplier: "Araliya Amenities", items: 3, amount: 15400.0, status: "APPROVED",
      date: "2026-05-10", expectedDate: "2026-05-15", payment_terms: "Net 30", payment_status: "Paid",
      paid_amount: 15400, received_by: "Kumari Fernando", notes: "",
      itemsList: [
        { productId: "p2", name: "Soap", quantity: 2, cost: 5000.0 },
        { productId: "p3", name: "Shampoo", quantity: 1, cost: 5400.0 },
        { productId: "p4", name: "Toiletries Kit", quantity: 5, cost: 5000.0 },
      ],
    },
    {
      id: "PO-985210", supplier: "Lanka Weaving Mills", items: 5, amount: 48000.0, status: "CANCEL",
      date: "2026-05-01", expectedDate: "2026-05-05", payment_terms: "Net 30", payment_status: "Unpaid",
      paid_amount: 0, received_by: "", notes: "Urgent shipment — cancelled by supplier",
      itemsList: [{ productId: "p5", name: "Bedsheet", quantity: 5, cost: 9600.0 }],
    },
    {
      id: "PO-881102", supplier: "coca cola", items: 2, amount: 8600.0, status: "APPROVED",
      date: "2026-04-12", expectedDate: "2026-04-14", payment_terms: "Cash on delivery", payment_status: "Paid",
      paid_amount: 8600, received_by: "Roshan Silva", notes: "Mini-bar restock",
      itemsList: [
        { productId: "p6", name: "Soft Drink Cans", quantity: 48, cost: 7200.0 },
        { productId: "p7", name: "Sparkling Water", quantity: 24, cost: 1400.0 },
      ],
    },
    {
      id: "PO-881045", supplier: "Lanka Weaving Mills", items: 4, amount: 32000.0, status: "APPROVED",
      date: "2026-04-20", expectedDate: "2026-04-22", payment_terms: "Net 30", payment_status: "Partial",
      paid_amount: 20000, received_by: "Chamari Jayawardena", notes: "Linens for floor 3–5",
      itemsList: [
        { productId: "p8", name: "Bath Towels", quantity: 20, cost: 12000.0 },
        { productId: "p9", name: "Pillow Covers", quantity: 30, cost: 20000.0 },
      ],
    },
    {
      id: "PO-880901", supplier: "Araliya Amenities", items: 2, amount: 9800.0, status: "PENDING",
      date: "2026-07-15", expectedDate: "2026-07-18", payment_terms: "Net 30", payment_status: "Unpaid",
      paid_amount: 0, received_by: "", notes: "Guest amenity refill order",
      itemsList: [
        { productId: "p10", name: "Hotel Slippers", quantity: 100, cost: 4800.0 },
        { productId: "p11", name: "Tea & Coffee Bags", quantity: 200, cost: 5000.0 },
      ],
    },
  ]);

  const [suppliers, setSuppliers] = useState([
    { id: "sup1", name: "coca cola", phone: "0712222223", email: "info@cocacola.lk", address: "Colombo, Sri Lanka", activeOrders: 1, balance: -300 },
    { id: "sup2", name: "Araliya Amenities", phone: "+94 77 111 2222", email: "araliya.info@gmail.com", address: "Kandy, Sri Lanka", activeOrders: 0, balance: 12500 },
    { id: "sup3", name: "Lanka Weaving Mills", phone: "+94 11 444 5555", email: "lanka.mills@weaver.lk", address: "Colombo, Sri Lanka", activeOrders: 2, balance: 0 }
  ]);

  const [warehouses, setWarehouses] = useState([
    { id: "wh1", name: "Main Warehouse", location: "Colombo 03", capacity: "95%", manager: "Kamal Silva" },
    { id: "wh2", name: "Beverage Storage", location: "Basement Level 1", capacity: "40%", manager: "Nimal Perera" },
    { id: "wh3", name: "Linens Room", location: "Floor 3 East", capacity: "70%", manager: "Saman Kumara" }
  ]);

  // Dropdown menus
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  // Modals state
  const [showAddPO, setShowAddPO] = useState(false);
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [showAddWarehouse, setShowAddWarehouse] = useState(false);

  const [selectedViewPO, setSelectedViewPO] = useState(null);
  const [selectedEditPO, setSelectedEditPO] = useState(null);
  const [editPOExpectedDate, setEditPOExpectedDate] = useState("");
  const [editPOStatus, setEditPOStatus] = useState("PENDING");

  // Form states
  const [poForm, setPoForm] = useState({ supplier: "", orderDate: "", expectedArrival: "", notes: "", addedItems: [] });
  const [supplierForm, setSupplierForm] = useState({ name: "", phone: "", email: "", address: "", balance: 0 });
  const [warehouseForm, setWarehouseForm] = useState({ name: "", location: "", capacity: "", manager: "" });

  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPurchaseHistoryModal, setShowPurchaseHistoryModal] = useState(false);
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [supplierPurchaseHistory, setSupplierPurchaseHistory] = useState([]);
  const [expandedPurchaseId, setExpandedPurchaseId] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ amount: "", method: "Cash", reference: "", date: new Date().toISOString().split('T')[0] });
  const [ledgerData, setLedgerData] = useState([]);

  const supplierReport = useMemo(() => {
    if (!selectedSupplier) return null;
    return buildOpsSupplierReport(selectedSupplier, supplierPurchaseHistory);
  }, [selectedSupplier, supplierPurchaseHistory]);

  const getSupplierPurchases = (supplierName) =>
    purchaseOrders
      .filter((po) => po.supplier === supplierName)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

  const handleOpenEditSupplier = (s) => {
    setSelectedSupplier(s);
    setSupplierForm({ name: s.name || "", phone: s.phone || "", email: s.email || "", address: s.address || "", balance: s.balance || 0 });
    setShowEditModal(true);
  };
  const handleOpenDetailsSupplier = (s) => {
    setSelectedSupplier(s);
    setShowDetailsModal(true);
  };
  const handleOpenPaymentSupplier = (s) => {
    setSelectedSupplier(s);
    setPaymentForm({ amount: "", method: "Cash", reference: "", date: new Date().toISOString().split('T')[0] });
    setShowPaymentModal(true);
  };
  const handleOpenLedgerSupplier = (s) => {
    setSelectedSupplier(s);
    setLedgerData([
      { id: 1, date: "2026-04-04", description: "Invoice PO received", debit: Math.abs(s.balance) || 12500, credit: 0 },
      { id: 2, date: "2026-04-05", description: "Payment made via Cash", debit: 0, credit: 5000 }
    ]);
    setShowLedgerModal(true);
  };
  const handleOpenDeleteSupplier = (s) => {
    setSelectedSupplier(s);
    setShowDeleteModal(true);
  };

  const handleOpenPurchaseHistory = (s) => {
    setSelectedSupplier(s);
    setExpandedPurchaseId(null);
    setSupplierPurchaseHistory(getSupplierPurchases(s.name));
    setShowPurchaseHistoryModal(true);
  };

  const handleOpenReportsModal = (s) => {
    setSelectedSupplier(s);
    setSupplierPurchaseHistory(getSupplierPurchases(s.name));
    setShowReportsModal(true);
  };

  const handleSubmitEditSupplier = (e) => {
    e.preventDefault();
    setSuppliers(suppliers.map(sup => String(sup.id) === String(selectedSupplier.id) ? {
      ...sup,
      name: supplierForm.name,
      phone: supplierForm.phone,
      email: supplierForm.email,
      address: supplierForm.address,
      balance: Number(supplierForm.balance || 0)
    } : sup));
    setShowEditModal(false);
  };

  const handleSubmitPayment = (e) => {
    e.preventDefault();
    setSuppliers(suppliers.map(sup => String(sup.id) === String(selectedSupplier.id) ? {
      ...sup,
      balance: sup.balance - Number(paymentForm.amount || 0)
    } : sup));
    setShowPaymentModal(false);
  };

  const handleConfirmDeleteSupplier = () => {
    setSuppliers(suppliers.filter(sup => String(sup.id) !== String(selectedSupplier.id)));
    setShowDeleteModal(false);
  };

  const [selectedProductId, setSelectedProductId] = useState("");
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemUnitCost, setItemUnitCost] = useState("");

  // Handlers
  const handleAddItemToOrder = () => {
    if (!selectedProductId) return;
    const prod = inventoryList.find(p => p.id === selectedProductId);
    if (!prod) return;
    const newItem = {
      productId: prod.id,
      name: prod.name,
      quantity: Number(itemQuantity || 1),
      cost: Number(itemUnitCost || prod.costPrice || prod.price || 0)
    };
    setPoForm(prev => ({
      ...prev,
      addedItems: [...prev.addedItems, newItem]
    }));
    setSelectedProductId("");
    setItemQuantity(1);
    setItemUnitCost("");
  };

  const handleAddPO = (e) => {
    e.preventDefault();
    const totalItems = poForm.addedItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = poForm.addedItems.reduce((sum, item) => sum + (item.cost * item.quantity), 0);
    const newPO = {
      id: `PO-${Math.floor(100000 + Math.random() * 900000)}`,
      supplier: poForm.supplier || "Select a supplier",
      items: totalItems || 1,
      amount: totalAmount || 0,
      status: "PENDING",
      date: poForm.orderDate || new Date().toISOString().slice(0, 10),
      expectedDate: poForm.expectedArrival || new Date().toISOString().slice(0, 10),
      notes: poForm.notes || "",
      itemsList: poForm.addedItems
    };
    setPurchaseOrders([newPO, ...purchaseOrders]);
    if (typeof setExpenseList === "function" && (totalAmount || 0) > 0) {
      const poStatus = (newPO.payment_status || "Unpaid").toLowerCase();
      const paymentStatus = poStatus === "paid" ? "paid" : poStatus === "partial" ? "unpaid" : "unpaid";
      setExpenseList((prev) => [
        {
          id: `exp-po-${newPO.id}`,
          category: "supplies",
          description: `Inventory PO ${newPO.id} — ${newPO.supplier}`,
          amount: totalAmount,
          date: newPO.date,
          paymentMethod: "bank_transfer",
          paymentStatus,
          vendor: newPO.supplier,
          source: "inventory",
          invoiceNumber: newPO.id,
          notes: newPO.notes || "Synced from inventory purchase order",
        },
        ...(prev || []),
      ]);
      triggerToast?.("stock", "Expense Synced", `PO ${newPO.id} added to Expenses as inventory expense.`);
    }
    setShowAddPO(false);
    setPoForm({ supplier: "", orderDate: "", expectedArrival: "", notes: "", addedItems: [] });
  };

  const handleOpenEditPO = (po) => {
    setSelectedEditPO(po);
    setEditPOExpectedDate(po.expectedDate || new Date().toISOString().slice(0, 10));
    setEditPOStatus(po.status || "PENDING");
  };

  const handleSaveEditPO = (e) => {
    e.preventDefault();
    if (!selectedEditPO) return;
    setPurchaseOrders(prev => prev.map(po => {
      if (po.id === selectedEditPO.id) {
        return {
          ...po,
          expectedDate: editPOExpectedDate,
          status: editPOStatus
        };
      }
      return po;
    }));
    setSelectedEditPO(null);
  };

  const handleAddSupplier = (e) => {
    e.preventDefault();
    const newSup = {
      id: `sup${Date.now()}`,
      name: supplierForm.name,
      phone: supplierForm.phone,
      email: supplierForm.email,
      address: supplierForm.address,
      activeOrders: 0,
      balance: 0
    };
    setSuppliers([newSup, ...suppliers]);
    setShowAddSupplier(false);
    setSupplierForm({ name: "", phone: "", email: "", address: "" });
  };

  const handleAddWarehouse = (e) => {
    e.preventDefault();
    const newWH = {
      id: `wh${Date.now()}`,
      name: warehouseForm.name,
      location: warehouseForm.location,
      capacity: warehouseForm.capacity.includes("%") ? warehouseForm.capacity : `${warehouseForm.capacity}%`,
      manager: warehouseForm.manager
    };
    setWarehouses([newWH, ...warehouses]);
    setShowAddWarehouse(false);
    setWarehouseForm({ name: "", location: "", capacity: "", manager: "" });
  };

  const handleDeleteItem = (type, id) => {
    if (window.confirm("Are you sure you want to delete this record?")) {
      if (type === "po") setPurchaseOrders(purchaseOrders.filter(x => x.id !== id));
      if (type === "supplier") setSuppliers(suppliers.filter(x => x.id !== id));
      if (type === "warehouse") setWarehouses(warehouses.filter(x => x.id !== id));
    }
  };

  return (
    <div className="p-5 space-y-6 bg-gray-50/50 h-full overflow-y-auto w-full">
      
      {/* Sub Tabs Selector */}
      <div className="bg-white border border-gray-100 rounded-2xl p-1.5 flex gap-1 shadow-sm w-fit max-w-full overflow-x-auto">
        {[
          { id: "po", label: "Purchase Orders", icon: FileText },
          { id: "stock", label: "Stock Takes", icon: Box },
          { id: "suppliers", label: "Suppliers", icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSearchQuery("");
                setStatusFilter("All");
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-purple-50 border border-purple-100/50 text-purple-600 shadow-sm"
                  : "border border-transparent text-gray-400 hover:text-gray-655"
              }`}
            >
              <Icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Unified Search, Title and Filter Header Card */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">
            {activeTab === "po" ? "Purchase Orders" : activeTab === "stock" ? "Stock Takes" : "Suppliers"}
          </h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">
            {activeTab === "po" 
              ? "Monitor and manage procurement orders from suppliers" 
              : activeTab === "stock" 
                ? "Record and reconcile physical inventory stock levels" 
                : "Manage supplier contacts and outstanding balances"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar inside view */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input 
              type="text" 
              placeholder={activeTab === "po" ? "Search order ID or supplier..." : activeTab === "stock" ? "Search stock takes..." : "Search suppliers..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-purple-500 outline-none w-56 shadow-sm transition-all"
            />
          </div>

          {/* Status Dropdown */}
          {activeTab === "po" && (
            <div className="relative">
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-purple-500 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
              >
                <option value="All">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="RECEIVED">Received</option>
                <option value="CANCEL">Cancelled</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                <ChevronDown size={10} />
              </div>
            </div>
          )}

          {/* Action Button inside container */}
          {activeTab === "po" && (
            <button 
              onClick={() => setShowAddPO(true)}
              className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-purple-600/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
            >
              <Plus size={12} /> New Purchase Order
            </button>
          )}

          {activeTab === "suppliers" && (
            <button 
              onClick={() => setShowAddSupplier(true)}
              className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-purple-600/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
            >
              <Plus size={12} /> New Supplier
            </button>
          )}
        </div>
      </div>

      {/* Main Table Containers */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          
          {/* TAB 1: PURCHASE ORDERS */}
          {activeTab === "po" && (
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                  <th className="py-3 px-4 text-center">Order #</th>
                  <th className="py-3 px-4 text-center">Supplier</th>
                  <th className="py-3 px-4 text-center">Items</th>
                  <th className="py-3 px-4 text-center">Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
                {purchaseOrders
                  .filter(po => {
                    const matchesSearch = po.id.toLowerCase().includes(searchQuery.toLowerCase()) || po.supplier.toLowerCase().includes(searchQuery.toLowerCase());
                    const matchesStatus = statusFilter === "All" || po.status === statusFilter;
                    return matchesSearch && matchesStatus;
                  })
                  .map((po) => (
                    <tr key={po.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{po.id}</td>
                      <td className="py-3.5 px-4 text-gray-500 text-center">{po.supplier}</td>
                      <td className="py-3.5 px-4 text-center">{po.items}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-gray-800">LKR {po.amount.toFixed(2)}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border uppercase tracking-wider ${
                          po.status === "APPROVED" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                          po.status === "PENDING" ? "bg-amber-50 text-amber-600 border-amber-200" :
                          po.status === "RECEIVED" ? "bg-blue-50 text-blue-600 border-blue-200" :
                          "bg-rose-50 text-rose-600 border-rose-200"
                        }`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <ActionMenu
                          open={activeMenuId === po.id}
                          position={menuPosition}
                          onClose={() => setActiveMenuId(null)}
                          onToggle={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setMenuPosition({ top: rect.top + rect.height / 2, left: rect.left });
                            setActiveMenuId(activeMenuId === po.id ? null : po.id);
                          }}
                          onView={() => setSelectedViewPO(po)}
                          onEdit={() => handleOpenEditPO(po)}
                          onDelete={() => handleDeleteItem("po", po.id)}
                        />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* TAB 2: STOCK TAKES */}
          {activeTab === "stock" && (
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                  <th className="py-3 px-4 text-center">SKU</th>
                  <th className="py-3 px-4 text-center">Product Name</th>
                  <th className="py-3 px-4 text-center">Brand</th>
                  <th className="py-3 px-4 text-center">Category</th>
                  <th className="py-3 px-4 text-center">Current Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
                {inventoryList
                  .filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()) || (item.sku || "").toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((item, index) => {
                    const sku = item.sku || `SN-17821091${106732 + index}`;
                    const brand = item.brand || item.supplier?.split(" ")[0] || "Generic";
                    const isLow = item.currentStock < item.minStock;
                    return (
                      <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3.5 px-4 text-gray-400 font-sans text-center">{sku}</td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{item.name}</td>
                        <td className="py-3.5 px-4 text-gray-500 text-center">{brand}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold bg-gray-105 text-gray-600 uppercase border border-gray-200/50">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`font-bold text-[13px] ${isLow ? "text-rose-500" : "text-purple-600"}`}>
                            {item.currentStock}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {/* TAB 3: SUPPLIERS */}
          {activeTab === "suppliers" && (
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                  <th className="py-3 px-4 text-center">Supplier Name</th>
                  <th className="py-3 px-4 text-center">Contact</th>
                  <th className="py-3 px-4 text-center">Active Orders</th>
                  <th className="py-3 px-4 text-center">Balance</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
                {suppliers
                  .filter(sup => sup.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((sup) => {
                    const activeOrdersCount = purchaseOrders.filter(
                      (po) => po.supplier === sup.name && po.status === "PENDING"
                    ).length;
                    return (
                    <tr key={sup.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{sup.name}</td>
                      <td className="py-3.5 px-4 text-center text-gray-600 font-sans">
                        {sup.phone || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-50 text-purple-600 font-bold text-[10px]">
                          {activeOrdersCount}
                        </span>
                      </td>
                      <td className={`py-3.5 px-4 text-center font-bold ${sup.balance < 0 ? "text-red-500" : "text-gray-800"}`}>
                        LKR {sup.balance.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex justify-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuPosition({
                                top: rect.top + rect.height / 2,
                                left: rect.left
                              });
                              setActiveMenuId(activeMenuId === sup.id ? null : sup.id);
                            }}
                            className="text-gray-400 hover:text-gray-655 p-1 cursor-pointer"
                          >
                            <MoreVertical size={16} />
                          </button>
                          {activeMenuId === sup.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                              <div 
                                className="fixed z-20 w-[170px] bg-white border border-gray-100 rounded-xl shadow-md py-1 text-left text-xs font-bold text-gray-700 -translate-x-[105%] -translate-y-1/2"
                                style={{ top: `${menuPosition.top}px`, left: `${menuPosition.left}px` }}
                              >
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenPurchaseHistory(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                >
                                  <History size={12} className="text-purple-500" /> Purchase History
                                </button>
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenReportsModal(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                >
                                  <BarChart3 size={12} className="text-purple-500" /> Supplier Report
                                </button>
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenLedgerSupplier(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors border-t border-gray-50"
                                >
                                  <FileText size={12} className="text-gray-500" /> View Ledger
                                </button>
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenPaymentSupplier(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                >
                                  <CreditCard size={12} className="text-gray-500" /> Record Payment
                                </button>
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenDetailsSupplier(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                >
                                  <Eye size={12} className="text-gray-500" /> View Details
                                </button>
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenEditSupplier(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                >
                                  <Pencil size={12} className="text-gray-500" /> Edit Supplier
                                </button>
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    handleOpenDeleteSupplier(sup); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-red-50/50 flex items-center gap-1.5 text-red-650 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors border-t border-gray-50"
                                >
                                  <Trash2 size={12} className="text-red-500" /> Delete
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

        </div>
      </div>

      {/* MODAL 1: NEW PURCHASE ORDER */}
      {showAddPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowAddPO(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-4xl max-h-[92vh] overflow-y-auto">
<h3 className="text-gray-900 text-base sm:text-lg font-bold text-center tracking-tight">New Purchase Order</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-6">Create a new supply request</p>

            <form onSubmit={handleAddPO} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                
                {/* ORDER INFORMATION */}
                <div className="space-y-4">
                  <h4 className="text-[11px] text-gray-450 font-bold uppercase tracking-wider border-b border-gray-50 pb-2">Order Information</h4>
                  
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier *</label>
                    <select
                      required
                      value={poForm.supplier}
                      onChange={(e) => setPoForm({ ...poForm, supplier: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                    >
                      <option value="">Select a supplier</option>
                      {suppliers.map(sup => (
                        <option key={sup.id} value={sup.name}>{sup.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Order Date *</label>
                      <input
                        type="date"
                        required
                        value={poForm.orderDate}
                        onChange={(e) => setPoForm({ ...poForm, orderDate: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Expected Arrival *</label>
                      <input
                        type="date"
                        required
                        value={poForm.expectedArrival}
                        onChange={(e) => setPoForm({ ...poForm, expectedArrival: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Notes</label>
                    <textarea
                      value={poForm.notes}
                      onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                      placeholder="Special instructions..."
                      rows={3}
                      className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700 resize-none"
                    />
                  </div>
                </div>

                {/* ADD ITEMS */}
                <div className="space-y-4">
                  <h4 className="text-[11px] text-gray-450 font-bold uppercase tracking-wider border-b border-gray-50 pb-2">Add Items</h4>
                  
                  <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-4 space-y-4">
                    <div>
                      <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Product</label>
                      <select
                        value={selectedProductId}
                        onChange={(e) => {
                          const pid = e.target.value;
                          setSelectedProductId(pid);
                          const prod = inventoryList.find(p => p.id === pid);
                          if (prod) {
                            setItemUnitCost(prod.costPerUnit || prod.costPrice || prod.price || 0);
                          }
                        }}
                        className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                      >
                        <option value="">Select a product</option>
                        {inventoryList.map(prod => (
                          <option key={prod.id} value={prod.id}>{prod.name} (Stock: {prod.currentStock})</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          value={itemQuantity}
                          onChange={(e) => setItemQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2 outline-none focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Unit Cost (LKR)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={itemUnitCost}
                          onChange={(e) => setItemUnitCost(e.target.value)}
                          className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2 outline-none focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddItemToOrder}
                      disabled={!selectedProductId}
                      className={`w-full py-2.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        selectedProductId 
                          ? "border-purple-200 text-purple-600 hover:bg-purple-50" 
                          : "border-gray-200 text-gray-400 cursor-not-allowed"
                      }`}
                    >
                      <Plus size={12} /> Add to Order
                    </button>
                    
                    {poForm.addedItems.length > 0 && (
                      <div className="pt-3 border-t border-gray-150 space-y-2">
                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Items Summary</p>
                        <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1">
                          {poForm.addedItems.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100 text-[10px] font-semibold text-gray-700 shadow-sm">
                              <div className="flex flex-col">
                                <span>{item.name}</span>
                                <span className="text-[9px] text-gray-400 font-medium">Qty: {item.quantity} × LKR {item.cost.toFixed(2)}</span>
                              </div>
                              <span className="font-bold text-gray-900">LKR {(item.cost * item.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="pt-2 border-t border-dashed border-gray-200 flex justify-between items-center text-xs font-bold text-gray-900">
                          <span>Total Amount</span>
                          <span>LKR {poForm.addedItems.reduce((sum, item) => sum + (item.cost * item.quantity), 0).toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* ACTION FOOTER */}
              <div className="border-t border-gray-100 pt-5 mt-6 flex flex-col sm:flex-row gap-3.5 justify-between items-center w-full">
                <button
                  type="button"
                  onClick={() => setShowAddPO(false)}
                  className="w-full sm:flex-1 py-3 border border-gray-205 text-gray-550 hover:bg-gray-50 rounded-xl cursor-pointer text-[10px] font-bold uppercase tracking-wider text-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={poForm.addedItems.length === 0}
                  className={`w-full sm:flex-1 py-3 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center shadow-lg transition-all cursor-pointer ${
                    poForm.addedItems.length > 0 
                      ? "bg-purple-600 hover:bg-purple-700 shadow-purple-600/20" 
                      : "bg-gray-300 shadow-none cursor-not-allowed"
                  }`}
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD SUPPLIER */}
      {showAddSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowAddSupplier(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto">
<h3 className="text-gray-900 text-base sm:text-lg font-bold text-center tracking-tight">New Supplier Record</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-6">Create a new supplier profile</p>

            <form onSubmit={handleAddSupplier} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier Name *</label>
                <input
                  type="text"
                  required
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  placeholder="e.g. Coca-Cola Beverages"
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  placeholder="e.g. +94 77 111 2222"
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Email Address *</label>
                <input
                  type="email"
                  required
                  value={supplierForm.email}
                  onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                  placeholder="e.g. info@cocacola.lk"
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Address</label>
                <input
                  type="text"
                  value={supplierForm.address}
                  onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  placeholder="e.g. Colombo, Sri Lanka"
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 transition-all text-xs font-semibold text-gray-700"
                />
              </div>

              {/* ACTION FOOTER */}
              <div className="border-t border-gray-100 pt-5 mt-6 flex flex-col sm:flex-row gap-3.5 justify-between items-center w-full">
                <button
                  type="button"
                  onClick={() => setShowAddSupplier(false)}
                  className="w-full sm:flex-1 py-3 border border-gray-255 text-gray-550 hover:bg-gray-50 rounded-xl cursor-pointer text-[10px] font-bold uppercase tracking-wider text-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:flex-1 py-3 text-white bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-600/20 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center transition-all cursor-pointer"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 3: VIEW PO DETAILS */}      {selectedViewPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setSelectedViewPO(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up pb-5">
            {/* Header X Close Button */}
            <button 
              onClick={() => setSelectedViewPO(null)} 
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 overflow-y-auto space-y-4 flex-1 pb-4">
<h3 className="text-gray-900 text-base sm:text-lg font-bold text-center tracking-tight">Purchase Order Details</h3>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-6">Order ID: {selectedViewPO.id}</p>

              <div className="grid grid-cols-2 gap-6 border-t border-b border-gray-100 py-5">
                <div className="space-y-4">
                  <div>
                    <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Supplier</span>
                    <span className="text-gray-900 text-sm font-bold capitalize">{selectedViewPO.supplier}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Order Date</span>
                    <span className="text-gray-800 text-xs font-semibold">{selectedViewPO.date}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Expected Date</span>
                    <span className="text-gray-800 text-xs font-semibold">{selectedViewPO.expectedDate}</span>
                  </div>
                </div>

                <div className="space-y-4 text-right flex flex-col items-end">
                  <div>
                    <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Total Amount</span>
                    <span className="text-purple-600 text-lg font-extrabold">LKR {selectedViewPO.amount.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Status</span>
                    <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border uppercase tracking-wider ${
                      selectedViewPO.status === "RECEIVED" || selectedViewPO.status === "COMPLETED" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                      selectedViewPO.status === "PENDING" ? "bg-amber-50 text-amber-600 border-amber-200" :
                      selectedViewPO.status === "APPROVED" ? "bg-blue-50 text-blue-600 border-blue-200" :
                      "bg-rose-50 text-rose-600 border-rose-200"
                    }`}>
                      {selectedViewPO.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Items table */}
              <div className="mt-5">
                <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-2">
                  Order Items ({selectedViewPO.itemsList?.length || 0})
                </span>
                <div className="bg-gray-50 border border-gray-155 rounded-2xl p-4">
                  <div className="flex justify-between items-center text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-2 border-b border-gray-155 pb-2">
                    <span className="flex-1 text-left">Item</span>
                    <span className="w-12 text-center">Qty</span>
                    <span className="w-20 text-right">Price</span>
                    <span className="w-24 text-right">Total</span>
                  </div>
                  <div className="divide-y divide-gray-100 max-h-40 overflow-y-auto">
                    {selectedViewPO.itemsList && selectedViewPO.itemsList.length > 0 ? (
                      selectedViewPO.itemsList.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center py-2 text-xs text-gray-700 font-medium">
                          <span className="flex-1 text-left font-semibold text-gray-900">{item.name}</span>
                          <span className="w-12 text-center font-bold text-gray-800">{item.quantity}</span>
                          <span className="w-20 text-right text-gray-550">LKR {item.cost.toLocaleString()}</span>
                          <span className="w-24 text-right font-bold text-gray-900">LKR {(item.quantity * item.cost).toLocaleString()}</span>
                        </div>
                      ))
                    ) : (
                      <div className="py-4 text-center text-gray-400 text-xs">No items in this order.</div>
                    )}
                  </div>
                </div>
              </div>

              {selectedViewPO.notes && (
                <div className="mt-4 bg-gray-50 rounded-xl p-3 border border-gray-155">
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Notes / Instructions</span>
                  <p className="text-xs text-gray-600 font-medium">{selectedViewPO.notes}</p>
                </div>
              )}

              <button
                onClick={() => setSelectedViewPO(null)}
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center shadow-lg shadow-purple-600/20 cursor-pointer mt-6 transition-all"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT PURCHASE ORDER */}
      {selectedEditPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setSelectedEditPO(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto">
<h3 className="text-gray-900 text-base sm:text-lg font-bold text-center tracking-tight">Edit Purchase Order</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-6">Order Number: {selectedEditPO.id}</p>

            <form onSubmit={handleSaveEditPO} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier Name</label>
                <div className="relative w-full">
                  <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                  <input
                    type="text"
                    disabled
                    value={selectedEditPO.supplier}
                    className="w-full bg-gray-50 border border-gray-205 rounded-xl pl-9 pr-3.5 py-2.5 outline-none text-xs font-bold text-gray-900 cursor-not-allowed capitalize"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Expected Date *</label>
                  <input
                    type="date"
                    required
                    value={editPOExpectedDate}
                    onChange={(e) => setEditPOExpectedDate(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 text-xs font-semibold text-gray-700"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Current Status *</label>
                  <div className="relative">
                    <select
                      value={editPOStatus}
                      onChange={(e) => setEditPOStatus(e.target.value)}
                      className={`w-full border rounded-xl pl-3.5 pr-8 py-2.5 outline-none focus:ring-0 appearance-none text-xs font-bold cursor-pointer transition-all ${
                        editPOStatus === "APPROVED" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                        editPOStatus === "PENDING" ? "bg-amber-50 text-amber-600 border-amber-200" :
                        editPOStatus === "RECEIVED" ? "bg-blue-50 text-blue-600 border-blue-200" :
                        "bg-rose-50 text-rose-600 border-rose-200"
                      }`}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="APPROVED">APPROVED</option>
                      <option value="RECEIVED">RECEIVED</option>
                      <option value="CANCEL">CANCEL</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                      <ChevronDown size={11} />
                    </div>
                  </div>
                </div>
              </div>

              {/* ACTION FOOTER */}
              <div className="border-t border-gray-100 pt-5 mt-6 flex flex-col sm:flex-row gap-3.5 justify-between items-center w-full">
                <button
                  type="button"
                  onClick={() => setSelectedEditPO(null)}
                  className="w-full sm:flex-1 py-3 border border-gray-255 text-gray-550 hover:bg-gray-50 rounded-xl cursor-pointer text-[10px] font-bold uppercase tracking-wider text-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:flex-1 py-3 text-white bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-600/20 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {showDetailsModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowDetailsModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <h3 className="text-gray-900 text-sm font-bold tracking-tight w-full text-center">Supplier Information</h3>
              <button type="button" onClick={() => setShowDetailsModal(false)} className="text-gray-400 hover:text-gray-655 absolute right-6"><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Supplier Name</label>
                  <p className="text-gray-800 font-bold capitalize text-sm">{selectedSupplier.name}</p>
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Contact Person</label>
                  <p className="text-gray-800 font-medium">{selectedSupplier.contact_person || '—'}</p>
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Phone Number</label>
                  <p className="text-gray-800 font-semibold">{selectedSupplier.phone || '—'}</p>
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Email Address</label>
                  <p className="text-gray-800">{selectedSupplier.email || '—'}</p>
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Current Balance</label>
                  <p className={`text-sm font-bold ${selectedSupplier.balance < 0 ? 'text-red-650' : 'text-amber-600'}`}>LKR {selectedSupplier.balance.toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Address</label>
                  <p className="text-gray-600">{selectedSupplier.address || '—'}</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowDetailsModal(false)}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center shadow-lg shadow-purple-600/20 cursor-pointer transition-all mt-4">
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Supplier Modal */}
      {showEditModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowEditModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <h3 className="text-gray-900 text-sm font-bold tracking-tight w-full text-center">Edit Supplier</h3>
              <button type="button" onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-655 absolute right-6"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmitEditSupplier} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier Name *</label>
                <input required type="text" value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm, name: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Contact Person</label>
                <input type="text" value={supplierForm.contact_person || ''} onChange={e => setSupplierForm({...supplierForm, contact_person: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Phone Number</label>
                <input type="text" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Email Address</label>
                <input type="email" value={supplierForm.email || ''} onChange={e => setSupplierForm({...supplierForm, email: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Balance (LKR)</label>
                <input type="number" value={supplierForm.balance} onChange={e => setSupplierForm({...supplierForm, balance: Number(e.target.value)})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Address</label>
                <textarea rows={2} value={supplierForm.address} onChange={e => setSupplierForm({...supplierForm, address: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none resize-none transition-all" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowEditModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all">Cancel</button>
                <button type="submit"
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-md shadow-purple-600/10">Update Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {showPaymentModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowPaymentModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <h3 className="text-gray-900 text-sm font-bold tracking-tight w-full text-center">Record Payment</h3>
              <button type="button" onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-655 absolute right-6"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmitPayment} className="p-6 space-y-4 overflow-y-auto">
              <div className="bg-purple-50/50 border border-purple-100/50 rounded-2xl p-4 text-center">
                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Outstanding Balance</p>
                <p className="text-lg font-black text-purple-700">LKR {selectedSupplier.balance.toLocaleString()}</p>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Amount Paid (LKR) *</label>
                <input required type="number" min="1" value={paymentForm.amount} onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" placeholder="e.g. 5000" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Payment Method *</label>
                <select value={paymentForm.method} onChange={e => setPaymentForm({...paymentForm, method: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 focus:bg-white focus:border-purple-500 outline-none transition-all">
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Reference / Notes</label>
                <input type="text" value={paymentForm.reference} onChange={e => setPaymentForm({...paymentForm, reference: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" placeholder="Txn Ref, Check No..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowPaymentModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all">Cancel</button>
                <button type="submit"
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-md shadow-purple-600/10">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Ledger Modal */}
      {showLedgerModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowLedgerModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <div className="text-center w-full">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">Supplier Ledger Statement</h3>
                <p className="text-[10px] text-gray-400 font-bold capitalize mt-0.5">{selectedSupplier.name}</p>
              </div>
              <button type="button" onClick={() => setShowLedgerModal(false)} className="text-gray-400 hover:text-gray-655 absolute right-6"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="bg-amber-50/30 border border-amber-100/50 rounded-2xl p-4 flex justify-between items-center text-xs">
                <div>
                  <p className="text-gray-500 font-medium">Outstanding Balance</p>
                  <p className="text-sm font-extrabold text-amber-600">LKR {selectedSupplier.balance.toLocaleString()}</p>
                </div>
                <button onClick={() => { setShowLedgerModal(false); handleOpenPaymentSupplier(selectedSupplier); }}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-[10px] transition-colors cursor-pointer uppercase tracking-wider">
                  Pay Now
                </button>
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] text-gray-400 uppercase font-bold text-center">
                    <th className="py-2 px-3 text-left">Date</th>
                    <th className="py-2 px-3 text-left">Description</th>
                    <th className="py-2 px-3 text-right">Debit</th>
                    <th className="py-2 px-3 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-655 font-medium">
                  {ledgerData.map(l => (
                    <tr key={l.id} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3 text-left font-sans text-[10px] text-gray-400">{l.date}</td>
                      <td className="py-2.5 px-3 text-left font-bold text-gray-800">{l.description}</td>
                      <td className="py-2.5 px-3 text-right text-gray-650">{l.debit > 0 ? `LKR ${l.debit.toLocaleString()}` : '—'}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-600 font-bold">{l.credit > 0 ? `LKR ${l.credit.toLocaleString()}` : '—'}</td>
                    </tr>
                  ))}
                  {ledgerData.length === 0 && (
                    <tr><td colSpan="4" className="text-center py-6 text-gray-400 font-bold">No transactions logged</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Purchase History Modal */}
      {showPurchaseHistoryModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowPurchaseHistoryModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <div className="text-center w-full pr-6">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">Purchase History</h3>
                <p className="text-[10px] text-gray-400 font-bold capitalize mt-0.5">{selectedSupplier.name}</p>
              </div>
              <button type="button" onClick={() => setShowPurchaseHistoryModal(false)} className="text-gray-400 hover:text-gray-600 absolute right-6"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {supplierPurchaseHistory.length === 0 ? (
                <p className="text-center py-10 text-xs text-gray-400 font-bold">No purchase orders recorded for this supplier</p>
              ) : (
                supplierPurchaseHistory.map((po) => {
                  const isOpen = expandedPurchaseId === po.id;
                  const items = po.itemsList || [];
                  return (
                    <div key={po.id} className="border border-gray-100 rounded-2xl overflow-hidden bg-white shadow-sm">
                      <button
                        type="button"
                        onClick={() => setExpandedPurchaseId(isOpen ? null : po.id)}
                        className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50/80 transition-colors cursor-pointer text-left"
                      >
                        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                          <Package size={16} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-gray-900">{po.id}</span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full border font-bold uppercase ${poStatusClass(po.status)}`}>
                              {po.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                            {new Date(po.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            {po.expectedDate ? ` · Expected ${new Date(po.expectedDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-gray-900">{fmtCurrency(po.amount)}</p>
                          <p className="text-[9px] text-gray-400 font-semibold">{items.length} item{items.length !== 1 ? "s" : ""}</p>
                        </div>
                        <ChevronDown size={16} className={`text-gray-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 border-t border-gray-50 bg-gray-50/40 space-y-3">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[10px]">
                            <div>
                              <p className="text-gray-400 font-bold uppercase tracking-wider mb-0.5">Payment Terms</p>
                              <p className="font-bold text-gray-800">{po.payment_terms || "—"}</p>
                            </div>
                            <div>
                              <p className="text-gray-400 font-bold uppercase tracking-wider mb-0.5">Payment Status</p>
                              <p className="font-bold text-gray-800">{po.payment_status || "—"}</p>
                            </div>
                            <div>
                              <p className="text-gray-400 font-bold uppercase tracking-wider mb-0.5">Amount Paid</p>
                              <p className="font-bold text-emerald-700">{fmtCurrency(po.paid_amount || 0)}</p>
                            </div>
                            <div>
                              <p className="text-gray-400 font-bold uppercase tracking-wider mb-0.5">Received By</p>
                              <p className="font-bold text-gray-800">{po.received_by || "—"}</p>
                            </div>
                          </div>
                          {items.length > 0 && (
                            <div className="border border-gray-100 rounded-xl overflow-hidden bg-white">
                              <table className="w-full text-[10px]">
                                <thead>
                                  <tr className="bg-gray-100/80 text-gray-500 font-bold uppercase tracking-wider">
                                    <th className="py-2 px-3 text-left">Item</th>
                                    <th className="py-2 px-3 text-center">Qty</th>
                                    <th className="py-2 px-3 text-right">Unit Price</th>
                                    <th className="py-2 px-3 text-right">Subtotal</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                  {items.map((line) => (
                                    <tr key={line.productId}>
                                      <td className="py-2 px-3 font-bold text-gray-800">{line.name}</td>
                                      <td className="py-2 px-3 text-center text-gray-600 font-semibold">{line.quantity}</td>
                                      <td className="py-2 px-3 text-right text-gray-600">
                                        {fmtCurrency(line.quantity ? line.cost / line.quantity : line.cost)}
                                      </td>
                                      <td className="py-2 px-3 text-right font-bold text-gray-900">{fmtCurrency(line.cost)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot>
                                  <tr className="bg-purple-50/50 border-t border-purple-100/50">
                                    <td colSpan="3" className="py-2 px-3 text-right font-bold text-gray-500 uppercase text-[9px]">PO Total</td>
                                    <td className="py-2 px-3 text-right font-bold text-purple-800">{fmtCurrency(po.amount)}</td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          )}
                          {po.notes && (
                            <div className="bg-white border border-gray-100 rounded-xl px-3 py-2.5">
                              <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Notes</p>
                              <p className="text-[11px] text-gray-700 font-medium leading-relaxed">{po.notes}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Supplier Report Modal */}
      {showReportsModal && selectedSupplier && supplierReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowReportsModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
              <div className="text-center w-full pr-6">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">Supplier Report</h3>
                <p className="text-[10px] text-gray-400 font-bold capitalize mt-0.5">{selectedSupplier.name}</p>
              </div>
              <button type="button" onClick={() => setShowReportsModal(false)} className="text-gray-400 hover:text-gray-600 absolute right-6"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Total Purchases", value: fmtCurrency(supplierReport.totalValue), color: "text-purple-700" },
                  { label: "Total Paid", value: fmtCurrency(supplierReport.totalPaid), color: "text-emerald-700" },
                  { label: "Outstanding", value: fmtCurrency(Math.abs(supplierReport.outstanding)), color: supplierReport.outstanding !== 0 ? "text-amber-700" : "text-gray-700" },
                  { label: "Avg Order Value", value: fmtCurrency(supplierReport.avgOrder), color: "text-gray-900" },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-gray-50 border border-gray-100 rounded-2xl p-3.5">
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">{kpi.label}</p>
                    <p className={`text-sm font-black ${kpi.color}`}>{kpi.value}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-3">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Order Status Breakdown</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-gray-50 rounded-xl py-2.5">
                    <p className="text-lg font-black text-gray-900">{supplierReport.orderCount}</p>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">Total</p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl py-2.5">
                    <p className="text-lg font-black text-emerald-700">{supplierReport.received}</p>
                    <p className="text-[9px] text-emerald-600 font-bold uppercase">Approved</p>
                  </div>
                  <div className="bg-amber-50 rounded-xl py-2.5">
                    <p className="text-lg font-black text-amber-700">{supplierReport.pending}</p>
                    <p className="text-[9px] text-amber-600 font-bold uppercase">Pending</p>
                  </div>
                </div>
              </div>
              {supplierReport.monthEntries.length > 0 && (
                <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-3">
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Monthly Spend</p>
                  <div className="space-y-2.5">
                    {supplierReport.monthEntries.map(([month, amount]) => (
                      <div key={month}>
                        <div className="flex justify-between text-[10px] font-bold mb-1">
                          <span className="text-gray-600">{month}</span>
                          <span className="text-gray-900">{fmtCurrency(amount)}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${Math.round((amount / supplierReport.maxMonthSpend) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => { setShowReportsModal(false); handleOpenPurchaseHistory(selectedSupplier); }}
                className="w-full py-2.5 border border-purple-200 text-purple-700 bg-purple-50/30 hover:bg-purple-50 rounded-xl text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                View Full Purchase History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowDeleteModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm flex flex-col p-6 text-center text-gray-700 animate-slide-up">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-gray-900 text-sm font-black tracking-tight mb-2">Delete Supplier?</h3>
            <p className="text-xs text-gray-500 mb-6 leading-relaxed">
              Are you sure you want to delete <span className="font-bold text-gray-800 capitalize">{selectedSupplier.name}</span>? This action is permanent and cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all">Cancel</button>
              <button onClick={handleConfirmDeleteSupplier}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-lg shadow-red-600/20">Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
