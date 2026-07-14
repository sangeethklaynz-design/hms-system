import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { fmtCurrency } from "../data/mockData";
import { AlertTriangle, Plus, X, Search, AlertCircle, Pencil, Save, Trash2, ShieldAlert, ChevronDown, Eye, Package, TrendingDown } from "lucide-react";
import { createInventoryItemSchema } from "../../validations/inventorySchema";
import { useAuth } from "../context/AuthContext";
import { useOutletContext } from "react-router";
import { AnimatedValue } from "../hooks/useCountUp";

const categories = ["All", "Guest Amenities", "Linens & Room Supplies", "Housekeeping Supplies", "Beverages"];
const categoryOptions = categories.slice(1);
const unitOptions = ["units", "pairs", "pieces", "liters", "ml", "packs", "boxes", "bottles", "cans"];

function StockBadge({ item }) {
  const pct = (item.currentStock / item.minStock) * 100;
  if (pct < 80) return <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">Low Stock</span>;
  if (pct < 120) return <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-yellow-50 text-yellow-600 border border-yellow-200">OK</span>;
  return <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">Good</span>;
}

export function Inventory() {
  const { user } = useAuth();
  const isAdmin = user?.role === "Admin";
  const { inventoryList, setInventoryList, triggerToast } = useOutletContext();
  
  const [catFilter, setCatFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [restockId, setRestockId] = useState(null);
  const [restockQty, setRestockQty] = useState("");
  const [viewItem, setViewItem] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);

  const items = inventoryList;

  // Calculate KPIs
  const totalItemsCount = items.length;
  const lowStockCount = items.filter(i => i.currentStock < i.minStock).length;
  const totalValuation = items.reduce((sum, i) => sum + (i.currentStock * i.costPerUnit), 0);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(createInventoryItemSchema),
    defaultValues: {
      name: "",
      category: "Guest Amenities",
      quantity: 0,
      unit: "units",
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

  const handleRestockSubmit = (id) => {
    const qty = parseFloat(restockQty);
    if (isNaN(qty) || qty <= 0) return;
    
    setInventoryList((prev) => prev.map((i) => {
      if (i.id === id) {
        return {
          ...i,
          currentStock: i.currentStock + qty,
          lastRestocked: new Date().toISOString().slice(0, 10),
        };
      }
      return i;
    }));
    
    setRestockId(null);
    setRestockQty("");
    triggerToast("housekeeping", "Stock Restocked", `Added ${qty} units`);
  };

  const onSubmit = (data) => {
    const newItem = {
      id: `inv-${Date.now()}`,
      name: data.name,
      category: data.category,
      unit: data.unit,
      currentStock: Number(data.quantity || 0),
      minStock: Number(data.reorderLevel || 10),
      costPerUnit: Number(data.costPrice || 0),
      sellingPrice: Number(data.sellingPrice || 0),
      supplier: data.supplier || "",
      location: data.location || "",
      expiryDate: data.expiryDate || "",
      notes: data.notes || "",
      lastRestocked: new Date().toISOString().slice(0, 10),
    };
    
    setInventoryList((prev) => [...prev, newItem]);
    setShowAdd(false);
    reset();
    triggerToast("housekeeping", "Item Created", `${data.name} added to inventory`);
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
      expiryDate: item.expiryDate || "",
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

  const saveEdit = (e) => {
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
      const errorsMap = {};
      parsed.error.errors.forEach((err) => {
        errorsMap[err.path[0]] = err.message;
      });
      setEditErrors(errorsMap);
      return;
    }

    setInventoryList((prev) => prev.map((item) => {
      if (item.id === editingItem.id) {
        return {
          ...item,
          name: editForm.name,
          category: editForm.category,
          unit: editForm.unit,
          currentStock: Number(editForm.quantity),
          minStock: Number(editForm.reorderLevel),
          costPerUnit: Number(editForm.costPrice),
          sellingPrice: Number(editForm.sellingPrice),
          supplier: editForm.supplier,
          location: editForm.location,
          expiryDate: editForm.expiryDate,
          notes: editForm.notes,
        };
      }
      return item;
    }));
    
    closeEdit();
    triggerToast("housekeeping", "Item Updated", `${editForm.name} saved successfully`);
  };

  const handleDelete = (id, name) => {
    if (!isAdmin) return;
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      setInventoryList(prev => prev.filter(i => i.id !== id));
      triggerToast("stock", "Item Deleted", `${name} removed from inventory`);
    }
  };

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
      
      {/* Top Banner Alert for Low Stock */}
      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 shadow-sm">
          <AlertTriangle size={15} className="text-red-500 shrink-0" />
          <p className="text-[11px] text-red-700">
            <span className="font-semibold">Low stock alert:</span>{" "}
            {items.filter(i => i.currentStock < i.minStock).map(i => i.name).join(", ")} — please restock soon.
          </p>
        </div>
      )}      {/* KPI Cards Row */}
      <div className="grid grid-cols-3 gap-4">

        {/* Total Items */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-300 shadow-sm">
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Package size={16} className="text-white" />
            </div>
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 font-medium">
              All Categories
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={totalItemsCount} delay={0} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Total Items</p>
        </div>

        {/* Low Stock */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-300 shadow-sm">
          <div className="flex items-start justify-between mb-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-lg ${lowStockCount > 0 ? "bg-gradient-to-br from-red-500 to-rose-500 shadow-red-500/20" : "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/20"}`}>
              <AlertTriangle size={16} className="text-white" />
            </div>
            <span className={`flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full font-medium ${lowStockCount > 0 ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"}`}>
              {lowStockCount > 0 ? "⚠ Restock" : "✓ Healthy"}
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <AnimatedValue value={lowStockCount} delay={120} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Low Stock Items</p>
        </div>

        {/* Valuation Cost */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-all duration-300 shadow-sm">
          <div className="flex items-start justify-between mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <TrendingDown size={16} className="text-white" />
            </div>
            <span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-600 font-medium">
              Stock Value
            </span>
          </div>
          <p className="text-2xl text-gray-900 font-semibold">
            <span className="text-sm mr-0.5">Rs.</span><AnimatedValue value={totalValuation} isCurrency={true} delay={240} />
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Total Valuation</p>
        </div>

      </div>


      {/* Header bar container resembling the screenshot */}
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Inventory Items</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">Monitor and manage supply stocks, reorders, and valuations</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search bar inside view */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input 
              type="text" 
              placeholder="Search supply name..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-48 shadow-sm transition-all"
            />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <select 
              value={catFilter} 
              onChange={(e) => setCatFilter(e.target.value)}
              className="text-[10px] border border-gray-155 bg-gray-50 rounded-xl pl-3 pr-8 py-2 outline-none font-semibold text-gray-500 hover:bg-gray-100/50 focus:bg-white focus:border-amber-400 focus:ring-0 appearance-none cursor-pointer shadow-sm transition-all"
            >
              {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
              <ChevronDown size={10} />
            </div>
          </div>

          {isAdmin && (
            <button 
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-semibold px-4.5 py-2.5 rounded-full shadow-md shadow-blue-500/10 transition-all hover:-translate-y-0.5 active:translate-y-0 shrink-0 cursor-pointer"
            >
              <Plus size={12} /> Add Item
            </button>
          )}
        </div>
      </div>

      {/* Main Supplies Table */}
      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px] text-center">
                <th className="py-3 px-4 text-center">Supply Name</th>
                <th className="py-3 px-4 text-center">Category</th>
                <th className="py-3 px-4 text-center">Current Stock</th>
                <th className="py-3 px-4 text-center">Safety Limit</th>
                <th className="py-3 px-4 text-center">Unit Cost</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Supplier</th>
                <th className="py-3 px-4 text-center"></th>
                <th className="py-3 px-4 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium text-center">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-8 text-center text-gray-400">No supply items found</td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-gray-900 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {item.currentStock < item.minStock && (
                          <AlertTriangle size={12} className="text-rose-500 shrink-0 animate-pulse" />
                        )}
                        <span>{item.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 text-[10px] text-center">{item.category}</td>
                    <td className="py-3.5 px-4 font-bold text-center">
                      {(() => {
                        const pct = item.minStock > 0 ? (item.currentStock / item.minStock) * 100 : 100;
                        const progressPercent = Math.min(100, Math.max(0, (item.currentStock / Math.max(1, item.minStock * 2)) * 100));
                        let barColor = "bg-emerald-500";
                        let textColor = "text-gray-900";
                        if (pct < 80) {
                          barColor = "bg-rose-500";
                          textColor = "text-rose-600";
                        } else if (pct < 120) {
                          barColor = "bg-amber-400";
                          textColor = "text-amber-600";
                        }
                        return (
                          <div className="flex items-center justify-center gap-2">
                            <span className={textColor}>
                              {item.currentStock} <span className="text-[10px] text-gray-400 font-normal">{item.unit}</span>
                            </span>
                            <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden shrink-0">
                              <div 
                                className={`h-full rounded-full ${barColor}`} 
                                style={{ width: `${progressPercent}%` }}
                              />
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 text-center">
                      {item.minStock} <span className="text-[10px]">{item.unit}</span>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 font-semibold text-center">{fmtCurrency(item.costPerUnit)}</td>
                    <td className="py-3.5 px-4 text-center">
                      <StockBadge item={item} />
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 truncate max-w-[120px] text-center">{item.supplier || "—"}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => { setRestockId(item.id); setRestockQty(""); }}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-650 border border-emerald-100 px-2.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer"
                      >
                        Restock
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setViewItem(item)}
                        className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Item Modal Overlay */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Add Supply Item</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={15} /></button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Item Name</label>
                <input
                  type="text"
                  {...register("name")}
                  placeholder="e.g. Toiletries Kit"
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all ${errors.name ? "border-red-400" : "border-gray-200"}`}
                />
                {errors.name && <p className="text-[9px] text-red-500 mt-1">{errors.name.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category</label>
                  <select
                    {...register("category")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none"
                  >
                    {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Measurement Unit</label>
                  <select
                    {...register("unit")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none"
                  >
                    {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1">Cost Price</label>
                  <input
                    type="number"
                    step="any"
                    {...register("costPrice", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-2 py-1.5 text-xs outline-none ${errors.costPrice ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1">Selling Price</label>
                  <input
                    type="number"
                    step="any"
                    {...register("sellingPrice", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-2 py-1.5 text-xs outline-none ${errors.sellingPrice ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1">Quantity</label>
                  <input
                    type="number"
                    {...register("quantity", { valueAsNumber: true })}
                    className={`w-full bg-gray-50 border rounded-xl px-2 py-1.5 text-xs outline-none ${errors.quantity ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
              </div>
              {errors.sellingPrice && <p className="text-[9px] text-red-500">{errors.sellingPrice.message}</p>}

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Safety Limit (Reorder Level)</label>
                <input
                  type="number"
                  {...register("reorderLevel", { valueAsNumber: true })}
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none ${errors.reorderLevel ? "border-red-400" : "border-gray-200"}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Supplier</label>
                  <input
                    type="text"
                    {...register("supplier")}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Location</label>
                  <input
                    type="text"
                    {...register("location")}
                    placeholder="e.g. Shelf A"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium text-xs px-4 py-2 rounded-xl shadow-md"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Item Modal Overlay */}
      {editingItem && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={closeEdit} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
            <div className="flex justify-between items-center mb-4 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Edit Supply Item</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Item ID: {editingItem.id}</p>
              </div>
              <button onClick={closeEdit} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={saveEdit} className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Item Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => updateEditField("name", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:bg-white focus:border-blue-500 transition-all ${editErrors.name ? "border-red-400" : "border-gray-200"}`}
                />
                {editErrors.name && <p className="text-[9px] text-red-500 mt-1">{editErrors.name}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => updateEditField("category", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none"
                  >
                    {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Measurement Unit</label>
                  <select
                    value={editForm.unit}
                    onChange={(e) => updateEditField("unit", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none"
                  >
                    {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1">Cost Price</label>
                  <input
                    type="number"
                    step="any"
                    value={editForm.costPrice}
                    onChange={(e) => updateEditField("costPrice", e.target.value)}
                    className={`w-full bg-gray-50 border rounded-xl px-2 py-1.5 text-xs outline-none ${editErrors.costPrice ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1">Selling Price</label>
                  <input
                    type="number"
                    step="any"
                    value={editForm.sellingPrice}
                    onChange={(e) => updateEditField("sellingPrice", e.target.value)}
                    className={`w-full bg-gray-50 border rounded-xl px-2 py-1.5 text-xs outline-none ${editErrors.sellingPrice ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-gray-500 uppercase tracking-wider mb-1">Quantity</label>
                  <input
                    type="number"
                    value={editForm.quantity}
                    onChange={(e) => updateEditField("quantity", e.target.value)}
                    className={`w-full bg-gray-50 border rounded-xl px-2 py-1.5 text-xs outline-none ${editErrors.quantity ? "border-red-400" : "border-gray-200"}`}
                  />
                </div>
              </div>
              {editErrors.sellingPrice && <p className="text-[9px] text-red-500">{editErrors.sellingPrice}</p>}

              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Safety Limit (Reorder Level)</label>
                <input
                  type="number"
                  value={editForm.reorderLevel}
                  onChange={(e) => updateEditField("reorderLevel", e.target.value)}
                  className={`w-full bg-gray-50 border rounded-xl px-3 py-2 text-xs outline-none ${editErrors.reorderLevel ? "border-red-400" : "border-gray-200"}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Supplier</label>
                  <input
                    type="text"
                    value={editForm.supplier}
                    onChange={(e) => updateEditField("supplier", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Location</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => updateEditField("location", e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="border-t border-gray-50 pt-4 mt-4 flex justify-between items-center">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setItemToDelete(editingItem);
                      closeEdit();
                    }}
                    className="bg-red-50 hover:bg-red-100 text-red-650 border border-red-100 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    title="Delete Item"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                )}
                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={closeEdit}
                    className="px-4 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs px-5 py-2 rounded-xl shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 transition-all cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock Modal Overlay */}
      {restockId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40" onClick={() => setRestockId(null)} />
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl relative z-10 w-full max-w-sm transform transition-all duration-300 scale-100 animate-slide-up">
            <div className="flex justify-between items-center mb-4 border-b border-gray-50 pb-3">
              <h3 className="text-gray-900 text-sm font-semibold">Restock Inventory</h3>
              <button onClick={() => setRestockId(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={15} />
              </button>
            </div>
            
            {(() => {
              const item = items.find(i => i.id === restockId);
              if (!item) return null;
              return (
                <form onSubmit={(e) => { e.preventDefault(); handleRestockSubmit(item.id); }} className="space-y-4">
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3.5 flex justify-between items-center">
                    <div>
                      <p className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider">Item Details</p>
                      <h4 className="text-xs font-bold text-gray-900 mt-1">{item.name}</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5">{item.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Current Stock</p>
                      <p className="text-base font-bold text-gray-800 mt-1">
                        {item.currentStock} <span className="text-[10px] text-gray-400 font-normal">{item.unit}</span>
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-2 font-semibold">
                      Restock Quantity ({item.unit})
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="e.g. 50"
                      value={restockQty}
                      onChange={(e) => setRestockQty(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-800 outline-none focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-sans"
                      autoFocus
                      required
                      min="0.01"
                    />
                  </div>

                  <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => { setRestockId(null); setRestockQty(""); }}
                      className="px-3.5 py-2 text-xs text-gray-500 hover:text-gray-800 rounded-xl font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs px-4.5 py-2 rounded-xl shadow-md shadow-emerald-600/10 hover:shadow-emerald-600/20 transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                    >
                      Confirm Restock
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* View Item Details Modal Overlay */}
      {viewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setViewItem(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-md transform transition-all duration-300 scale-100 animate-slide-up text-gray-700">
            <div className="flex justify-between items-center mb-5 border-b border-gray-50 pb-3">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold tracking-wide">Supply Item Details</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-sans">Item ID: {viewItem.id}</p>
              </div>
              <button onClick={() => setViewItem(null)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Main Parameter Grid */}
              <div className="grid grid-cols-2 gap-4 bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs font-medium">
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Supply Name</p>
                  <p className="text-gray-900 mt-1 font-bold">{viewItem.name}</p>
                </div>
                <div>
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Category</p>
                  <p className="text-blue-600 mt-1 font-bold">{viewItem.category}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Current Stock</p>
                  <p className="text-gray-800 mt-1 font-sans font-bold">
                    {viewItem.currentStock} <span className="text-[10px] text-gray-400 font-normal">{viewItem.unit}</span>
                  </p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Safety Limit</p>
                  <p className="text-rose-500 mt-1 font-sans font-bold">
                    {viewItem.minStock} <span className="text-[10px] text-rose-300 font-normal">{viewItem.unit}</span>
                  </p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Cost Per Unit</p>
                  <p className="text-gray-800 mt-1 font-sans font-semibold">{fmtCurrency(viewItem.costPerUnit)}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Selling Price</p>
                  <p className="text-emerald-600 mt-1 font-sans font-semibold">{fmtCurrency(viewItem.price || viewItem.costPerUnit * 1.5)}</p>
                </div>
                <div className="col-span-2 border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Supplier</p>
                  <p className="text-gray-700 mt-1 font-medium">{viewItem.supplier || "—"}</p>
                </div>
                <div className="col-span-2 border-t border-gray-200/50 pt-2.5">
                  <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">Storage Location</p>
                  <p className="text-gray-750 mt-1 font-medium">{viewItem.location || "Main Warehouse"}</p>
                </div>
              </div>

              {/* Progress bar stock representation */}
              {(() => {
                const limit = viewItem.minStock || 1;
                const ratio = viewItem.currentStock / limit;
                const progressPercent = Math.min(ratio * 100, 100);
                const barColor = ratio < 0.8 ? "bg-rose-500" : ratio < 1.2 ? "bg-amber-500" : "bg-emerald-500";
                return (
                  <div className="space-y-1.5">
                    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Stock Level Gauge</span>
                    <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-gray-500">Inventory Status:</span>
                        <StockBadge item={viewItem} />
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${progressPercent}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="border-t border-gray-50 pt-4 mt-4 flex gap-2 justify-end">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setItemToDelete(viewItem);
                      setViewItem(null);
                    }}
                    className="bg-red-50 hover:bg-red-100 text-red-650 border border-red-100 font-bold px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      openEdit(viewItem);
                      setViewItem(null);
                    }}
                    className="bg-purple-50 hover:bg-purple-100 text-purple-650 border border-purple-100 font-bold px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewItem(null)}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2 rounded-full text-xs transition-colors shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Warning Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 animate-fade-in" onClick={() => setItemToDelete(null)} />
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-2xl relative z-10 w-full max-w-sm text-gray-700 transform transition-all duration-300 scale-100 animate-slide-up text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-gray-900 text-sm font-bold">Delete Supply Item</h3>
              <p className="text-[10px] text-gray-400 mt-0.5">Warning Action Confirmation</p>
            </div>

            <p className="text-xs text-gray-605 leading-relaxed my-5 font-semibold">
              Are you sure you want to delete <span className="font-bold text-gray-900">{itemToDelete.name}</span>? 
              This will permanently remove the item and its metrics from active records. This action cannot be undone.
            </p>

            <div className="flex gap-3 border-t border-gray-50 pt-4 mt-5">
              <button 
                type="button" 
                onClick={() => setItemToDelete(null)}
                className="flex-1 border border-gray-200 hover:bg-gray-50 text-gray-505 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => {
                  setInventoryList(prev => prev.filter(i => i.id !== itemToDelete.id));
                  triggerToast("stock", "Item Deleted", `${itemToDelete.name} removed from inventory`);
                  setItemToDelete(null);
                }}
                className="flex-1 bg-red-500 hover:bg-red-650 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md shadow-red-500/10 cursor-pointer"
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
