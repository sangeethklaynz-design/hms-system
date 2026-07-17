import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router";
import {
  Plus, Clock, ChefHat, CheckCircle, XCircle, Minus,
  Search, Utensils, Bike, ShoppingBag, X, ChevronDown,
  MapPin, Star, Filter, Pencil,
} from "lucide-react";
import {
  fmtCurrency,
  employees,
} from "../data/mockData";
import { activeDineInStatuses, createInvoiceFromOrder, reconcileTablesWithOrders } from "../../utils/orderTableState";
import { mapApiOrder, mapUiOrderToApi, menuAPI, ordersAPI } from "../../../services/api";

const statusConfig = {
  pending:   { label: "Pending",   color: "text-yellow-600",  bg: "bg-yellow-50",  border: "border-yellow-200",  icon: Clock,       next: "preparing" },
  preparing: { label: "Preparing", color: "text-blue-600",    bg: "bg-blue-50",    border: "border-blue-200",    icon: ChefHat,     next: "ready" },
  ready:     { label: "Ready",     color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", icon: CheckCircle, next: "served" },
  served:    { label: "Served",    color: "text-gray-400",    bg: "bg-gray-100",   border: "border-gray-200",    icon: CheckCircle },
  cancelled: { label: "Cancelled", color: "text-red-500",     bg: "bg-red-50",     border: "border-red-200",     icon: XCircle },
};

const typeConfig = {
  "dine-in":  { label: "Dine-in",  icon: Utensils,    color: "text-blue-500" },
  takeaway:   { label: "Takeaway", icon: ShoppingBag, color: "text-amber-500" },
  delivery:   { label: "Delivery", icon: Bike,        color: "text-emerald-500" },
};

const menuCategories = [
  { key: "all",      label: "All" },
  { key: "starters", label: "Starters" },
  { key: "mains",    label: "Mains" },
  { key: "desserts", label: "Desserts" },
  { key: "drinks",   label: "Drinks" },
];

const mapMenuIngredients = (item) => {
  const ingredients = item.MenuIngredients || item.ingredients || [];
  return ingredients.map((ingredient) => ({
    inventoryItemId: String(ingredient.inventory_item_id || ingredient.inventoryItemId || ingredient.InventoryItem?.id || ""),
    name: ingredient.InventoryItem?.name || ingredient.name || "Ingredient",
    unit: ingredient.InventoryItem?.measurement_unit || ingredient.unit || "",
    quantityRequired: Number(ingredient.quantity_required || ingredient.quantityRequired || 0),
  })).filter((ingredient) => ingredient.inventoryItemId);
};

const mapMenuItem = (item) => ({
  id: item.id,
  name: item.name,
  category: item.category,
  price: Number(item.price || 0),
  image: item.image_url || item.image_path || item.image || "",
  description: item.description || "",
  available: item.is_available ?? item.available !== false,
  popular: item.popular || false,
  ingredients: mapMenuIngredients(item),
});

const ingredientLabel = (ingredient) =>
  `${ingredient.name} ${ingredient.quantityRequired}${ingredient.unit ? ` ${ingredient.unit}` : ""}`;

export function Orders() {
  const { orderList, setOrderList, tableList, setTableList, setInvoiceList, triggerToast } = useOutletContext();
  const [expanded, setExpanded]       = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter]   = useState("all");
  const [showNew, setShowNew]         = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [orderError, setOrderError]   = useState(null);
  const [orderMenuItems, setOrderMenuItems] = useState([]);

  const waiterOptions = useMemo(
    () =>
      employees
        .filter((e) => /waiter/i.test(e.role) && e.status === "active")
        .map((e) => e.name),
    []
  );

  const [newType, setNewType]               = useState("dine-in");
  const [newTableId, setNewTableId]         = useState("");
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newPhone, setNewPhone]             = useState("");
  const [newAddress, setNewAddress]         = useState("");
  const [newItems, setNewItems]             = useState([]);
  const [newWaiter, setNewWaiter]           = useState("");
  const [menuSearch, setMenuSearch]         = useState("");
  const [menuCategory, setMenuCategory]     = useState("all");
  const [newNotes, setNewNotes]             = useState("");
  const [placing, setPlacing]               = useState(false);

  useEffect(() => {
    let ignore = false;

    ordersAPI.getAll()
      .then((response) => {
        const orders = Array.isArray(response.data) ? response.data.map(mapApiOrder) : [];
        if (!ignore && orders.length > 0) {
          setOrderList(orders);
          setTableList((tables) => reconcileTablesWithOrders(tables, orders));
        }
      })
      .catch((error) => console.warn("[Orders] Using local orders:", error));

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    menuAPI.getAll()
      .then((response) => {
        const menuData = Array.isArray(response.data) ? response.data : response.data || [];
        if (!ignore) {
          setOrderMenuItems(menuData.map(mapMenuItem));
        }
      })
      .catch((error) => {
        console.error("[Orders] Failed to load menu:", error);
        if (!ignore) setOrderError("Failed to load order menu");
      });

    return () => {
      ignore = true;
    };
  }, []);

  const filtered = orderList.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (typeFilter   !== "all" && o.type   !== typeFilter)   return false;
    return true;
  });

  const activeDineInTableIds = new Set(
    orderList
      .filter((order) => order.type === "dine-in" && order.tableId && activeDineInStatuses.has(order.status))
      .map((order) => order.tableId)
  );

  const availableTables = tableList.filter(
    (table) => table.status === "available" && !activeDineInTableIds.has(table.id)
  );

  const editingOrder = editingOrderId ? orderList.find((o) => o.id === editingOrderId) : null;

  const selectableTables = editingOrder?.tableId
    ? tableList.filter(
        (table) =>
          (table.status === "available" && !activeDineInTableIds.has(table.id)) ||
          table.id === editingOrder.tableId
      )
    : availableTables;

  const openCreateModal = () => {
    setEditingOrderId(null);
    setNewType("dine-in");
    setNewTableId("");
    setNewCustomerName("");
    setNewPhone("");
    setNewAddress("");
    setNewItems([]);
    setNewWaiter(waiterOptions[0] || "");
    setNewNotes("");
    setMenuSearch("");
    setMenuCategory("all");
    setShowNew(true);
  };

  const openEditModal = (order) => {
    if (["cancelled", "served"].includes(order.status)) return;
    setEditingOrderId(order.id);
    setNewType(order.type);
    setNewTableId(order.tableId || "");
    setNewCustomerName(order.customerName || "");
    setNewPhone(order.customerPhone || "");
    setNewAddress(order.address || "");
    setNewItems(order.items.map((item) => ({ ...item })));
    setNewWaiter(order.waiter || waiterOptions[0] || "");
    setNewNotes(order.notes || "");
    setMenuSearch("");
    setMenuCategory("all");
    setShowNew(true);
    setExpanded(null);
  };

  const advance = (id) =>
    setOrderList((prev) => prev.map((o) => {
      if (o.id !== id) return o;
      const next = statusConfig[o.status].next;
      const updated = next ? { ...o, status: next } : o;
      
      // Update table status: when order is served, mark table as available
      if (updated.status === "served" && updated.tableId) {
        setTableList((tables) =>
          tables.map((t) => {
            if (t.id !== updated.tableId) return t;
            const { currentOrderId, ...availableTable } = t;
            return { ...availableTable, status: "available" };
          })
        );
      }
      return updated;
    }));

  const cancel = (id) => {
    setOrderList((prev) => prev.map((o) => {
      if (o.id !== id) return o;
      const cancelled = { ...o, status: "cancelled" };
      
      // When order is cancelled, free up the table
      if (cancelled.tableId) {
        setTableList((tables) =>
          tables.map((t) => {
            if (t.id !== cancelled.tableId) return t;
            const { currentOrderId, ...availableTable } = t;
            return { ...availableTable, status: "available" };
          })
        );
      }
      setInvoiceList((invoices) =>
        invoices.filter((invoice) => invoice.orderId !== cancelled.id || invoice.paymentStatus === "paid")
      );
      return cancelled;
    }));
    setExpanded(null);
  };

  const addItem = (item) => {
    if (!item) return;
    setNewItems((prev) => {
      const ex = prev.find((i) => i.menuItemId === item.id);
      return ex
        ? prev.map((i) => (i.menuItemId === item.id ? { ...i, qty: i.qty + 1 } : i))
        : [...prev, { menuItemId: item.id, name: item.name, qty: 1, price: item.price, ingredients: item.ingredients || [] }];
    });
  };

  const removeItem = (id) =>
    setNewItems((prev) => {
      const ex = prev.find((i) => i.menuItemId === id);
      if (!ex) return prev;
      return ex.qty === 1 ? prev.filter((i) => i.menuItemId !== id) : prev.map((i) => (i.menuItemId === id ? { ...i, qty: i.qty - 1 } : i));
    });

  const qtyOf = (id) => newItems.find((i) => i.menuItemId === id)?.qty ?? 0;
  const total  = newItems.reduce((s, i) => s + i.qty * i.price, 0);

  const place = async () => {
    if (newItems.length === 0 || placing) return;
    if (!newWaiter) return;
    if (newType === "dine-in" && !selectableTables.some((table) => table.id === newTableId)) return;

    const tbl = selectableTables.find((t) => t.id === newTableId);
    const orderTotal = newItems.reduce((s, i) => s + i.qty * i.price, 0);
    const isEdit = Boolean(editingOrderId);

    setPlacing(true);

    try {
      if (isEdit) {
        const existing = orderList.find((o) => o.id === editingOrderId);
        if (!existing) throw new Error("Order not found");

        const updated = {
          ...existing,
          type: newType,
          tableId: newType === "dine-in" ? newTableId : undefined,
          tableNumber: newType === "dine-in" ? tbl?.number : undefined,
          customerName: newType !== "dine-in" ? newCustomerName : undefined,
          customerPhone: newType !== "dine-in" ? newPhone : undefined,
          address: newType === "delivery" ? newAddress : undefined,
          items: newItems,
          total: orderTotal,
          notes: newNotes,
          waiter: newWaiter,
        };

        await ordersAPI.update(editingOrderId, mapUiOrderToApi(updated, newWaiter));

        if (existing.tableId !== updated.tableId) {
          if (existing.tableId) {
            setTableList((prev) =>
              prev.map((t) =>
                t.id === existing.tableId
                  ? { ...t, status: "available", currentOrderId: undefined }
                  : t
              )
            );
          }
          if (updated.tableId) {
            setTableList((prev) =>
              prev.map((t) =>
                t.id === updated.tableId
                  ? { ...t, status: "occupied", currentOrderId: updated.id }
                  : t
              )
            );
          }
        }

        setOrderList((prev) => prev.map((o) => (o.id === editingOrderId ? updated : o)));
        setInvoiceList((prev) =>
          prev.map((inv) => {
            if (inv.orderId !== updated.id) return inv;
            const next = createInvoiceFromOrder(updated);
            return {
              ...next,
              id: inv.id,
              paymentStatus: inv.paymentStatus,
              paymentMethod: inv.paymentMethod,
              paidAt: inv.paidAt,
            };
          })
        );
        triggerToast?.("order", "Order Updated", `Order ${updated.id} saved successfully`);
      } else {
        const o = {
          id: `ord${Date.now()}`,
          type: newType,
          tableId: newType === "dine-in" ? newTableId : undefined,
          tableNumber: newType === "dine-in" ? tbl?.number : undefined,
          customerName: newType !== "dine-in" ? newCustomerName : undefined,
          customerPhone: newType !== "dine-in" ? newPhone : undefined,
          address: newType === "delivery" ? newAddress : undefined,
          items: newItems,
          status: "pending",
          createdAt: new Date().toISOString(),
          total: orderTotal,
          notes: newNotes,
          waiter: newWaiter,
        };

        const result = await ordersAPI.create(mapUiOrderToApi(o, newWaiter));
        const savedOrder = { ...o, id: result.orderId ? String(result.orderId) : o.id };
        setOrderList((prev) => [savedOrder, ...prev]);
        setInvoiceList((prev) =>
          prev.some((invoice) => invoice.orderId === savedOrder.id)
            ? prev
            : [createInvoiceFromOrder(savedOrder), ...prev]
        );

        if (newType === "dine-in" && newTableId) {
          setTableList((prev) =>
            prev.map((t) => (t.id === newTableId ? { ...t, status: "occupied", currentOrderId: savedOrder.id } : t))
          );
        }
        triggerToast?.("order", "Order Placed", `${savedOrder.tableNumber ? `Table ${savedOrder.tableNumber}` : savedOrder.customerName || "Order"} · ${fmtCurrency(savedOrder.total)}`);
      }
    } catch (error) {
      console.error("[Orders] Failed to save order:", error);
      setOrderError(error.message || "Failed to save order");
      setPlacing(false);
      return;
    } finally {
      setPlacing(false);
    }

    resetNew();
  };

  const resetNew = () => {
    setShowNew(false);
    setEditingOrderId(null);
    setNewItems([]);
    setNewTableId("");
    setNewCustomerName("");
    setNewPhone("");
    setNewAddress("");
    setNewNotes("");
    setNewWaiter("");
    setMenuSearch("");
    setMenuCategory("all");
  };

  const filteredMenu = orderMenuItems.filter((i) => {
    const matchCat  = menuCategory === "all" || i.category === menuCategory;
    const matchSearch = i.name.toLowerCase().includes(menuSearch.toLowerCase());
    return i.available && matchCat && matchSearch;
  });

  return (
    <div className="p-5 space-y-4">
      {orderError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-red-600 text-xs">
          <XCircle size={14} />
          <span>{orderError}</span>
          <button onClick={() => setOrderError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Summary chips */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {["all", "pending", "preparing", "ready", "served", "cancelled"].map((s) => {
          const cnt = s === "all" ? orderList.length : orderList.filter((o) => o.status === s).length;
          const cfg = s !== "all" ? statusConfig[s] : null;
          return (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`p-2.5 rounded-xl border text-left transition-all ${statusFilter === s ? "border-amber-300 bg-amber-50" : "border-gray-100 bg-white hover:border-gray-200 shadow-sm"}`}>
              <p className={`text-xl font-semibold ${cfg ? cfg.color : "text-gray-800"}`}>{cnt}</p>
              <p className="text-[10px] text-gray-400 capitalize">{s}</p>
            </button>
          );
        })}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {["all", "dine-in", "takeaway", "delivery"].map((t) => {
            const cfg = t !== "all" ? typeConfig[t] : null;
            return (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${typeFilter === t ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                {cfg && <cfg.icon size={12} />}
                <span className="capitalize">{t}</span>
              </button>
            );
          })}
        </div>
        <button onClick={openCreateModal}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
          <Plus size={14} /> New Order
        </button>
      </div>

      {/* Order list */}
      <div className="space-y-2">
        {filtered.map((order) => {
          const cfg  = statusConfig[order.status];
          const tcfg = typeConfig[order.type];
          const open = expanded === order.id;
          return (
            <div key={order.id}
              className={`bg-white border rounded-2xl overflow-hidden transition-all shadow-sm ${open ? "border-amber-300" : "border-gray-100"}`}>
              <button
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left"
                onClick={() => setExpanded(open ? null : order.id)}>
                <div className={`w-8 h-8 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0`}>
                  <cfg.icon size={14} className={cfg.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs text-gray-800 font-medium">
                      {order.tableNumber ? `Table ${order.tableNumber}` : order.customerName}
                    </span>
                    <span className={`flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-full bg-gray-100 ${tcfg.color}`}>
                      <tcfg.icon size={9} />{tcfg.label}
                    </span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>{cfg.label}</span>
                  </div>
                  <p className="text-[10px] text-gray-400 truncate">{order.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                  {order.waiter && (
                    <p className="text-[9px] text-gray-400 mt-0.5">Waiter: {order.waiter}</p>
                  )}
                </div>
                <div className="text-right shrink-0 mr-1">
                  <p className="text-xs text-gray-800">{fmtCurrency(order.total)}</p>
                  <p className="text-[9px] text-gray-300">{new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <ChevronDown size={14} className={`text-gray-300 transition-transform shrink-0 ${open ? "rotate-180" : ""}`} />
              </button>

              {open && (
                <div className="px-4 pb-4 border-t border-gray-100">
                  {order.address && (
                    <div className="flex items-center gap-2 mt-3 text-[11px] text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
                      <MapPin size={12} className="text-emerald-500" /> {order.address}
                    </div>
                  )}
                  <div className="mt-3 space-y-1.5">
                    {order.items.map((item) => (
                      <div key={item.menuItemId} className="space-y-0.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-600">{item.qty}× {item.name}</span>
                          <span className="text-gray-400">{fmtCurrency(item.qty * item.price)}</span>
                        </div>
                        {item.modifiers && (
                          <p className="text-[10px] text-indigo-500 bg-indigo-50 rounded-md px-2 py-0.5 border border-indigo-100">
                            📝 {item.modifiers}
                          </p>
                        )}
                      </div>
                    ))}
                    {order.notes && (
                      <p className="text-[10px] text-yellow-600 bg-yellow-50 rounded-lg px-3 py-2 mt-1">Note: {order.notes}</p>
                    )}
                    <div className="flex justify-between pt-2 border-t border-gray-100">
                      <span className="text-xs text-gray-400">Total</span>
                      <span className="text-amber-600 font-semibold text-xs">{fmtCurrency(order.total)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    {statusConfig[order.status].next && (
                      <button onClick={() => advance(order.id)}
                        className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs">
                        Mark {statusConfig[statusConfig[order.status].next].label}
                      </button>
                    )}
                    {!["cancelled", "served"].includes(order.status) && (
                      <button onClick={() => openEditModal(order)}
                        className="px-3 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs hover:bg-gray-50 flex items-center gap-1">
                        <Pencil size={12} /> Edit
                      </button>
                    )}
                    {!["cancelled", "served"].includes(order.status) && (
                      <button onClick={() => cancel(order.id)}
                        className="px-3 py-2 rounded-xl border border-red-200 text-red-500 text-xs hover:bg-red-50">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <div className="text-center py-12 text-gray-400 text-sm">No orders found</div>}
      </div>

      {/* New Order Modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3">
          <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">

            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h3 className="text-gray-800 text-sm font-semibold">{editingOrderId ? "Edit Order" : "New Order"}</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {editingOrderId ? "Update items, details, or assigned waiter" : "Select items from the menu to build your order"}
                </p>
              </div>
              <button onClick={resetNew} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 transition-all">
                <X size={15} />
              </button>
            </div>

            <div className="px-5 pt-4 pb-3 border-b border-gray-100 shrink-0">
              <div className="grid grid-cols-3 gap-2 mb-3">
                {["dine-in", "takeaway", "delivery"].map((t) => {
                  const cfg = typeConfig[t];
                  return (
                    <button key={t} onClick={() => setNewType(t)}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold tracking-wide transition-all ${newType === t ? "border-amber-400/40 bg-amber-50/50 text-amber-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-gray-305 hover:text-gray-700"}`}>
                      <cfg.icon size={14} />{cfg.label}
                    </button>
                  );
                })}
              </div>
              {newType === "dine-in" && (
                <select value={newTableId} onChange={(e) => setNewTableId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-amber-400 mb-2">
                  <option value="">Select available table…</option>
                  {selectableTables.map((t) => (
                    <option key={t.id} value={t.id}>Table {t.number} ({t.capacity} seats)</option>
                  ))}
                </select>
              )}
              {newType !== "dine-in" && (
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <input placeholder="Customer name" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)}
                    className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400" />
                  <input placeholder="Phone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)}
                    className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400" />
                  {newType === "delivery" && (
                    <input placeholder="Delivery address" value={newAddress} onChange={(e) => setNewAddress(e.target.value)}
                      className="col-span-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400" />
                  )}
                </div>
              )}
              <div>
                <label className="block text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-1">Responsible Waiter</label>
                <select
                  value={newWaiter}
                  onChange={(e) => setNewWaiter(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="">Select waiter…</option>
                  {waiterOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Left: Menu grid */}
              <div className="flex-1 flex flex-col min-w-0 border-r border-gray-100">
                <div className="px-4 pt-3 pb-2 space-y-2 shrink-0">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      placeholder="Search menu items…" value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
                    {menuCategories.map(({ key, label }) => {
                      const count = key === "all"
                        ? orderMenuItems.filter((i) => i.available).length
                        : orderMenuItems.filter((i) => i.available && i.category === key).length;
                      return (
                        <button key={key} onClick={() => setMenuCategory(key)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-all ${menuCategory === key ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 pb-4">
                  {filteredMenu.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-gray-400 gap-2">
                      <Filter size={20} />
                      <p className="text-xs">No items found</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {filteredMenu.map((item) => {
                        const qty = qtyOf(item.id);
                        return (
                          <div key={item.id}
                            className={`relative bg-white border rounded-2xl overflow-hidden cursor-pointer group transition-all hover:border-amber-300 hover:shadow-md ${qty > 0 ? "border-amber-300 ring-1 ring-amber-200" : "border-gray-100 shadow-sm"}`}
                            onClick={() => addItem(item)}>
                            <div className="relative h-32 overflow-hidden">
                              <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                              {item.popular && (
                                <span className="absolute top-2 left-2 flex items-center gap-0.5 text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded-full font-semibold">
                                  <Star size={8} fill="white" />Popular
                                </span>
                              )}
                              {qty > 0 && (
                                <span className="absolute top-2 right-2 min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500 text-white text-[10px] font-semibold flex items-center justify-center">
                                  {qty}
                                </span>
                              )}
                              <span className="absolute bottom-2 right-2 text-white font-semibold text-xs bg-black/50 backdrop-blur-sm px-2 py-0.5 rounded-lg">
                                {fmtCurrency(item.price)}
                              </span>
                            </div>
                            <div className="p-2.5">
                              <p className="text-xs text-gray-800 truncate">{item.name}</p>
                              <p className="text-[10px] text-gray-400 capitalize truncate mt-0.5">{item.category}</p>
                              {item.ingredients?.length > 0 && (
                                <p className="text-[9px] text-gray-400 mt-1 line-clamp-2">
                                  {item.ingredients.map(ingredientLabel).join(", ")}
                                </p>
                              )}
                              {qty === 0 ? (
                                <div className="mt-2 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-50 border border-amber-200 group-hover:bg-amber-100 transition-all">
                                  <Plus size={11} className="text-amber-600" />
                                  <span className="text-[10px] text-amber-600">Add</span>
                                </div>
                              ) : (
                                <div className="mt-2 flex items-center justify-between gap-1" onClick={(e) => e.stopPropagation()}>
                                  <button onClick={(e) => { e.stopPropagation(); removeItem(item.id); }}
                                    className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-red-50 text-gray-400 hover:text-red-500 flex items-center justify-center transition-all">
                                    <Minus size={10} />
                                  </button>
                                  <span className="text-xs text-amber-600 font-semibold">{qty}</span>
                                  <button onClick={(e) => { e.stopPropagation(); addItem(item); }}
                                    className="w-6 h-6 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-600 flex items-center justify-center transition-all">
                                    <Plus size={10} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Order summary */}
              <div className="w-64 shrink-0 flex flex-col bg-gray-50">
                <div className="px-4 pt-3 pb-2 border-b border-gray-100 shrink-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-500">Order Items</p>
                    {newItems.length > 0 && (
                      <span className="text-[9px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        {newItems.reduce((s, i) => s + i.qty, 0)} items
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-0">
                  {newItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-24 gap-2 text-gray-300">
                      <Utensils size={18} />
                      <p className="text-[10px]">No items added yet</p>
                      <p className="text-[9px] text-gray-300">Click items to add</p>
                    </div>
                  ) : (
                    newItems.map((item) => {
                      const menuItem = orderMenuItems.find((m) => m.id === item.menuItemId);
                      return (
                        <div key={item.menuItemId} className="rounded-xl bg-white border border-gray-100 overflow-hidden">
                          {/* Item row */}
                          <div className="flex items-center gap-2 p-2">
                            {menuItem?.image && (
                              <img src={menuItem.image} alt={item.name} className="w-8 h-8 rounded-lg object-cover shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] text-gray-700 truncate">{item.name}</p>
                              <p className="text-[9px] text-amber-600">{fmtCurrency(item.qty * item.price)}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => removeItem(item.menuItemId)}
                                className="w-5 h-5 rounded-md bg-gray-100 hover:bg-red-50 text-gray-400 hover:text-red-500 flex items-center justify-center transition-all">
                                <Minus size={8} />
                              </button>
                              <span className="text-[10px] text-gray-700 w-4 text-center font-medium">{item.qty}</span>
                              <button
                                onClick={() => addItem(orderMenuItems.find((m) => m.id === item.menuItemId))}
                                className="w-5 h-5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-600 flex items-center justify-center transition-all">
                                <Plus size={8} />
                              </button>
                            </div>
                          </div>
                          {item.ingredients?.length > 0 && (
                            <div className="px-2 pb-2">
                              <p className="text-[9px] text-gray-400 line-clamp-2">
                                {item.ingredients.map(ingredientLabel).join(", ")}
                              </p>
                            </div>
                          )}
                          {/* Per-item note */}
                          <div className="px-2 pb-2">
                            <input
                              type="text"
                              placeholder="Add item note… (e.g. no spice, extra sauce)"
                              value={item.modifiers ?? ""}
                              onChange={(e) =>
                                setNewItems((prev) =>
                                  prev.map((i) =>
                                    i.menuItemId === item.menuItemId
                                      ? { ...i, modifiers: e.target.value }
                                      : i
                                  )
                                )
                              }
                              className="w-full bg-gray-50 border border-gray-100 rounded-lg px-2 py-1.5 text-[10px] text-gray-700 placeholder-gray-300 outline-none focus:border-amber-300 transition-colors"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-gray-100 shrink-0 space-y-3">
                  <textarea
                    placeholder="Order notes…" value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)} rows={2}
                    className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-[10px] text-gray-800 placeholder-gray-400 outline-none resize-none focus:border-amber-400"
                  />
                  {newItems.length > 0 && (
                    <div className="space-y-1 text-xs">
                      {newItems.map((i) => (
                        <div key={i.menuItemId} className="flex justify-between text-[10px] text-gray-400">
                          <span>{i.qty}× {i.name}</span>
                          <span>{fmtCurrency(i.qty * i.price)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-1.5 border-t border-gray-100">
                        <span className="text-gray-500">Total</span>
                        <span className="text-amber-600 font-semibold">{fmtCurrency(total)}</span>
                      </div>
                    </div>
                  )}
                  <button
                    onClick={place}
                    disabled={placing || newItems.length === 0 || !newWaiter || (newType === "dine-in" && !newTableId)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20 transition-opacity">
                    {placing
                      ? "Saving..."
                      : newItems.length === 0
                        ? "Select items to continue"
                        : !newWaiter
                          ? "Select a waiter"
                          : editingOrderId
                            ? `Save Changes · ${fmtCurrency(total)}`
                            : `Place Order · ${fmtCurrency(total)}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
