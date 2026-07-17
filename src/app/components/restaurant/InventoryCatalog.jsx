import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { AlertTriangle, Plus, X, Search, AlertCircle, Pencil, Save, MoreVertical, Tag, Eye, Package, ChevronDown, TrendingDown, Trash2 } from "lucide-react";
import { createInventoryItemSchema, INVENTORY_DEPARTMENTS } from "../../../validations/inventorySchema";
import { inventoryAPI } from "../../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useLocation, useNavigate } from "react-router";

const categories = ["All", "Meat & Poultry", "Seafood", "Dairy", "Produce", "Dry Goods", "Spices", "Beverages"];
const categoryOptions = categories.slice(1);
const unitOptions = ["kg", "g", "liters", "ml", "units", "packs", "boxes", "bottles", "cans"];

const mapInventoryItem = (item, fallback = {}) => ({
  id: item.id || fallback.id || `inv${Date.now()}`,
  name: item.name || "",
  brand: item.brand || fallback.brand || "",
  sku: item.sku || fallback.sku || "",
  itemCode: item.item_code || item.itemCode || fallback.itemCode || "",
  barcode: item.barcode || fallback.barcode || "",
  category: item.category || "Dairy",
  department: item.department || fallback.department || "Kitchen",
  unit: item.measurement_unit || item.unit || fallback.unit || "kg",
  currentStock: Number(item.current_stock ?? item.quantity ?? fallback.currentStock ?? 0),
  minStock: Number(item.min_stock ?? item.reorder_level ?? fallback.minStock ?? 10),
  costPerUnit: Number(item.cost_per_unit ?? item.cost_price ?? fallback.costPerUnit ?? 0),
  sellingPrice: Number(item.selling_price ?? item.sellingPrice ?? fallback.sellingPrice ?? 0),
  supplier: item.supplier || "",
  location: item.location || "",
  expiryDate: item.expiry_date || item.expiryDate || "",
  notes: item.notes || "",
  lastRestocked: item.last_restocked || fallback.lastRestocked || "",
});

const toInventoryPayload = (data) => ({
  name: data.name,
  category: data.category,
  department: data.department,
  measurement_unit: data.unit,
  current_stock: Number(data.quantity || 0),
  cost_per_unit: Number(data.costPrice || 0),
  selling_price: Number(data.sellingPrice || 0),
  min_stock: Number(data.reorderLevel || 0),
  supplier: data.supplier || "",
  location: data.location || "",
  expiry_date: data.expiryDate || null,
  notes: data.notes || "",
});

function StockBadge({ item }) {
  const pct = (item.currentStock / item.minStock) * 100;
  if (pct < 80) return <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">Low Stock</span>;
  if (pct < 120) return <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-yellow-50 text-yellow-600 border border-yellow-200">OK</span>;
  return <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">Good</span>;
}

