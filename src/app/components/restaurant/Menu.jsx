import { useState, useRef, useEffect } from "react";
import { Plus, Search, Star, ToggleLeft, ToggleRight, Edit2, X, Upload, Image as ImageIcon, Loader2, AlertCircle } from "lucide-react";
import { fmtCurrency } from "../data/mockData";
import { inventoryAPI, menuAPI } from "../../../services/api";

const categories = [
  { key: "all", label: "All Items" },
  { key: "starters", label: "Starters" },
  { key: "mains", label: "Mains" },
  { key: "desserts", label: "Desserts" },
  { key: "drinks", label: "Drinks" },
];

const emptyIngredient = { inventory_item_id: "", quantity_required: "" };

const mapMenuIngredients = (item) => {
  const ingredients = item.MenuIngredients || item.ingredients || [];
  return ingredients.map((ingredient) => ({
    inventory_item_id: String(ingredient.inventory_item_id || ingredient.inventoryItemId || ingredient.InventoryItem?.id || ""),
    quantity_required: Number(ingredient.quantity_required || ingredient.quantityRequired || 0),
    name: ingredient.InventoryItem?.name || ingredient.name || "",
    unit: ingredient.InventoryItem?.measurement_unit || ingredient.unit || "",
  })).filter((ingredient) => ingredient.inventory_item_id);
};

const formatIngredient = (ingredient, inventoryItems = []) => {
  const inventoryItem = inventoryItems.find((item) => String(item.id) === String(ingredient.inventory_item_id));
  const name = ingredient.name || inventoryItem?.name || "Ingredient";
  const unit = ingredient.unit || inventoryItem?.unit || "";
  return `${name} ${ingredient.quantity_required}${unit ? ` ${unit}` : ""}`;
};

const cleanIngredients = (ingredients = []) => ingredients
  .filter((ingredient) => ingredient.inventory_item_id && Number(ingredient.quantity_required) > 0)
  .map((ingredient) => ({
    inventory_item_id: Number(ingredient.inventory_item_id),
    quantity_required: Number(ingredient.quantity_required),
  }));

