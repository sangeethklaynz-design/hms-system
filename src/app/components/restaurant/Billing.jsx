import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Receipt, CheckCircle2, Clock, CreditCard, Banknote,
  Smartphone, Search, X, Percent, ChevronDown,
  Utensils, Bike, ShoppingBag, Plus,
} from "lucide-react";
import { fmtCurrency, menuItems } from "../data/mockData";
import { createBillingSchema } from "../../../validations/billingSchema";
import { createInvoiceFromOrder } from "../../utils/orderTableState";
import { salesAPI } from "../../../services/api";
import { DateFilter } from "../DateFilter";

const paymentIcons = { card: CreditCard, cash: Banknote, mobile: Smartphone };
const paymentLabels = { card: "Card", cash: "Cash", mobile: "Mobile" };

const statusConfig = {
  paid:    { label: "Paid",    color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
  unpaid:  { label: "Unpaid",  color: "text-red-600",     bg: "bg-red-50",     border: "border-red-200" },
  partial: { label: "Partial", color: "text-yellow-600",  bg: "bg-yellow-50",  border: "border-yellow-200" },
};

const typeIcons = { "dine-in": Utensils, takeaway: ShoppingBag, delivery: Bike };
const typeColors = { "dine-in": "text-blue-500", takeaway: "text-amber-500", delivery: "text-emerald-500" };

export function Billing() {
  const { orderList, setOrderList, setTableList, invoiceList, setInvoiceList } = useOutletContext();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [payModal, setPayModal] = useState(null);
  const [itemDiscounts, setItemDiscounts] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [editedItems, setEditedItems] = useState({});
  const [newItemSearch, setNewItemSearch] = useState("");

  const getItemKey = (invoiceId, menuItemId) => `${invoiceId}-${menuItemId}`;

  const getBillItems = (invoice) => {
    if (!invoice) return [];
    const itemsById = new Map();

    (invoice.items || []).forEach((item) => {
      const editedItem = editedItems[getItemKey(invoice.id, item.menuItemId)];
      if (editedItem === null) return;
      itemsById.set(item.menuItemId, editedItem || item);
    });

    Object.entries(editedItems)
      .filter(([key, item]) => key.startsWith(`${invoice.id}-`) && item !== null)
      .forEach(([, item]) => {
        if (!itemsById.has(item.menuItemId)) {
          itemsById.set(item.menuItemId, item);
        }
      });

    return Array.from(itemsById.values());
  };

  const getBillTotals = (invoice, extraDiscount = 0) => {
    const items = getBillItems(invoice);
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
    const tax = Math.round(subtotal * 0.15);
    const itemIds = new Set(items.map((item) => String(item.menuItemId)));
    const discountPrefix = `${invoice.id}-`;
    const itemDiscountTotal = Object.entries(itemDiscounts)
      .filter(([key]) => key.startsWith(discountPrefix) && itemIds.has(key.slice(discountPrefix.length)))
      .reduce((sum, [, val]) => sum + val, 0);
    const total = Math.max(0, subtotal + tax - itemDiscountTotal - (invoice.discount || 0) - (extraDiscount || 0));

    return { items, subtotal, tax, itemDiscountTotal, total };
  };

  const addBillItem = (invoice, menuItem) => {
    if (!invoice || !menuItem) return;

    const currentItem = getBillItems(invoice).find((item) => item.menuItemId === menuItem.id);
    const nextItem = currentItem
      ? { ...currentItem, qty: currentItem.qty + 1 }
      : { menuItemId: menuItem.id, name: menuItem.name, qty: 1, price: menuItem.price };

    setEditedItems((prev) => ({
      ...prev,
      [getItemKey(invoice.id, menuItem.id)]: nextItem,
    }));
  };

  const openPaymentModal = (invoice) => {
    const totals = getBillTotals(invoice);
    setPayModal({
      ...invoice,
      items: totals.items,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
    });
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
  } = useForm({
    resolver: zodResolver(createBillingSchema),
    defaultValues: {
      orderId: "",
      subtotal: 0,
      discountPercentage: 0,
      discountAmount: 0,
      taxPercentage: 15,
      taxAmount: 0,
      total: 0,
      paymentMethod: "cash",
      paymentStatus: "completed",
      notes: "",
    },
  });

  useEffect(() => {
    if (!payModal) return;

    reset({
      orderId: payModal.orderId || "",
      subtotal: payModal.subtotal || 0,
      discountPercentage: 0,
      discountAmount: 0,
      taxPercentage: 15,
      taxAmount: payModal.tax || 0,
      total: payModal.total || 0,
      paymentMethod: payModal.paymentMethod || "cash",
      paymentStatus: "completed",
      notes: "",
    });
  }, [payModal, reset]);

  const invoicedOrderIds = new Set(invoiceList.map((invoice) => invoice.orderId));
  const liveOrderInvoices = orderList
    .filter((order) => order.status !== "cancelled" && !invoicedOrderIds.has(order.id))
    .map(createInvoiceFromOrder);
  const allInvoices = [...liveOrderInvoices, ...invoiceList];

  const filtered = allInvoices.filter((inv) => {
    const matchStatus = filter === "all" || inv.paymentStatus === filter;
    const matchSearch = inv.id.toLowerCase().includes(search.toLowerCase()) || (inv.customerName ?? "").toLowerCase().includes(search.toLowerCase()) || String(inv.tableNumber ?? "").includes(search);
    
    let matchDate = true;
    if (filterDate) {
      const invDate = new Date(inv.createdAt);
      const filterD = new Date(filterDate);
      matchDate = invDate.getFullYear() === filterD.getFullYear() &&
                  invDate.getMonth() === filterD.getMonth() &&
                  invDate.getDate() === filterD.getDate();
    }
    return matchStatus && matchSearch && matchDate;
  });

  const totalRevenue = allInvoices.filter((i) => i.paymentStatus === "paid").reduce((s, i) => s + i.total, 0);
  const unpaidAmt = allInvoices.filter((i) => i.paymentStatus === "unpaid").reduce((s, i) => s + getBillTotals(i).total, 0);

  const onPaymentSubmit = async (data) => {
    if (!payModal) return;
    const paidAt = new Date().toISOString();
    
    const {
      items: updatedItems,
      subtotal: editedSubtotal,
      tax: editedTax,
      total: newTotal,
    } = getBillTotals(payModal, data.discountAmount || 0);
    const paidItemIds = new Set(updatedItems.map((item) => String(item.menuItemId)));
    const paidDiscountPrefix = `${payModal.id}-`;
    const paidInvoice = {
      ...payModal,
      items: updatedItems,
      subtotal: editedSubtotal,
      tax: editedTax,
      paymentStatus: "paid",
      paymentMethod: data.paymentMethod,
      paidAt,
      itemDiscounts: Object.fromEntries(
        Object.entries(itemDiscounts).filter(
          ([key]) => key.startsWith(paidDiscountPrefix) && paidItemIds.has(key.slice(paidDiscountPrefix.length))
        )
      ),
      discount: payModal.discount + (data.discountAmount || 0),
      total: newTotal,
    };

    if (payModal.orderId) {
      try {
        await salesAPI.processPayment(payModal.orderId, paymentLabels[data.paymentMethod] || data.paymentMethod);
      } catch (error) {
        console.warn("[Billing] Backend payment failed, keeping local payment state:", error);
      }
    }

    setInvoiceList((prev) => {
      const exists = prev.some((inv) => inv.id === payModal.id);
      return exists
        ? prev.map((inv) => (inv.id === payModal.id ? paidInvoice : inv))
        : [paidInvoice, ...prev];
    });

    const paidOrder = orderList.find((order) => order.id === payModal.orderId);
    if (paidOrder) {
      setOrderList((prev) =>
        prev.map((order) =>
          order.id === payModal.orderId
            ? {
                ...order,
                paymentStatus: "paid",
                paymentMethod: data.paymentMethod,
                paidAt,
                invoiceId: paidInvoice.id,
                billedTotal: newTotal,
                discount: paidInvoice.discount,
                itemDiscounts: paidInvoice.itemDiscounts,
                items: updatedItems,
              }
            : order
        )
      );

      if (paidOrder.status === "served" && paidOrder.tableId) {
        setTableList((prev) =>
          prev.map((table) => {
            if (table.id !== paidOrder.tableId) return table;
            const { currentOrderId, ...availableTable } = table;
            return { ...availableTable, status: "available" };
          })
        );
      }
    }

    setPayModal(null);
    setEditedItems(prev => {
      const filtered = Object.fromEntries(
        Object.entries(prev).filter(([key]) => !key.startsWith(`${payModal.id}-`))
      );
      return filtered;
    });
    setItemDiscounts(prev => {
      const filtered = Object.fromEntries(
        Object.entries(prev).filter(([key]) => !key.startsWith(`${payModal.id}-`))
      );
      return filtered;
    });
    reset();
  };

  const fmt = (iso) => new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const LkrIcon = () => <span className="text-[10px] font-semibold tracking-wide text-white">LKR</span>;

  return (
    <div className="p-5 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Revenue", value: fmtCurrency(totalRevenue) },
          { label: "Outstanding",   value: fmtCurrency(unpaidAmt) },
          { label: "Total Receipts",value: allInvoices.length },
          { label: "Paid Today",    value: allInvoices.filter((i) => i.paymentStatus === "paid").length },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-3 shadow-sm">
            <div>
              <p className="text-base font-semibold text-gray-800">{s.value}</p>
              <p className="text-[10px] text-gray-400">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Invoice list */}
        <div className="xl:col-span-2 space-y-3">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-[320px]">
              <div className="relative flex-1 max-w-xs">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input placeholder="Search receipts..." value={search} onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 shadow-sm" />
              </div>
              
              {/* Date Filter */}
              <DateFilter value={filterDate} onChange={setFilterDate} />
            </div>

            <div className="flex gap-1.5">
              {(["all","paid","unpaid"]).map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide capitalize transition-all ${filter === f ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filtered.map((inv) => {
            const cfg = statusConfig[inv.paymentStatus];
            const TypeIcon = typeIcons[inv.type];
            const open = expanded === inv.id;
            return (
              <div key={inv.id} className={`bg-white border rounded-2xl overflow-hidden transition-all shadow-sm ${open ? "border-amber-300" : "border-gray-100"}`}>
                <button className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 text-left"
                  onClick={() => setExpanded(open ? null : inv.id)}>
                  <div className={`w-9 h-9 rounded-xl ${cfg.bg} flex items-center justify-center shrink-0`}>
                    <Receipt size={15} className={cfg.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs text-gray-800 font-medium">{inv.id.toUpperCase()}</span>
                      <TypeIcon size={10} className={typeColors[inv.type]} />
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>{cfg.label}</span>
                    </div>
                    <p className="text-[10px] text-gray-400">
                      {inv.tableNumber ? `Table ${inv.tableNumber} · ` : ""}{inv.customerName} · {fmt(inv.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 mr-1">
                    <p className="text-xs text-gray-800">{fmtCurrency(inv.paymentStatus === "unpaid" ? getBillTotals(inv).total : inv.total)}</p>
                    {inv.paymentMethod && <p className="text-[9px] text-gray-400 capitalize">{inv.paymentMethod}</p>}
                  </div>
                  <ChevronDown size={13} className={`text-gray-300 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>

                {open && (
                  <div className="px-4 pb-4 border-t border-gray-100">
                    <div className="mt-3 space-y-2">
                      {getBillItems(inv).map((item) => {
                        const itemKey = getItemKey(inv.id, item.menuItemId);
                        const itemDiscount = itemDiscounts[itemKey] || 0;
                        const itemPrice = item.qty * item.price;
                        const itemTotal = Math.max(0, itemPrice - itemDiscount);
                        
                        return (
                          <div key={item.menuItemId} className="bg-gray-50 rounded-lg p-2 space-y-1">
                            {editingId === inv.id ? (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs text-gray-600 flex-1">{item.name}</span>
                                  <button 
                                    onClick={() => {
                                      setEditedItems(prev => ({ ...prev, [itemKey]: null }));
                                    }}
                                    className="text-[10px] text-red-500 hover:text-red-700 px-2 py-1 bg-red-50 rounded border border-red-200"
                                  >
                                    Remove
                                  </button>
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="text-[9px] text-gray-500 min-w-fit">Qty:</label>
                                  <input 
                                    type="number" 
                                    step="1" 
                                    min="1"
                                    value={item.qty}
                                    onChange={(e) => {
                                      const qty = Math.max(1, parseInt(e.target.value) || 1);
                                      setEditedItems(prev => ({
                                        ...prev,
                                        [itemKey]: { ...item, qty }
                                      }));
                                    }}
                                    className="flex-1 bg-white border border-gray-200 rounded px-2 py-1 text-[9px] outline-none focus:border-blue-400"
                                  />
                                  <span className="text-[9px] text-gray-600 min-w-fit">@ {fmtCurrency(item.price)} = {fmtCurrency(itemPrice)}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <label className="text-[9px] text-gray-500">Discount:</label>
                                  <input 
                                    type="number" 
                                    step="0.01" 
                                    min="0"
                                    max={itemPrice}
                                    placeholder="0"
                                    value={itemDiscount || ''}
                                    onChange={(e) => {
                                      const val = Math.max(0, Math.min(itemPrice, parseFloat(e.target.value) || 0));
                                      setItemDiscounts(prev => ({
                                        ...prev,
                                        [itemKey]: val
                                      }));
                                    }}
                                    className="flex-1 bg-white border border-gray-200 rounded px-2 py-1 text-[9px] outline-none focus:border-amber-400"
                                  />
                                  {itemDiscount > 0 && <span className="text-[9px] text-emerald-600 min-w-fit">{fmtCurrency(itemTotal)}</span>}
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex justify-between text-xs">
                                  <span className="text-gray-600">{item.qty}× {item.name}</span>
                                  <span className="text-gray-400">{fmtCurrency(itemPrice)}</span>
                                </div>
                                {itemDiscount > 0 && (
                                  <div className="text-[9px] text-emerald-600">After discount: {fmtCurrency(itemTotal)}</div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                      {editingId === inv.id && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
                          <div className="relative">
                            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-amber-500" />
                            <input
                              placeholder="Add menu item to bill..."
                              value={newItemSearch}
                              onChange={(e) => setNewItemSearch(e.target.value)}
                              className="w-full bg-white border border-amber-200 rounded-lg pl-8 pr-3 py-2 text-[10px] text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400"
                            />
                          </div>
                          <div className="max-h-32 overflow-y-auto space-y-1">
                            {menuItems
                              .filter((item) => item.available && item.name.toLowerCase().includes(newItemSearch.toLowerCase()))
                              .slice(0, 8)
                              .map((menuItem) => (
                                <button
                                  key={menuItem.id}
                                  type="button"
                                  onClick={() => addBillItem(inv, menuItem)}
                                  className="w-full flex items-center justify-between gap-2 rounded-lg bg-white border border-amber-100 px-2.5 py-2 text-left hover:border-amber-300 transition-all"
                                >
                                  <span className="text-[10px] text-gray-700 truncate">{menuItem.name}</span>
                                  <span className="flex items-center gap-1 text-[10px] text-amber-600 shrink-0">
                                    <Plus size={10} /> {fmtCurrency(menuItem.price)}
                                  </span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="space-y-1 text-xs mt-3 pt-2 border-t border-gray-100">
                      {(() => {
                        const calculatedSubtotal = getBillTotals(inv).subtotal;
                        return (
                          <>
                            <div className="flex justify-between"><span className="text-gray-400">Subtotal</span><span className="text-gray-600">{fmtCurrency(calculatedSubtotal)}</span></div>
                          </>
                        );
                      })()}
                      {(() => {
                        const totalItemDiscounts = getBillTotals(inv).itemDiscountTotal;
                        return totalItemDiscounts > 0 && (
                          <div className="flex justify-between"><span className="text-emerald-600">Item Discounts</span><span className="text-emerald-600">-{fmtCurrency(totalItemDiscounts)}</span></div>
                        );
                      })()}
                      <div className="flex justify-between"><span className="text-gray-400">Tax (15% VAT)</span><span className="text-gray-600">{fmtCurrency(getBillTotals(inv).tax)}</span></div>
                      {inv.discount > 0 && <div className="flex justify-between"><span className="text-emerald-600">Additional Discount</span><span className="text-emerald-600">-{fmtCurrency(inv.discount)}</span></div>}
                      <div className="flex justify-between pt-1 border-t border-gray-100">
                        <span className="text-gray-600">Total</span>
                        <span className="text-amber-600 font-semibold">{fmtCurrency(getBillTotals(inv).total)}</span>
                      </div>
                    </div>
                    {inv.paymentStatus === "unpaid" && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => {
                          setEditingId(editingId === inv.id ? null : inv.id);
                        }}
                          className={`flex-1 py-2 rounded-xl text-xs transition-all ${editingId === inv.id ? "bg-blue-50 text-blue-600 border border-blue-200" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                          {editingId === inv.id ? "Done Editing" : "Edit Bill"}
                        </button>
                        <button onClick={() => openPaymentModal(inv)}
                          className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs">
                          Process Payment
                        </button>
                      </div>
                    )}
                    {inv.paymentStatus === "paid" && (
                      <div className="mt-3 flex items-center gap-2 text-emerald-600 text-[10px] bg-emerald-50 rounded-xl p-2.5 border border-emerald-200">
                        <CheckCircle2 size={13} />
                        Paid via {inv.paymentMethod ? paymentLabels[inv.paymentMethod] : ""} · {inv.paidAt ? fmt(inv.paidAt) : ""}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && <div className="text-center py-12 text-gray-400 text-sm">No receipts found</div>}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <h3 className="text-gray-800 text-sm font-semibold mb-4">Payment Methods</h3>
            {(["card","cash","mobile"]).map((method) => {
              const paidByMethod = invoiceList.filter((i) => i.paymentMethod === method && i.paymentStatus === "paid");
              const total = paidByMethod.reduce((s, i) => s + i.total, 0);
              const Icon = paymentIcons[method];
              return (
                <div key={method} className="flex items-center gap-3 mb-3 last:mb-0">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center"><Icon size={13} className="text-gray-400" /></div>
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-[10px] text-gray-600">{paymentLabels[method]}</span>
                      <span className="text-[10px] text-gray-400">{fmtCurrency(total)}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400 rounded-full" style={{ width: totalRevenue > 0 ? `${(total / totalRevenue) * 100}%` : "0%" }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <h3 className="text-gray-800 text-sm font-semibold mb-3">Outstanding Bills</h3>
            <div className="space-y-2">
              {allInvoices.filter((i) => i.paymentStatus === "unpaid").map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-2.5 bg-red-50 rounded-xl border border-red-100">
                  <div>
                    <p className="text-xs text-gray-700">{inv.tableNumber ? `Table ${inv.tableNumber}` : inv.customerName}</p>
                    <p className="text-[9px] text-gray-400">{fmt(inv.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-red-600">{fmtCurrency(getBillTotals(inv).total)}</p>
                    <button onClick={() => openPaymentModal(inv)} className="text-[9px] text-amber-600 hover:underline">Pay now</button>
                  </div>
                </div>
              ))}
              {allInvoices.filter((i) => i.paymentStatus === "unpaid").length === 0 && (
                <p className="text-[10px] text-gray-400 text-center py-3">All bills cleared!</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {payModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-sm max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up pb-5">
            {/* Header X Close Button */}
            <button 
              type="button" 
              onClick={() => {
                setPayModal(null);
                reset();
              }} 
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 overflow-y-auto space-y-4 flex-1 pb-4">
{/* Title & Subtitle */}
              <div className="text-center">
                <h3 className="text-gray-900 text-base sm:text-lg font-bold tracking-tight">Process Payment</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">Receipt ID: {payModal.id.toUpperCase()}</p>
              </div>

              <div className="bg-gray-50 rounded-xl p-3.5 space-y-2 text-xs border border-gray-100 max-h-[200px] overflow-y-auto">
                <div className="flex justify-between"><span className="text-gray-400">Receipt</span><span className="text-gray-800">{payModal.id.toUpperCase()}</span></div>
                {payModal.items && payModal.items.map((item) => {
                  const itemKey = getItemKey(payModal.id, item.menuItemId);
                  const itemDiscount = itemDiscounts[itemKey] || 0;
                  const itemPrice = item.qty * item.price;
                  return (
                    <div key={item.menuItemId} className="pb-1.5 border-b border-gray-200 last:border-b-0">
                      <div className="flex justify-between mb-0.5">
                        <span className="text-gray-600">{item.qty}× {item.name}</span>
                        <span className="text-gray-400">{fmtCurrency(itemPrice)}</span>
                      </div>
                      {itemDiscount > 0 && (
                        <div className="flex justify-between ml-3 text-emerald-600 text-[9px]">
                          <span>Item Discount</span>
                          <span>-{fmtCurrency(itemDiscount)}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
                {(() => {
                  const { subtotal: editedSubtotal, tax: editedTax } = getBillTotals(payModal);
                  return (
                    <>
                      <div className="flex justify-between pt-1 border-t border-gray-200"><span className="text-gray-400">Subtotal</span><span className="text-gray-600">{fmtCurrency(editedSubtotal)}</span></div>
                      <div className="flex justify-between"><span className="text-gray-400">Tax (15% VAT)</span><span className="text-gray-600">{fmtCurrency(editedTax)}</span></div>
                    </>
                  );
                })()}
                <div className="flex justify-between pt-1.5 border-t border-gray-100">
                  <span className="text-gray-655 font-bold">Total Due</span>
                  <span className="text-amber-600 font-bold">{fmtCurrency(getBillTotals(payModal, watch("discountAmount") || 0).total)}</span>
                </div>
              </div>
              <form onSubmit={handleSubmit(onPaymentSubmit)} className="space-y-4">
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 font-bold">Discount (LKR)</label>
                  <div className="relative">
                    <Percent size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="number" step="0.01" placeholder="0.00"
                      {...register("discountAmount", { valueAsNumber: true })}
                      className={`w-full bg-gray-50 border rounded-xl pl-8 pr-3 py-2 text-xs text-gray-850 placeholder-gray-400 outline-none transition-all ${errors.discountAmount ? "border-red-450 focus:border-red-500" : "border-gray-200 focus:border-purple-500"}`} />
                  </div>
                  {errors.discountAmount && <p className="text-[9px] text-red-500 mt-1">{errors.discountAmount.message}</p>}
                  {watch("discountAmount") && !isNaN(watch("discountAmount")) && (
                    <p className="text-[10px] text-emerald-600 mt-1">Final: {fmtCurrency(getBillTotals(payModal, watch("discountAmount")).total)}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-2 font-bold">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["card","cash","mobile"]).map((m) => {
                      const Icon = paymentIcons[m];
                      const isSelected = watch("paymentMethod") === m;
                      return (
                        <button key={m} type="button" onClick={() => setValue("paymentMethod", m)}
                          className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold tracking-wide transition-all ${isSelected ? "border-purple-300 bg-purple-50/50 text-purple-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-gray-305"}`}>
                          <Icon size={16} />{paymentLabels[m]}
                        </button>
                      );
                    })}
                  </div>
                  {errors.paymentMethod && <p className="text-[9px] text-red-500 mt-1">{errors.paymentMethod.message}</p>}
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => {
                    setPayModal(null);
                    reset();
                  }} className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-xs font-bold transition-all cursor-pointer text-center">Cancel</button>
                  <button type="submit" disabled={isSubmitting} className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/10 cursor-pointer flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={13} />{isSubmitting ? "Processing..." : "Confirm"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