export function Inventory() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const [items, setItems] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, lowStock: 0, value: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [catFilter, setCatFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [restockId, setRestockId] = useState(null);
  const [restockQty, setRestockQty] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [viewItem, setViewItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [detailForm, setDetailForm] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState(location.pathname.endsWith("/settings") ? "settings" : "catalog"); 
  const [selectedEditField, setSelectedEditField] = useState(null);
  const [selectedViewField, setSelectedViewField] = useState(null);
  const [newCategoryOption, setNewCategoryOption] = useState("");
  const [activeFieldMenuId, setActiveFieldMenuId] = useState(null);

  useEffect(() => {
    setActiveSubTab(location.pathname.endsWith("/settings") ? "settings" : "catalog");
  }, [location.pathname]);

  const [fields, setFields] = useState([
    {
      id: "product_name",
      name: "Product Name",
      type: "text",
      key: "product_name",
      required: true,
      unique: false,
      searchable: true,
      description: "The primary name of the product or inventory item.",
      placeholder: "e.g. Tomato Sauce",
      options: []
    },
    {
      id: "brand",
      name: "Brand",
      type: "text",
      key: "brand",
      required: false,
      unique: false,
      searchable: true,
      description: "The brand or manufacturer of the item.",
      placeholder: "e.g. Heinz, Knorr",
      options: []
    },
    {
      id: "sku",
      name: "SKU",
      type: "text",
      key: "sku",
      required: true,
      unique: true,
      searchable: true,
      description: "Stock Keeping Unit - a unique identifier for the item.",
      placeholder: "e.g. SKU-12345",
      options: []
    },
    {
      id: "category",
      name: "Category",
      type: "select",
      key: "category",
      required: true,
      unique: false,
      searchable: true,
      description: "The organization category of the inventory item.",
      placeholder: "",
      options: ["Meat & Poultry", "Seafood", "Dairy", "Produce", "Dry Goods", "Spices", "Beverages"]
    },
    {
      id: "department",
      name: "Department",
      type: "select",
      key: "department",
      required: true,
      unique: false,
      searchable: true,
      description: "The department that owns or consumes this inventory item.",
      placeholder: "Select Department",
      options: [...INVENTORY_DEPARTMENTS]
    },
    {
      id: "cost_price",
      name: "Cost Price",
      type: "number",
      key: "cost_price",
      required: true,
      unique: false,
      searchable: false,
      description: "The item purchase cost per unit.",
      placeholder: "e.g. 150.00",
      options: []
    },
    {
      id: "selling_price",
      name: "Selling Price",
      type: "number",
      key: "selling_price",
      required: true,
      unique: false,
      searchable: false,
      description: "The item sales price per unit.",
      placeholder: "e.g. 200.00",
      options: []
    },
    {
      id: "reorder_level",
      name: "Reorder Level",
      type: "number",
      key: "reorder_level",
      required: true,
      unique: false,
      searchable: false,
      description: "Minimum stock quantity before reorder trigger.",
      placeholder: "e.g. 10",
      options: []
    },
    {
      id: "supplier",
      name: "Supplier",
      type: "text",
      key: "supplier",
      required: false,
      unique: false,
      searchable: true,
      description: "The default supplier for restocking operations.",
      placeholder: "e.g. Keells Distributors",
      options: []
    }
  ]);

  const categoryField = fields.find(f => f.key === "category");
  const dynamicCategories = ["All", ...(categoryField?.options || [])];
  const dynamicCategoryOptions = categoryField?.options || [];

  const handleSaveFieldEdit = (e) => {
    e.preventDefault();
    setFields(prev => prev.map(f => f.key === selectedEditField.key ? selectedEditField : f));
    setSelectedEditField(null);
  };

  const handleUpdateItemDetail = async (e) => {
    e.preventDefault();
    if (!detailForm || !viewItem) return;

    try {
      const payload = {
        name: detailForm.name,
        brand: detailForm.brand,
        sku: detailForm.sku,
        category: detailForm.category,
        department: detailForm.department,
        unit: detailForm.unit,
        quantity: Number(detailForm.quantity || 0),
        costPrice: Number(detailForm.costPrice || 0),
        sellingPrice: Number(detailForm.sellingPrice || 0),
        reorderLevel: Number(detailForm.reorderLevel || 0),
        supplier: detailForm.supplier,
        notes: detailForm.notes,
        barcode: detailForm.barcode,
        itemCode: detailForm.itemCode
      };

      const response = await inventoryAPI.update(viewItem.id, payload);
      const updated = mapInventoryItem(response.data || payload, {
        ...viewItem,
        id: viewItem.id,
        sku: detailForm.sku,
        brand: detailForm.brand,
        itemCode: detailForm.itemCode,
        barcode: detailForm.barcode,
        lastRestocked: viewItem.lastRestocked,
      });

      setItems((prev) => prev.map((item) => (item.id === viewItem.id ? updated : item)));
      setViewItem(null);
      setDetailForm(null);
      fetchInventory();
    } catch (err) {
      console.error('Error updating inventory item details:', err);
      setError(err.message || 'Failed to update inventory item');
    }
  };

  // Fetch inventory on mount
  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await inventoryAPI.getAll();
      if (response.success || (response.data && Array.isArray(response.data))) {
        const invData = Array.isArray(response.data) ? response.data : response.data || [];
        const mapped = invData.map(mapInventoryItem);
        setItems(mapped);
        
        // Calculate KPIs
        const lowStock = mapped.filter(i => i.currentStock < i.minStock).length;
        const totalValue = mapped.reduce((sum, i) => sum + (i.currentStock * i.costPerUnit), 0);
        setKpis({
          total: mapped.length,
          lowStock,
          value: totalValue,
        });
      }
    } catch (err) {
      console.error('Error fetching inventory:', err);
      setError('Failed to load inventory items');
    } finally {
      setLoading(false);
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(createInventoryItemSchema),
    defaultValues: {
      name: "",
      category: "Dairy",
      department: "Kitchen",
      quantity: 0,
      unit: "kg",
      costPrice: 0,
      sellingPrice: 0,
      reorderLevel: 10,
      supplier: "",
      location: "",
      expiryDate: "",
      notes: "",
    },
  });

  const filtered = items.filter((i) => {
    const matchCat = catFilter === "All" || i.category === catFilter;
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const lowStockItems = items.filter((i) => i.currentStock < i.minStock);

  const handleRestock = async (id) => {
    const qty = parseFloat(restockQty);
    if (isNaN(qty) || qty <= 0) return;
    try {
      await inventoryAPI.restock(id, qty);
      setItems((prev) => prev.map((i) => i.id === id ? { ...i, currentStock: i.currentStock + qty, lastRestocked: new Date().toISOString().slice(0, 10) } : i));
      setRestockId(null);
      setRestockQty("");
    } catch (err) {
      console.error('Error restocking:', err);
      setError('Failed to restock item');
    }
  };

  const onSubmit = async (data) => {
    try {
      const itemData = toInventoryPayload(data);
      const response = await inventoryAPI.create(itemData);
      const created = response.data || itemData;
      setItems((prev) => [...prev, mapInventoryItem(created, { lastRestocked: new Date().toISOString().slice(0, 10) })]);
      setShowAdd(false);
      reset();
    } catch (err) {
      console.error('Full error object:', err);
      console.error('Error creating inventory item:', err);
      const errorMsg = err?.message || JSON.stringify(err) || 'Failed to create inventory item';
      setError(errorMsg);
    }
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setEditForm({
      name: item.name,
      category: item.category,
      department: item.department || "Kitchen",
      quantity: item.currentStock,
      unit: item.unit,
      costPrice: item.costPerUnit,
      sellingPrice: item.sellingPrice,
      reorderLevel: item.minStock,
      supplier: item.supplier || "",
      location: item.location || "",
      expiryDate: item.expiryDate ? String(item.expiryDate).slice(0, 10) : "",
      notes: item.notes || "",
    });
    setEditErrors({});
  };

  const closeEdit = () => {
    setEditingItem(null);
    setEditForm(null);
    setEditErrors({});
  };

  const updateEditField = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
    setEditErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem || !editForm) return;

    const parsed = createInventoryItemSchema.safeParse({
      ...editForm,
      quantity: Number(editForm.quantity || 0),
      costPrice: Number(editForm.costPrice || 0),
      sellingPrice: Number(editForm.sellingPrice || 0),
      reorderLevel: Number(editForm.reorderLevel || 0),
    });

    if (!parsed.success) {
      const fieldErrors = {};
      parsed.error.errors.forEach((err) => {
        fieldErrors[err.path[0]] = err.message;
      });
      setEditErrors(fieldErrors);
      return;
    }

    try {
      setSavingEdit(true);
      const payload = toInventoryPayload(parsed.data);
      const response = await inventoryAPI.update(editingItem.id, payload);
      const updated = mapInventoryItem(response.data || payload, {
        ...editingItem,
        id: editingItem.id,
        lastRestocked: editingItem.lastRestocked,
      });
      setItems((prev) => prev.map((item) => (item.id === editingItem.id ? updated : item)));
      closeEdit();
      fetchInventory();
    } catch (err) {
      console.error('Error updating inventory item:', err);
      setError(err.message || 'Failed to update inventory item');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="p-5 space-y-4">


      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-red-600 text-xs">
          <AlertCircle size={14} />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center text-gray-400 text-sm">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mb-2"></div>
            <p>Loading inventory...</p>
          </div>
        </div>
      ) : activeSubTab === "catalog" ? (
        <>

      {/* Removed KPI cards */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 w-44 shadow-sm" />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {dynamicCategories.map((c) => (
              <button key={c} onClick={() => setCatFilter(c)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${catFilter === c ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
          <Plus size={13} />Add Item
        </button>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">SKU</th>
                <th className="py-3 px-4 text-center">Product</th>
                <th className="py-3 px-4 text-center">Category</th>
                <th className="py-3 px-4 text-center">Department</th>
                <th className="py-3 px-4 text-center">Price</th>
                <th className="py-3 px-4 text-center">Stock</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filtered.map((item, index) => {
                const sku = item.sku || `${(item.category || "GEN").slice(0, 3).toUpperCase()}-${(item.name || "ITM").replace(/\s+/g, "").slice(0, 3).toUpperCase()}-${String(index + 1).padStart(3, "0")}`;
                const isLow = item.currentStock < item.minStock;
                return (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 text-gray-400 font-sans text-center">{sku}</td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 text-center">{item.name}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50/80 border border-blue-100/60 text-blue-600 font-semibold text-[10px]">
                        <Tag size={10} className="stroke-[2.5]" />
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 text-[10px] font-bold border border-slate-100/30">
                        {item.department || "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex flex-col items-center justify-center leading-tight">
                        <span className="text-[9px] font-bold text-gray-500 uppercase">LKR</span>
                        <span className="font-bold text-gray-900">{item.costPerUnit.toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`font-bold text-[13px] ${isLow ? "text-rose-500" : "text-blue-500"}`}>
                        {item.currentStock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {restockId === item.id ? (
                        <div className="flex items-center gap-1 justify-center">
                          <input type="number" placeholder="Qty" value={restockQty} onChange={(e) => setRestockQty(e.target.value)}
                            className="w-16 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-800 outline-none" />
                          <button onClick={() => handleRestock(item.id)} className="text-[10px] px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-200 cursor-pointer">Add</button>
                          <button onClick={() => setRestockId(null)} className="text-gray-400 cursor-pointer"><X size={12} /></button>
                        </div>
                      ) : (
                        <div className="flex justify-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuPosition({
                                top: rect.top + rect.height / 2,
                                left: rect.left
                              });
                              setActiveMenuId(activeMenuId === item.id ? null : item.id);
                            }}
                            className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                          >
                            <MoreVertical size={16} />
                          </button>
                          {activeMenuId === item.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                              <div 
                                className="fixed z-20 w-[120px] bg-white border border-gray-100 rounded-xl shadow-md py-1 text-left text-xs font-bold text-gray-700 -translate-x-[105%] -translate-y-1/2"
                                style={{ top: `${menuPosition.top}px`, left: `${menuPosition.left}px` }}
                              >
                                <button 
                                  onClick={() => { 
                                    setActiveMenuId(null); 
                                    setViewItem(item); 
                                      setDetailForm({ 
                                        name: item.name,
                                        brand: item.brand || "",
                                        sku,
                                        itemCode: item.itemCode || item.id || "",
                                        category: item.category,
                                        department: item.department || "Kitchen",
                                        barcode: item.barcode || "",
                                        unit: item.unit,
                                        costPrice: item.costPerUnit,
                                        sellingPrice: item.price || item.sellingPrice || item.costPerUnit * 1.5,
                                        quantity: item.currentStock,
                                        reorderLevel: item.minStock,
                                        supplier: item.supplier || "",
                                        notes: item.notes || ""
                                      }); 
                                  }}
                                  className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-purple-600 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                >
                                  <Eye size={12} className="text-purple-500" /> View Details
                                </button>
                                {isAdmin && (
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      setItemToDelete(item); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-red-50/50 flex items-center gap-1.5 text-red-655 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                  >
                                    <Trash2 size={12} className="text-red-500" /> Delete
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editingItem && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={closeEdit} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto text-gray-700 animate-slide-up">
<h3 className="text-gray-900 text-base sm:text-lg font-bold text-center tracking-tight">Edit Inventory Item</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-6">Item ID: {editingItem.id}</p>
            
            <form onSubmit={saveEdit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Item Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => updateEditField("name", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold transition-all ${editErrors.name ? "border-red-400" : "border-gray-205"}`}
                />
                {editErrors.name && <p className="text-[9px] text-red-500 mt-1">{editErrors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-505 uppercase tracking-wider mb-1.5 font-bold">Category *</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => updateEditField("category", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold"
                  >
                    {dynamicCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Department *</label>
                  <select
                    value={editForm.department}
                    onChange={(e) => updateEditField("department", e.target.value)}
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold ${editErrors.department ? "border-red-400" : "border-gray-205"}`}
                  >
                    {INVENTORY_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  {editErrors.department && <p className="text-[9px] text-red-500 mt-1">{editErrors.department}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Measurement Unit *</label>
                <select
                  value={editForm.unit}
                  onChange={(e) => updateEditField("unit", e.target.value)}
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold"
                >
                  {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Cost Price *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editForm.costPrice}
                    onChange={(e) => updateEditField("costPrice", Number(e.target.value))}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${editErrors.costPrice ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Selling Price *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editForm.sellingPrice}
                    onChange={(e) => updateEditField("sellingPrice", Number(e.target.value))}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${editErrors.sellingPrice ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Quantity *</label>
                  <input
                    type="number"
                    required
                    value={editForm.quantity}
                    onChange={(e) => updateEditField("quantity", Number(e.target.value))}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${editErrors.quantity ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
              </div>
              {editErrors.sellingPrice && <p className="text-[9px] text-red-500">{editErrors.sellingPrice}</p>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Safety Limit *</label>
                  <input
                    type="number"
                    required
                    value={editForm.reorderLevel}
                    onChange={(e) => updateEditField("reorderLevel", Number(e.target.value))}
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${editErrors.reorderLevel ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier *</label>
                  <select
                    value={editForm.supplier}
                    onChange={(e) => updateEditField("supplier", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold font-sans"
                  >
                    <option value="">Select Supplier</option>
                    <option value="coca cola">coca cola</option>
                    <option value="Araliya Amenities">Araliya Amenities</option>
                    <option value="Lanka Weaving Mills">Lanka Weaving Mills</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Special Note</label>
                <textarea
                  value={editForm.notes}
                  onChange={(e) => updateEditField("notes", e.target.value)}
                  placeholder="e.g. Needs specialized storage conditions"
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 text-xs font-semibold text-gray-700 min-h-[60px]"
                />
              </div>

              {/* ACTION FOOTER */}
              <div className="border-t border-gray-100 pt-5 mt-6 flex flex-col sm:flex-row gap-3.5 justify-between items-center w-full">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="w-full sm:flex-1 py-3 border border-gray-255 text-gray-555 hover:bg-gray-50 rounded-xl cursor-pointer text-[10px] font-bold uppercase tracking-wider text-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="w-full sm:flex-1 py-3 text-white bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-600/20 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Save size={13} /> {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => { setShowAdd(false); reset(); }} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto">
<h3 className="text-gray-900 text-base sm:text-lg font-bold text-center tracking-tight">Add Supply Item</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-6">Create a new inventory catalog item</p>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Item Name *</label>
                <input
                  type="text"
                  required
                  {...register("name")}
                  placeholder="e.g. Toiletries Kit"
                  className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold transition-all ${errors.name ? "border-red-400" : "border-gray-205"}`}
                />
                {errors.name && <p className="text-[9px] text-red-500 mt-1">{errors.name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Category *</label>
                  <select
                    {...register("category")}
                    className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold"
                  >
                    {dynamicCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Department *</label>
                  <select
                    {...register("department")}
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold ${errors.department ? "border-red-400" : "border-gray-205"}`}
                  >
                    {INVENTORY_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  {errors.department && <p className="text-[9px] text-red-500 mt-1">{errors.department.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Measurement Unit *</label>
                <select
                  {...register("unit")}
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold"
                >
                  {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Cost Price *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    {...register("costPrice", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${errors.costPrice ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Selling Price *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    {...register("sellingPrice", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${errors.sellingPrice ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Quantity *</label>
                  <input
                    type="number"
                    required
                    {...register("quantity", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${errors.quantity ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
              </div>
              {errors.sellingPrice && <p className="text-[9px] text-red-500">{errors.sellingPrice.message}</p>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Safety Limit *</label>
                  <input
                    type="number"
                    required
                    {...register("reorderLevel", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-purple-500 font-semibold ${errors.reorderLevel ? "border-red-400" : "border-gray-205"}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier *</label>
                  <select
                    {...register("supplier")}
                    className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-purple-500 font-semibold font-sans"
                  >
                    <option value="">Select Supplier</option>
                    <option value="coca cola">coca cola</option>
                    <option value="Araliya Amenities">Araliya Amenities</option>
                    <option value="Lanka Weaving Mills">Lanka Weaving Mills</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Special Note</label>
                <textarea
                  {...register("notes")}
                  placeholder="e.g. Needs specialized storage conditions"
                  className="w-full bg-gray-50 border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:bg-white focus:border-purple-500 text-xs font-semibold text-gray-700 min-h-[60px]"
                />
              </div>

              {/* ACTION FOOTER */}
              <div className="border-t border-gray-100 pt-5 mt-6 flex flex-col sm:flex-row gap-3.5 justify-between items-center w-full">
                <button
                  type="button"
                  onClick={() => { setShowAdd(false); reset(); }}
                  className="w-full sm:flex-1 py-3 border border-gray-255 text-gray-555 hover:bg-gray-50 rounded-xl cursor-pointer text-[10px] font-bold uppercase tracking-wider text-center transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:flex-1 py-3 text-white bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-600/20 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? "Adding..." : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      ) : (
        /* Settings Tab UI */
        <>
          {/* Header bar container on separate container as in screenshot 2 */}
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Package size={20} />
              </div>
              <div>
                <h3 className="text-gray-900 text-sm font-bold flex items-center gap-2">
                  Product Field Settings
                </h3>
                <p className="text-[10px] text-gray-400 font-medium mt-0.5">Configure which fields you want to use for your products</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button type="button" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-200 text-purple-600 bg-purple-50/30 text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                <span>Pre-made Fields</span>
              </button>
              <button 
                type="button" 
                onClick={() => {
                  setSelectedEditField({
                    name: "",
                    key: `custom_${Date.now()}`,
                    type: "text",
                    required: false,
                    unique: false,
                    searchable: false,
                    description: "",
                    placeholder: "",
                    defaultValue: "",
                    options: []
                  });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-lg shadow-purple-600/10"
              >
                <Plus size={11} /> Add Custom Field
              </button>
            </div>
          </div>

          {/* Fields list in separate container */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
            {fields.map((field) => {
              const isRequired = field.required;
              const isUnique = field.unique;
              const hasOptions = field.type === "select";

              return (
                <div 
                  key={field.key} 
                  className={`flex items-center justify-between p-4 border rounded-2xl transition-all ${
                    field.required 
                      ? "bg-purple-50/10 border-purple-100/70" 
                      : "bg-white border-gray-150 hover:bg-gray-50/20"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <input 
                      type="checkbox" 
                      checked={!field.required} 
                      onChange={() => {
                        setFields(prev => prev.map(f => f.key === field.key ? { ...f, required: !f.required } : f));
                      }}
                      className="w-4.5 h-4.5 rounded-lg border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-900">{field.name}</span>
                        {isRequired && (
                          <span className="px-2 py-0.5 rounded-lg bg-rose-50 text-rose-600 text-[9px] font-bold border border-rose-100/50 uppercase tracking-wider">Required</span>
                        )}
                        {isUnique && (
                          <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-600 text-[9px] font-bold border border-amber-100/50 uppercase tracking-wider">Unique</span>
                        )}
                        {hasOptions && (
                          <span className="px-2 py-0.5 rounded-lg bg-cyan-50 text-cyan-600 text-[9px] font-bold border border-cyan-100/50 uppercase tracking-wider">Dropdown</span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1 font-medium max-w-md">{field.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setMenuPosition({
                          top: rect.top + rect.height / 2,
                          left: rect.left
                        });
                        setActiveFieldMenuId(activeFieldMenuId === field.key ? null : field.key);
                      }}
                      className="text-gray-400 hover:text-gray-655 p-1.5 rounded-lg cursor-pointer transition-colors"
                    >
                      <MoreVertical size={16} />
                    </button>
                    {activeFieldMenuId === field.key && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setActiveFieldMenuId(null)} />
                        <div 
                          className="fixed z-30 w-[120px] bg-white border border-gray-100 rounded-xl shadow-md py-1 text-left text-xs font-bold text-gray-700 -translate-x-[105%] -translate-y-1/2"
                          style={{ top: `${menuPosition.top}px`, left: `${menuPosition.left}px` }}
                        >
                          <button 
                            onClick={() => { setActiveFieldMenuId(null); setSelectedEditField({ ...field }); }}
                            className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-purple-600 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                          >
                            <Pencil size={12} className="text-purple-500" /> Edit Field
                          </button>
                          <button 
                            onClick={() => { setActiveFieldMenuId(null); setSelectedViewField(field); }}
                            className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-purple-600 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                          >
                            <Eye size={12} className="text-purple-500" /> View Details
                          </button>
                          <button 
                            onClick={() => {
                              setActiveFieldMenuId(null);
                              setFields(prev => prev.map(f => f.key === field.key ? { ...f, required: !f.required } : f));
                            }}
                            className="w-full px-2.5 py-1.5 hover:bg-orange-50/50 flex items-center gap-1.5 text-orange-600 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                          >
                            <AlertCircle size={12} className="text-orange-500" /> Make {field.required ? "Optional" : "Required"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {/* EDIT FIELD MODAL */}
      {selectedEditField && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setSelectedEditField(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <h3 className="text-gray-900 text-sm font-bold tracking-tight">Edit Field</h3>
              <button type="button" onClick={() => setSelectedEditField(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {/* Form Content Wrapper */}
            <form onSubmit={handleSaveFieldEdit} className="flex-1 overflow-y-auto p-6 space-y-5">
              
              {/* Basic Information Section */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold text-slate-700 tracking-wide uppercase">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Field Label / Name *</label>
                    <input 
                      type="text"
                      required
                      value={selectedEditField.name}
                      onChange={(e) => setSelectedEditField({ ...selectedEditField, name: e.target.value })}
                      className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Field Key / Identifier</label>
                    <input 
                      type="text"
                      disabled
                      value={selectedEditField.key}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 outline-none text-xs font-bold text-gray-400 cursor-not-allowed"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Field Description / Help Text</label>
                  <textarea 
                    value={selectedEditField.description || ""}
                    onChange={(e) => setSelectedEditField({ ...selectedEditField, description: e.target.value })}
                    rows={2}
                    placeholder="Enter guidance for users"
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-700 min-h-[60px]"
                  />
                </div>
              </div>

              {/* Field Type & Behavior Section */}
              <div className="space-y-3 pt-4 border-t border-gray-100">
                <h4 className="text-[11px] font-bold text-slate-700 tracking-wide uppercase">Field Type & Input Behavior</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Field Type *</label>
                    <select
                      value={selectedEditField.type}
                      onChange={(e) => setSelectedEditField({ ...selectedEditField, type: e.target.value })}
                      className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-700"
                    >
                      <option value="text">Text</option>
                      <option value="number">Number</option>
                      <option value="select">Dropdown / Select</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Placeholder Text</label>
                    <input 
                      type="text"
                      value={selectedEditField.placeholder || ""}
                      onChange={(e) => setSelectedEditField({ ...selectedEditField, placeholder: e.target.value })}
                      className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-700"
                      placeholder="e.g., 12 months"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Default Value</label>
                  <input 
                    type="text"
                    value={selectedEditField.defaultValue || ""}
                    onChange={(e) => setSelectedEditField({ ...selectedEditField, defaultValue: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-700"
                    placeholder="Optional predefined value"
                  />
                </div>
              </div>

              {/* Category Options Section */}
              {(selectedEditField.type === "select" || selectedEditField.key === "category") && (
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <h4 className="text-[11px] font-bold text-slate-700 tracking-wide uppercase">Allowed Values / Options</h4>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      placeholder="Add option"
                      value={newCategoryOption}
                      onChange={(e) => setNewCategoryOption(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newCategoryOption.trim()) {
                            setSelectedEditField({
                              ...selectedEditField,
                              options: [...(selectedEditField.options || []), newCategoryOption.trim()]
                            });
                            setNewCategoryOption("");
                          }
                        }
                      }}
                      className="flex-1 bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-700"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newCategoryOption.trim()) {
                          setSelectedEditField({
                            ...selectedEditField,
                            options: [...(selectedEditField.options || []), newCategoryOption.trim()]
                          });
                          setNewCategoryOption("");
                        }
                      }}
                      className="bg-purple-600 hover:bg-purple-700 shadow-md shadow-purple-600/10 text-white rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(selectedEditField.options || []).map((opt) => (
                      <span 
                        key={opt} 
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-50 border border-cyan-100 text-cyan-700 text-xs font-semibold"
                      >
                        {opt}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEditField({
                              ...selectedEditField,
                              options: selectedEditField.options.filter(o => o !== opt)
                            });
                          }}
                          className="hover:text-red-500 text-cyan-400 cursor-pointer font-bold text-xs"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Validation & Rules Section */}
              <div className="space-y-3 pt-4 border-t border-gray-100">
                <h4 className="text-[11px] font-bold text-slate-700 tracking-wide uppercase">Validation & Rules</h4>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={selectedEditField.required}
                      onChange={(e) => setSelectedEditField({ ...selectedEditField, required: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    Required Field
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={selectedEditField.unique}
                      onChange={(e) => setSelectedEditField({ ...selectedEditField, unique: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    Unique Value
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={selectedEditField.searchable}
                      onChange={(e) => setSelectedEditField({ ...selectedEditField, searchable: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                    />
                    Searchable
                  </label>
                </div>
              </div>
              {/* Modal Actions Footer */}
              <div className="border-t border-gray-100 pt-5 mt-6 flex justify-between items-center gap-3">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedEditField(null)}
                    className="px-6 py-2.5 border border-gray-255 text-gray-700 bg-white hover:bg-gray-50 rounded-xl cursor-pointer text-xs font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const defaults = [
                        { key: "product_name", name: "Product Name", type: "text", required: true, unique: false, searchable: true, description: "The primary name of the product or inventory item.", placeholder: "e.g. Tomato Sauce" },
                        { key: "brand", name: "Brand", type: "text", required: false, unique: false, searchable: true, description: "The brand or manufacturer name.", placeholder: "e.g. Del Monte" },
                        { key: "sku", name: "SKU", type: "text", required: true, unique: true, searchable: true, description: "Stock Keeping Unit unique code.", placeholder: "e.g. TOM-SAU-01" },
                        { key: "category", name: "Category", type: "select", required: true, unique: false, searchable: true, description: "The category grouping of the supply.", placeholder: "Select Category", options: ["Meat & Poultry", "Seafood", "Dairy", "Produce", "Dry Goods", "Spices", "Beverages"] },
                        { key: "cost_price", name: "Cost Price", type: "number", required: true, unique: false, searchable: false, description: "Purchase price per unit.", placeholder: "e.g. 150.00" },
                        { key: "selling_price", name: "Selling Price", type: "number", required: true, unique: false, searchable: false, description: "Retail price per unit.", placeholder: "e.g. 200.00" },
                        { key: "reorder_level", name: "Reorder Level", type: "number", required: true, unique: false, searchable: false, description: "Minimum quantity threshold before restock alert.", placeholder: "e.g. 10" },
                        { key: "supplier", name: "Supplier", type: "select", required: true, unique: false, searchable: true, description: "The default supplier for restocking operations.", placeholder: "Select Supplier", options: ["coca cola", "Araliya Amenities", "Lanka Weaving Mills"] }
                      ];
                      const matched = defaults.find(d => d.key === selectedEditField.key);
                      if (matched) {
                        setSelectedEditField({ ...selectedEditField, name: matched.name, description: matched.description, type: matched.type, placeholder: matched.placeholder, required: matched.required, unique: matched.unique, searchable: matched.searchable, options: matched.options || [] });
                      }
                    }}
                    className="px-6 py-2.5 border border-gray-255 text-gray-700 bg-white hover:bg-gray-50 rounded-xl cursor-pointer text-xs font-bold transition-colors"
                  >
                    Reset
                  </button>
                </div>
                <button
                  type="submit"
                  className="px-10 py-2.5 text-white bg-purple-600 hover:bg-purple-700 shadow-md shadow-purple-600/10 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Update Field
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW FIELD DETAILS MODAL */}
      {selectedViewField && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setSelectedViewField(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto">
            <h3 className="text-gray-900 text-base font-bold mb-4 pb-2 border-b border-b-gray-100 flex justify-between items-center">
              <span>Field Details</span>
              <button onClick={() => setSelectedViewField(null)} className="text-gray-400 hover:text-gray-655"><X size={16} /></button>
            </h3>

            <div className="space-y-4">
              <div>
                <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Field Label / Name</span>
                <span className="text-gray-900 text-sm font-bold">{selectedViewField.name}</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Field Type</span>
                  <span className="text-gray-805 text-xs font-semibold capitalize">{selectedViewField.type}</span>
                </div>
                <div>
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Identifier Key</span>
                  <span className="text-gray-805 text-xs font-semibold font-mono">{selectedViewField.key}</span>
                </div>
              </div>
              <div>
                <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Description</span>
                <p className="text-gray-700 text-xs font-medium bg-gray-50 p-2.5 rounded-xl border border-gray-100">{selectedViewField.description || "No description provided."}</p>
              </div>
              {selectedViewField.type === "select" && (
                <div>
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Allowed Options / Values</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {(selectedViewField.options || []).map(opt => (
                      <span key={opt} className="px-2.5 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[10px] font-bold border border-gray-200">
                        {opt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 text-center">
                <div>
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Required</span>
                  <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                    selectedViewField.required ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-gray-50 text-gray-400 border-gray-150"
                  }`}>
                    {selectedViewField.required ? "YES" : "NO"}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Unique</span>
                  <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                    selectedViewField.unique ? "bg-purple-50 text-purple-600 border-purple-100" : "bg-gray-50 text-gray-400 border-gray-150"
                  }`}>
                    {selectedViewField.unique ? "YES" : "NO"}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Searchable</span>
                  <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold border ${
                    selectedViewField.searchable ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-gray-50 text-gray-400 border-gray-150"
                  }`}>
                    {selectedViewField.searchable ? "YES" : "NO"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedViewField(null)}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center shadow-lg shadow-purple-600/20 cursor-pointer mt-6 transition-all"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
      {/* View Item Details Modal Overlay */}
      {viewItem && detailForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => { setViewItem(null); setDetailForm(null); }} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white relative">
              <div className="w-full text-center">
                <h3 className="text-gray-900 text-sm font-bold tracking-tight">Product Details</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">SKU: {detailForm.sku || "—"}</p>
              </div>
              <button type="button" onClick={() => { setViewItem(null); setDetailForm(null); }} className="text-gray-400 hover:text-gray-655 absolute right-6"><X size={16} /></button>
            </div>

            <form onSubmit={handleUpdateItemDetail} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Product Name */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={detailForm.name}
                    onChange={(e) => setDetailForm({ ...detailForm, name: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Brand</label>
                  <input
                    type="text"
                    value={detailForm.brand}
                    onChange={(e) => setDetailForm({ ...detailForm, brand: e.target.value })}
                    placeholder="e.g. Del Monte"
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* SKU */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">SKU</label>
                  <input
                    type="text"
                    value={detailForm.sku}
                    onChange={(e) => setDetailForm({ ...detailForm, sku: e.target.value })}
                    placeholder="e.g. TOM-SAU-01"
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Item Code */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Item Code</label>
                  <input
                    type="text"
                    placeholder="Enter item code"
                    value={detailForm.itemCode}
                    onChange={(e) => setDetailForm({ ...detailForm, itemCode: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Category</label>
                  <select
                    value={detailForm.category}
                    onChange={(e) => setDetailForm({ ...detailForm, category: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold cursor-pointer"
                  >
                    {dynamicCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Department</label>
                  <select
                    value={detailForm.department || "Kitchen"}
                    onChange={(e) => setDetailForm({ ...detailForm, department: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold cursor-pointer"
                  >
                    {INVENTORY_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                {/* Barcode */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Barcode</label>
                  <input
                    type="text"
                    placeholder="Enter barcode"
                    value={detailForm.barcode}
                    onChange={(e) => setDetailForm({ ...detailForm, barcode: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Unit */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Unit</label>
                  <select
                    value={detailForm.unit}
                    onChange={(e) => setDetailForm({ ...detailForm, unit: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold cursor-pointer"
                  >
                    <option value="units">units</option>
                    <option value="kg">kg</option>
                    <option value="liters">liters</option>
                    <option value="packs">packs</option>
                    <option value="bottles">bottles</option>
                    <option value="boxes">boxes</option>
                  </select>
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Current Stock</label>
                  <input
                    type="number"
                    value={detailForm.quantity}
                    onChange={(e) => setDetailForm({ ...detailForm, quantity: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Cost Price */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Cost Price (LKR)</label>
                  <input
                    type="number"
                    step="any"
                    value={detailForm.costPrice}
                    onChange={(e) => setDetailForm({ ...detailForm, costPrice: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Selling Price (LKR)</label>
                  <input
                    type="number"
                    step="any"
                    value={detailForm.sellingPrice}
                    onChange={(e) => setDetailForm({ ...detailForm, sellingPrice: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Safety Limit */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Safety Limit / Reorder Level</label>
                  <input
                    type="number"
                    value={detailForm.reorderLevel}
                    onChange={(e) => setDetailForm({ ...detailForm, reorderLevel: Number(e.target.value) })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold"
                  />
                </div>

                {/* Supplier */}
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier</label>
                  <select
                    value={detailForm.supplier}
                    onChange={(e) => setDetailForm({ ...detailForm, supplier: e.target.value })}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 text-xs text-gray-800 outline-none focus:border-purple-500 font-semibold cursor-pointer"
                  >
                    <option value="">Select Supplier</option>
                    <option value="coca cola">coca cola</option>
                    <option value="Araliya Amenities">Araliya Amenities</option>
                    <option value="Lanka Weaving Mills">Lanka Weaving Mills</option>
                  </select>
                </div>

                {/* Special Note */}
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Special Note</label>
                  <textarea
                    value={detailForm.notes}
                    onChange={(e) => setDetailForm({ ...detailForm, notes: e.target.value })}
                    rows={2}
                    className="w-full bg-white border border-gray-205 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-500 text-xs font-semibold text-gray-700 min-h-[60px]"
                  />
                </div>

              </div>

              {/* Footer Buttons */}
              <div className="border-t border-gray-100 pt-5 mt-6">
                <button
                  type="button"
                  onClick={() => { setViewItem(null); setDetailForm(null); }}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition-all cursor-pointer text-center shadow-lg shadow-purple-600/10 font-sans"
                >
                  Close
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Custom Delete Warning Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setItemToDelete(null)} />
          <div className="bg-white border border-gray-150 rounded-[28px] p-6 sm:p-8 shadow-2xl relative z-10 w-full max-w-sm text-center animate-slide-up">
            <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-100/30 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <AlertTriangle className="text-red-500" size={24} />
            </div>
            
            <h3 className="text-gray-900 text-base sm:text-lg font-bold tracking-tight">Delete Supply Item</h3>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider text-center mb-4">Warning Action Confirmation</p>

            <p className="text-xs text-gray-500 leading-relaxed font-semibold mb-6">
              Are you sure you want to delete <span className="font-bold text-gray-900">{itemToDelete.name}</span>? 
              This action will permanently remove it from the database catalog.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="flex-1 py-3 border border-gray-255 text-gray-700 bg-white hover:bg-gray-50 rounded-xl cursor-pointer text-[10px] font-bold uppercase tracking-wider text-center transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await inventoryAPI.delete(itemToDelete.id);
                    setItems(prev => prev.filter(i => i.id !== itemToDelete.id));
                    setItemToDelete(null);
                    fetchInventory();
                  } catch (err) {
                    console.error("Error deleting item:", err);
                    setError(err.message || "Failed to delete item");
                  }
                }}
                className="flex-1 py-3 text-white bg-red-500 hover:bg-red-650 shadow-lg shadow-red-500/20 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center transition-all cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