export function Menu() {
  const [items, setItems] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newItem, setNewItem] = useState({ category: "starters", available: true, ingredients: [{ ...emptyIngredient }] });
  const [newImagePreview, setNewImagePreview] = useState("");
  const [editImagePreview, setEditImagePreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const addFileRef  = useRef(null);
  const editFileRef = useRef(null);

  // Fetch menu items on mount
  useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      setError(null);
      const [response, inventoryResponse] = await Promise.all([
        menuAPI.getAll(),
        inventoryAPI.getAll(),
      ]);
      const inventoryData = Array.isArray(inventoryResponse.data) ? inventoryResponse.data : inventoryResponse.data || [];
      const mappedInventory = inventoryData.map((item) => ({
        id: item.id,
        name: item.name,
        unit: item.measurement_unit || item.unit || "kg",
      }));
      setInventoryItems(mappedInventory);

      if (response.success || Array.isArray(response.data)) {
        const menuData = Array.isArray(response.data) ? response.data : response.data || [];
        const mapped = menuData.map(item => ({
          id: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          image: item.image_url || item.image_path || item.image || "",
          description: item.description || "",
          available: item.is_available ?? item.available !== false,
          popular: item.popular || false,
          ingredients: mapMenuIngredients(item),
        }));
        setItems(mapped);
      }
    } catch (err) {
      console.error('Error fetching menu:', err);
      setError('Failed to load menu items');
    } finally {
      setLoading(false);
    }
  };
  const filtered = items.filter((item) => {
    const matchCat = activeCategory === "all" || item.category === activeCategory;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const toggleAvailability = async (id) => {
    try {
      await menuAPI.toggleAvailability(id);
      // Update locally
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, available: !i.available } : i)));
    } catch (err) {
      console.error('Error toggling availability:', err);
      setError('Failed to update menu item');
    }
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    try {
      const updateData = {
        name: editingItem.name,
        category: editingItem.category,
        price: editingItem.price,
        description: editingItem.description,
        image_url: editingItem.image,
        ingredients: cleanIngredients(editingItem.ingredients),
      };
      const response = await menuAPI.update(editingItem.id, updateData);
      const updated = response.data ? {
        ...editingItem,
        ...response.data,
        image: response.data.image_url || response.data.image_path || editingItem.image,
        available: response.data.is_available ?? editingItem.available,
        ingredients: mapMenuIngredients(response.data),
      } : editingItem;
      setItems((prev) => prev.map((i) => (i.id === editingItem.id ? updated : i)));
      setEditingItem(null);
      setEditImagePreview("");
    } catch (err) {
      console.error('Error saving edit:', err);
      setError('Failed to update menu item');
    }
  };

  const handleAddItem = async () => {
    if (!newItem.name || !newItem.price) return;
    try {
      const itemData = {
        name: newItem.name,
        category: newItem.category,
        price: parseFloat(String(newItem.price)),
        description: newItem.description || "",
        image_url: newImagePreview,
        ingredients: cleanIngredients(newItem.ingredients),
      };
      const response = await menuAPI.create(itemData);
      const created = response.data || { 
        id: `m${Date.now()}`,
        ...itemData,
        available: true,
      };
      setItems((prev) => [...prev, {
        id: created.id,
        name: created.name,
        category: created.category,
        price: created.price,
        image: created.image_url || created.image_path,
        description: created.description || "",
        available: created.is_available ?? true,
        popular: false,
        ingredients: mapMenuIngredients(created),
      }]);
      setShowAddModal(false);
      setNewItem({ category: "starters", available: true, ingredients: [{ ...emptyIngredient }] });
      setNewImagePreview("");
    } catch (err) {
      console.error('Error creating menu item:', err);
      setError('Failed to create menu item');
    }
  };

  const handleAddImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // For now, create a data URL preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setNewImagePreview(reader.result);
      setNewItem((prev) => ({ ...prev, image: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleEditImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingItem) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditImagePreview(reader.result);
      setEditingItem({ ...editingItem, image: reader.result });
    };
    reader.readAsDataURL(file);
  };

  const updateIngredient = (target, index, field, value) => {
    if (target === "new") {
      setNewItem((prev) => ({
        ...prev,
        ingredients: (prev.ingredients || []).map((ingredient, i) => (
          i === index ? { ...ingredient, [field]: value } : ingredient
        )),
      }));
      return;
    }

    setEditingItem((prev) => ({
      ...prev,
      ingredients: (prev.ingredients || []).map((ingredient, i) => (
        i === index ? { ...ingredient, [field]: value } : ingredient
      )),
    }));
  };

  const addIngredientRow = (target) => {
    if (target === "new") {
      setNewItem((prev) => ({
        ...prev,
        ingredients: [...(prev.ingredients || []), { ...emptyIngredient }],
      }));
      return;
    }

    setEditingItem((prev) => ({
      ...prev,
      ingredients: [...(prev.ingredients || []), { ...emptyIngredient }],
    }));
  };

  const removeIngredientRow = (target, index) => {
    const removeAt = (ingredients = []) => {
      const next = ingredients.filter((_, i) => i !== index);
      return next.length > 0 ? next : [{ ...emptyIngredient }];
    };

    if (target === "new") {
      setNewItem((prev) => ({ ...prev, ingredients: removeAt(prev.ingredients) }));
      return;
    }

    setEditingItem((prev) => ({ ...prev, ingredients: removeAt(prev.ingredients) }));
  };

  const renderIngredientEditor = (target, ingredients = []) => (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="block text-[10px] text-gray-500 uppercase tracking-wider">Ingredients</label>
        <button type="button" onClick={() => addIngredientRow(target)} className="text-[10px] text-amber-600 hover:text-amber-700">
          Add ingredient
        </button>
      </div>
      <div className="space-y-2">
        {(ingredients.length ? ingredients : [{ ...emptyIngredient }]).map((ingredient, index) => {
          const inventoryItem = inventoryItems.find((item) => String(item.id) === String(ingredient.inventory_item_id));
          return (
            <div key={index} className="grid grid-cols-[1fr_80px_24px] gap-2 items-center">
              <select value={ingredient.inventory_item_id} onChange={(e) => updateIngredient(target, index, "inventory_item_id", e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-amber-400">
                <option value="">Select ingredient</option>
                {inventoryItems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <div className="relative">
                <input type="number" min="0" step="0.01" value={ingredient.quantity_required}
                  onChange={(e) => updateIngredient(target, index, "quantity_required", e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-2 py-2 pr-7 text-xs text-gray-800 outline-none focus:border-amber-400" />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-gray-400">{inventoryItem?.unit || ""}</span>
              </div>
              <button type="button" onClick={() => removeIngredientRow(target, index)} className="w-6 h-6 rounded-lg bg-gray-100 text-gray-400 hover:bg-red-50 hover:text-red-500 flex items-center justify-center">
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const categoryCount = (cat) =>
    cat === "all" ? items.length : items.filter((i) => i.category === cat).length;

  return (
    <div className="p-6 space-y-5">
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
            <p>Loading menu items...</p>
          </div>
        </div>
      ) : (
        <>
      {/* Header actions */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Search menu..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 shadow-sm" />
        </div>
        <button onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm hover:opacity-90 transition-all shadow-lg shadow-amber-500/20">
          <Plus size={16} />Add Item
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {categories.map(({ key, label }) => (
          <button key={key} onClick={() => setActiveCategory(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold tracking-wide whitespace-nowrap transition-all shrink-0 ${activeCategory === key ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
            {label}
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategory === key ? "bg-amber-100 text-amber-600" : "bg-gray-100 text-gray-400"}`}>{categoryCount(key)}</span>
          </button>
        ))}
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className={`bg-white border rounded-2xl overflow-hidden hover:border-gray-200 transition-all group shadow-sm ${item.available ? "border-gray-100" : "border-gray-100 opacity-60"}`}>
            <div className="relative h-40 overflow-hidden">
              <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              {item.popular && (
                <span className="absolute top-2 left-2 flex items-center gap-1 text-[10px] bg-amber-500 text-white px-2 py-0.5 rounded-full font-semibold">
                  <Star size={9} fill="white" />Popular
                </span>
              )}
              <span className={`absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full font-semibold ${item.available ? "bg-emerald-500 text-white" : "bg-gray-400 text-white"}`}>
                {item.available ? "Available" : "Unavailable"}
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2 mb-1">
                <h3 className="text-sm text-gray-800">{item.name}</h3>
                <span className="text-amber-600 font-semibold text-sm shrink-0">{fmtCurrency(item.price)}</span>
              </div>
              <p className="text-xs text-gray-400 mb-3 line-clamp-2">{item.description}</p>
              <div className="mb-3 min-h-10">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Ingredients</p>
                {item.ingredients?.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {item.ingredients.map((ingredient) => (
                      <span key={`${item.id}-${ingredient.inventory_item_id}`} className="text-[9px] px-1.5 py-0.5 rounded-full bg-gray-50 border border-gray-100 text-gray-500">
                        {formatIngredient(ingredient, inventoryItems)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-gray-300">No ingredients set</p>
                )}
              </div>
              <div className="flex items-center justify-between">
                <button onClick={() => toggleAvailability(item.id)} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-700 transition-colors">
                  {item.available ? <ToggleRight size={18} className="text-emerald-500" /> : <ToggleLeft size={18} />}Toggle
                </button>
                <button onClick={() => { setEditingItem({ ...item }); setEditImagePreview(""); }}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-amber-600 transition-colors">
                  <Edit2 size={13} />Edit
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <div className="text-center py-16 text-gray-400"><p>No items found</p></div>}

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Edit Item</h3>
              <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
            </div>
            <div className="mb-4">
              <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5">Item Image</label>
              <div className="relative h-28 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer group hover:border-amber-400 transition-all"
                onClick={() => editFileRef.current?.click()}>
                {(editImagePreview || editingItem.image) && (
                  <img src={editImagePreview || editingItem.image} alt="" className="w-full h-full object-cover" />
                )}
                <div className={`absolute inset-0 flex flex-col items-center justify-center gap-1 transition-all ${editImagePreview || editingItem.image ? "bg-black/50 opacity-0 group-hover:opacity-100" : ""}`}>
                  {uploading ? <Loader2 size={18} className="text-amber-500 animate-spin" /> : <Upload size={18} className="text-gray-400" />}
                  <span className="text-[10px] text-gray-400">{uploading ? "Uploading…" : "Click to change image"}</span>
                </div>
              </div>
              <input ref={editFileRef} type="file" accept="image/*" className="hidden" onChange={handleEditImageFile} />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Name</label>
                <input value={editingItem.name} onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none focus:border-amber-400" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Price (LKR)</label>
                  <input type="number" step="1" value={editingItem.price}
                    onChange={(e) => setEditingItem({ ...editingItem, price: parseFloat(e.target.value) })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none focus:border-amber-400" />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category</label>
                  <select value={editingItem.category} onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none">
                    {["starters","mains","desserts","drinks"].map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Description</label>
                <textarea value={editingItem.description} onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none focus:border-amber-400 resize-none" />
              </div>
              {renderIngredientEditor("edit", editingItem.ingredients || [])}
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setEditingItem(null)} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-sm">Cancel</button>
              <button onClick={saveEdit} className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-gray-900 text-sm font-semibold">Add Menu Item</h3>
                <p className="text-[9px] text-gray-400 mt-0.5">Image stored via Multer · path saved to DB</p>
              </div>
              <button onClick={() => { setShowAddModal(false); setNewImagePreview(""); }} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
            </div>
            <div className="mb-4">
              <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5">Item Photo</label>
              <div className="relative h-28 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-amber-400 transition-all group"
                onClick={() => addFileRef.current?.click()}>
                {newImagePreview ? (
                  <img src={newImagePreview} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    {uploading ? <Loader2 size={20} className="text-amber-500 animate-spin" /> : <ImageIcon size={20} className="text-gray-300" />}
                    <span className="text-[10px] text-gray-400">{uploading ? "Uploading image…" : "Click to upload photo"}</span>
                    <span className="text-[9px] text-gray-300">JPG, PNG, WEBP</span>
                  </div>
                )}
                {newImagePreview && (
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                    <Upload size={16} className="text-white" />
                  </div>
                )}
              </div>
              <input ref={addFileRef} type="file" accept="image/*" className="hidden" onChange={handleAddImageFile} />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Name *</label>
                <input placeholder="e.g. Truffle Risotto" value={newItem.name ?? ""}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Price (LKR) *</label>
                  <input type="number" step="1" placeholder="0" value={newItem.price ?? ""}
                    onChange={(e) => setNewItem({ ...newItem, price: parseFloat(e.target.value) })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400" />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Category</label>
                  <select value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 outline-none">
                    {["starters","mains","desserts","drinks"].map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Description</label>
                <textarea placeholder="Brief description…" value={newItem.description ?? ""}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 resize-none" />
              </div>
              {renderIngredientEditor("new", newItem.ingredients || [])}
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => { setShowAddModal(false); setNewImagePreview(""); }} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-sm">Cancel</button>
              <button onClick={handleAddItem} disabled={!newItem.name || !newItem.price || uploading}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                {uploading ? <><Loader2 size={14} className="animate-spin" />Uploading…</> : "Add Item"}
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
