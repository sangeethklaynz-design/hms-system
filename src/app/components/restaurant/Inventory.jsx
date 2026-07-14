import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { AlertTriangle, Plus, X, Search, AlertCircle, Pencil, Save } from "lucide-react";
import { createInventoryItemSchema } from "../../../validations/inventorySchema";
import { inventoryAPI } from "../../../services/api";
import { useAuth } from "../../context/AuthContext";

const categories = ["All", "Meat & Poultry", "Seafood", "Dairy", "Produce", "Dry Goods", "Spices", "Beverages"];
const categoryOptions = categories.slice(1);
const unitOptions = ["kg", "g", "liters", "ml", "units", "packs", "boxes", "bottles", "cans"];

const mapInventoryItem = (item, fallback = {}) => ({
  id: item.id || fallback.id || `inv${Date.now()}`,
  name: item.name || "",
  category: item.category || "Dairy",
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
      ) : (
        <>
      {lowStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start gap-3">
          <AlertTriangle size={15} className="text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs text-red-700 font-medium mb-1">Low Stock Alert — {lowStockItems.length} items need restocking</p>
            <div className="flex flex-wrap gap-1.5">
              {lowStockItems.map((i) => (
                <span key={i.id} className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                  {i.name} ({i.currentStock} {i.unit} left)
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total Items",  value: kpis.total,       color: "text-gray-800" },
          { label: "Low Stock",    value: kpis.lowStock,    color: "text-red-600" },
          { label: "Total Value",  value: fmtCurrency(kpis.value),  color: "text-amber-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
            <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 w-44 shadow-sm" />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {categories.map((c) => (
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
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                {["Item", "Category", "Stock", "Min Stock", "Value", "Supplier", "Notes", "Last Restocked", ""].map((h) => (
                  <th key={h} className="text-left text-[10px] text-gray-400 px-4 py-3 whitespace-nowrap uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const pct = Math.min((item.currentStock / item.minStock) * 100, 100);
                const isLow = item.currentStock < item.minStock;
                return (
                  <tr key={item.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${isLow ? "bg-red-50/50" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {isLow && <AlertTriangle size={12} className="text-red-500 shrink-0" />}
                        <span className="text-xs text-gray-800">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[10px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{item.category}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium ${isLow ? "text-red-600" : "text-gray-700"}`}>{item.currentStock} {item.unit}</span>
                        <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${pct < 80 ? "bg-red-400" : pct < 100 ? "bg-yellow-400" : "bg-emerald-400"}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{item.minStock} {item.unit}</td>
                    <td className="px-4 py-3 text-xs text-gray-600">{fmtCurrency(item.currentStock * item.costPerUnit)}</td>
                    <td className="px-4 py-3 text-[10px] text-gray-400">{item.supplier ?? "—"}</td>
                    <td className="px-4 py-3 text-[10px] text-gray-500 max-w-48">
                      <p title={item.notes || ""} className="line-clamp-2">
                        {item.notes || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[10px] text-gray-400">{item.lastRestocked ?? "—"}</td>
                    <td className="px-4 py-3">
                      {restockId === item.id ? (
                        <div className="flex items-center gap-1">
                          <input type="number" placeholder="Qty" value={restockQty} onChange={(e) => setRestockQty(e.target.value)}
                            className="w-16 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-800 outline-none" />
                          <button onClick={() => handleRestock(item.id)} className="text-[10px] px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-200">Add</button>
                          <button onClick={() => setRestockId(null)} className="text-gray-400"><X size={12} /></button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          {isAdmin && (
                            <button onClick={() => openEdit(item)}
                              className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-200">
                              <Pencil size={11} />Edit
                            </button>
                          )}
                          <button onClick={() => setRestockId(item.id)}
                            className={`text-[10px] px-2.5 py-1 rounded-lg transition-all ${isLow ? "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" : "bg-gray-50 text-gray-400 hover:bg-gray-100 border border-gray-100"}`}>
                            Restock
                          </button>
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
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Edit Inventory Item</h3>
              <button type="button" onClick={closeEdit} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <form onSubmit={saveEdit} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Item Name *</label>
                <input value={editForm.name} onChange={(e) => updateEditField("name", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.name ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.name && <p className="text-[9px] text-red-500 mt-1">{editErrors.name}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category *</label>
                <select value={editForm.category} onChange={(e) => updateEditField("category", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.category ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
                {editErrors.category && <p className="text-[9px] text-red-500 mt-1">{editErrors.category}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Unit *</label>
                <select value={editForm.unit} onChange={(e) => updateEditField("unit", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.unit ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {unitOptions.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
                {editErrors.unit && <p className="text-[9px] text-red-500 mt-1">{editErrors.unit}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Current Stock *</label>
                <input type="number" value={editForm.quantity} onChange={(e) => updateEditField("quantity", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.quantity ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.quantity && <p className="text-[9px] text-red-500 mt-1">{editErrors.quantity}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Cost per Unit (Rs.) *</label>
                <input type="number" value={editForm.costPrice} onChange={(e) => updateEditField("costPrice", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.costPrice ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.costPrice && <p className="text-[9px] text-red-500 mt-1">{editErrors.costPrice}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Selling Price (Rs.) *</label>
                <input type="number" value={editForm.sellingPrice} onChange={(e) => updateEditField("sellingPrice", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.sellingPrice ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.sellingPrice && <p className="text-[9px] text-red-500 mt-1">{editErrors.sellingPrice}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Reorder Level *</label>
                <input type="number" value={editForm.reorderLevel} onChange={(e) => updateEditField("reorderLevel", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.reorderLevel ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.reorderLevel && <p className="text-[9px] text-red-500 mt-1">{editErrors.reorderLevel}</p>}
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Supplier</label>
                <input value={editForm.supplier} onChange={(e) => updateEditField("supplier", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.supplier ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.supplier && <p className="text-[9px] text-red-500 mt-1">{editErrors.supplier}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Location</label>
                <input value={editForm.location} onChange={(e) => updateEditField("location", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.location ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.location && <p className="text-[9px] text-red-500 mt-1">{editErrors.location}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Expiry Date</label>
                <input type="date" value={editForm.expiryDate} onChange={(e) => updateEditField("expiryDate", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${editErrors.expiryDate ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.expiryDate && <p className="text-[9px] text-red-500 mt-1">{editErrors.expiryDate}</p>}
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Notes</label>
                <textarea value={editForm.notes} onChange={(e) => updateEditField("notes", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all resize-none ${editErrors.notes ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {editErrors.notes && <p className="text-[9px] text-red-500 mt-1">{editErrors.notes}</p>}
              </div>
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={closeEdit} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
                <button type="submit" disabled={savingEdit}
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs disabled:opacity-40 flex items-center justify-center gap-1.5">
                  <Save size={13} />{savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Add Inventory Item</h3>
              <button type="button" onClick={() => {
                setShowAdd(false);
                reset();
              }} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Item Name *</label>
                <input placeholder="e.g. Chicken Breast"
                  {...register("name")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.name ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.name && <p className="text-[9px] text-red-500 mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category *</label>
                <select {...register("category")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.category ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
                {errors.category && <p className="text-[9px] text-red-500 mt-1">{errors.category.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Unit *</label>
                <select {...register("unit")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.unit ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                  {unitOptions.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
                </select>
                {errors.unit && <p className="text-[9px] text-red-500 mt-1">{errors.unit.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Current Stock *</label>
                <input type="number"
                  {...register("quantity", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.quantity ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.quantity && <p className="text-[9px] text-red-500 mt-1">{errors.quantity.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Cost per Unit (Rs.) *</label>
                <input type="number" placeholder="0.00"
                  {...register("costPrice", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.costPrice ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.costPrice && <p className="text-[9px] text-red-500 mt-1">{errors.costPrice.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Selling Price (Rs.) *</label>
                <input type="number" placeholder="0.00"
                  {...register("sellingPrice", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.sellingPrice ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.sellingPrice && <p className="text-[9px] text-red-500 mt-1">{errors.sellingPrice.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Reorder Level *</label>
                <input type="number" placeholder="0"
                  {...register("reorderLevel", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.reorderLevel ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.reorderLevel && <p className="text-[9px] text-red-500 mt-1">{errors.reorderLevel.message}</p>}
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Supplier</label>
                <input placeholder="Supplier name"
                  {...register("supplier")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.supplier ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.supplier && <p className="text-[9px] text-red-500 mt-1">{errors.supplier.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Location</label>
                <input placeholder="Store room / shelf"
                  {...register("location")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.location ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.location && <p className="text-[9px] text-red-500 mt-1">{errors.location.message}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Expiry Date</label>
                <input type="date"
                  {...register("expiryDate")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.expiryDate ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.expiryDate && <p className="text-[9px] text-red-500 mt-1">{errors.expiryDate.message}</p>}
              </div>
              <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Notes</label>
                <textarea placeholder="Optional notes"
                  {...register("notes")}
                  className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all resize-none ${errors.notes ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                {errors.notes && <p className="text-[9px] text-red-500 mt-1">{errors.notes.message}</p>}
              </div>
              <div className="col-span-2 flex gap-3 mt-2">
                <button type="button" onClick={() => {
                  setShowAdd(false);
                  reset();
                }} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs disabled:opacity-40">
                  {isSubmitting ? "Adding..." : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
