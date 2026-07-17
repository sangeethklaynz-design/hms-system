import { useState, useEffect, useMemo } from "react";
import { Plus, Truck, FileText, Activity, MoreVertical, CreditCard, Eye, Pencil, Trash2, AlertTriangle, X, History, BarChart3, ChevronDown, Package } from "lucide-react";
import { suppliersAPI } from "../../services/api";
import { fmtCurrency } from "../data/mockData";

function poStatusClass(status) {
  if (status === "Received") return "bg-emerald-50 text-emerald-700 border-emerald-100";
  if (status === "Pending") return "bg-amber-50 text-amber-700 border-amber-100";
  if (status === "Cancelled") return "bg-red-50 text-red-600 border-red-100";
  return "bg-gray-100 text-gray-600 border-gray-200";
}

function buildSupplierReport(supplier, purchases) {
  const totalValue = purchases.reduce((sum, po) => sum + (po.total_amount || 0), 0);
  const totalPaid = purchases.reduce((sum, po) => sum + (po.paid_amount || 0), 0);
  const orderCount = purchases.length;
  const received = purchases.filter((po) => po.status === "Received").length;
  const pending = purchases.filter((po) => po.status === "Pending").length;
  const avgOrder = orderCount ? totalValue / orderCount : 0;
  const byMonth = {};
  purchases.forEach((po) => {
    const month = new Date(po.createdAt).toLocaleString("en-US", { month: "short", year: "numeric" });
    byMonth[month] = (byMonth[month] || 0) + (po.total_amount || 0);
  });
  const monthEntries = Object.entries(byMonth).sort(
    (a, b) => new Date(a[0]) - new Date(b[0])
  );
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

export function Suppliers() {
  const [activeTab, setActiveTab] = useState("suppliers"); // suppliers, pos, ledger
  const [suppliers, setSuppliers] = useState([]);
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Actions menu & Modals state
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showLedgerModal, setShowLedgerModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPurchaseHistoryModal, setShowPurchaseHistoryModal] = useState(false);
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [supplierPurchaseHistory, setSupplierPurchaseHistory] = useState([]);
  const [expandedPurchaseId, setExpandedPurchaseId] = useState(null);

  // Forms state
  const [supplierForm, setSupplierForm] = useState({ name: "", contact_person: "", phone: "", email: "", address: "", notes: "", balance: 0 });
  const [paymentForm, setPaymentForm] = useState({ amount: "", method: "Cash", reference: "", date: new Date().toISOString().split('T')[0] });
  const [ledgerData, setLedgerData] = useState([]);

  const supplierReport = useMemo(() => {
    if (!selectedSupplier) return null;
    return buildSupplierReport(selectedSupplier, supplierPurchaseHistory);
  }, [selectedSupplier, supplierPurchaseHistory]);

  const loadSupplierPurchases = async (s) => {
    const res = await suppliersAPI.getPurchaseHistoryBySupplier(s.id);
    if (res.success) return res.data;
    return [];
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleOpenAddModal = () => {
    setSupplierForm({ name: "", contact_person: "", phone: "", email: "", address: "", notes: "", balance: 0 });
    setShowAddModal(true);
  };

  const handleOpenEditModal = (s) => {
    setSelectedSupplier(s);
    setSupplierForm({
      name: s.name || "",
      contact_person: s.contact_person || "",
      phone: s.phone || "",
      email: s.email || "",
      address: s.address || "",
      notes: s.notes || "",
      balance: s.balance || 0
    });
    setShowEditModal(true);
  };

  const handleOpenDetailsModal = (s) => {
    setSelectedSupplier(s);
    setShowDetailsModal(true);
  };

  const handleOpenPaymentModal = (s) => {
    setSelectedSupplier(s);
    setPaymentForm({ amount: "", method: "Cash", reference: "", date: new Date().toISOString().split('T')[0] });
    setShowPaymentModal(true);
  };

  const handleOpenLedgerModal = async (s) => {
    setSelectedSupplier(s);
    try {
      const res = await suppliersAPI.getLedger(s.id);
      if (res.success) setLedgerData(res.data);
    } catch (err) {
      console.error(err);
    }
    setShowLedgerModal(true);
  };

  const handleOpenDeleteModal = (s) => {
    setSelectedSupplier(s);
    setShowDeleteModal(true);
  };

  const handleOpenPurchaseHistory = async (s) => {
    setSelectedSupplier(s);
    setExpandedPurchaseId(null);
    try {
      const history = await loadSupplierPurchases(s);
      setSupplierPurchaseHistory(history);
    } catch (err) {
      console.error(err);
      setSupplierPurchaseHistory([]);
    }
    setShowPurchaseHistoryModal(true);
  };

  const handleOpenReportsModal = async (s) => {
    setSelectedSupplier(s);
    try {
      const history = await loadSupplierPurchases(s);
      setSupplierPurchaseHistory(history);
    } catch (err) {
      console.error(err);
      setSupplierPurchaseHistory([]);
    }
    setShowReportsModal(true);
  };

  const handleSubmitAddSupplier = async (e) => {
    e.preventDefault();
    try {
      const res = await suppliersAPI.createSupplier(supplierForm);
      if (res.success) {
        setShowAddModal(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitEditSupplier = async (e) => {
    e.preventDefault();
    try {
      const res = await suppliersAPI.updateSupplier(selectedSupplier.id, supplierForm);
      if (res.success) {
        setShowEditModal(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    try {
      const res = await suppliersAPI.addPayment(selectedSupplier.id, { amount: paymentForm.amount });
      if (res.success) {
        setShowPaymentModal(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      const res = await suppliersAPI.deleteSupplier(selectedSupplier.id);
      if (res.success) {
        setShowDeleteModal(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      if (activeTab === "suppliers" || activeTab === "ledger") {
        const res = await suppliersAPI.getSuppliers();
        if (res.success) setSuppliers(res.data);
        const poRes = await suppliersAPI.getPurchaseOrders();
        if (poRes.success) setPos(poRes.data);
      } else if (activeTab === "pos") {
        const res = await suppliersAPI.getPurchaseOrders();
        if (res.success) setPos(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch data", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 space-y-4">
      <div className="flex border-b border-gray-200">
        <button 
          onClick={() => setActiveTab("suppliers")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'suppliers' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
        >
          <Truck size={16} /> Suppliers
        </button>
        <button 
          onClick={() => setActiveTab("pos")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'pos' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
        >
          <FileText size={16} /> Purchase Orders
        </button>
        <button 
          onClick={() => setActiveTab("ledger")}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'ledger' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
        >
          <Activity size={16} /> Ledger & Payments
        </button>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-400">Loading...</div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm p-4">
          {activeTab === "suppliers" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-gray-800">Supplier Directory</h3>
                <button
                  onClick={handleOpenAddModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  <Plus size={13} /> Add Supplier
                </button>
              </div>
              <table className="w-full text-left text-sm text-gray-600">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] text-gray-400 uppercase tracking-wider text-center">
                    <th className="px-4 py-3 text-left">Supplier Name</th>
                    <th className="px-4 py-3 text-left">Contact</th>
                    <th className="px-4 py-3 text-center">Active Orders</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(s => {
                    const balanceColor = s.balance < 0 ? "text-red-600 font-bold" : "text-amber-600 font-medium";
                    const activeOrdersCount = pos.filter(
                      (po) =>
                        (po.supplier_id === s.id || po.Supplier?.name === s.name) &&
                        po.status === "Pending"
                    ).length;
                    return (
                      <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-3 font-bold text-gray-800 text-left capitalize">{s.name}</td>
                        <td className="px-4 py-3 text-xs text-left font-semibold text-gray-600">
                          {s.phone || "—"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-bold">
                            {activeOrdersCount || '0'}
                          </span>
                        </td>
                        <td className={`px-4 py-3 text-xs text-right ${balanceColor}`}>{fmtCurrency(s.balance)}</td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const rect = e.currentTarget.getBoundingClientRect();
                                setMenuPosition({
                                  top: rect.top + rect.height / 2,
                                  left: rect.left
                                });
                                setActiveMenuId(activeMenuId === s.id ? null : s.id);
                              }}
                              className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                            >
                              <MoreVertical size={16} />
                            </button>
                            {activeMenuId === s.id && (
                              <>
                                <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                                <div 
                                  className="fixed z-20 w-[170px] bg-white border border-gray-100 rounded-xl shadow-md py-1 text-left text-xs font-bold text-gray-700 -translate-x-[105%] -translate-y-1/2"
                                  style={{ top: `${menuPosition.top}px`, left: `${menuPosition.left}px` }}
                                >
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenPurchaseHistory(s); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                  >
                                    <History size={12} className="text-purple-500" /> Purchase History
                                  </button>
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenReportsModal(s); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-purple-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                  >
                                    <BarChart3 size={12} className="text-purple-500" /> Supplier Report
                                  </button>
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenLedgerModal(s); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors border-t border-gray-50"
                                  >
                                    <FileText size={12} className="text-gray-500" /> View Ledger
                                  </button>
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenPaymentModal(s); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                  >
                                    <CreditCard size={12} className="text-gray-500" /> Record Payment
                                  </button>
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenDetailsModal(s); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                  >
                                    <Eye size={12} className="text-gray-500" /> View Details
                                  </button>
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenEditModal(s); 
                                    }}
                                    className="w-full px-2.5 py-1.5 hover:bg-amber-50/50 flex items-center gap-1.5 text-gray-700 cursor-pointer text-left font-bold text-xs whitespace-nowrap transition-colors"
                                  >
                                    <Pencil size={12} className="text-gray-500" /> Edit Supplier
                                  </button>
                                  <button 
                                    onClick={() => { 
                                      setActiveMenuId(null); 
                                      handleOpenDeleteModal(s); 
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
                  {suppliers.length === 0 && (
                    <tr><td colSpan="5" className="text-center py-4 text-xs text-gray-400">No suppliers found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "pos" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-gray-800">Purchase Orders</h3>
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
                  <Plus size={13} /> Create PO
                </button>
              </div>
              <table className="w-full text-left text-sm text-gray-600">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] text-gray-400 uppercase tracking-wider">
                    <th className="px-4 py-3">PO Number</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {pos.map(po => (
                    <tr key={po.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">{po.po_number}</td>
                      <td className="px-4 py-3 text-xs">{po.Supplier?.name}</td>
                      <td className="px-4 py-3 text-xs">{fmtCurrency(po.total_amount)}</td>
                      <td className="px-4 py-3 text-xs">
                        <span className={`px-2 py-0.5 rounded-full ${po.status === 'Received' ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-600'}`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">{new Date(po.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {pos.length === 0 && (
                    <tr><td colSpan="5" className="text-center py-4 text-xs text-gray-400">No purchase orders found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "ledger" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-gray-800">Supplier Ledger</h3>
              </div>
              <p className="text-xs text-gray-500">Select a supplier to view their ledger.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {suppliers.map(s => (
                  <div key={s.id} className="border border-gray-100 rounded-xl p-4 hover:border-amber-200 cursor-pointer transition-colors">
                    <p className="font-medium text-gray-800">{s.name}</p>
                    <p className="text-xs text-gray-500 mt-1">Outstanding Balance: <span className="text-amber-600 font-semibold">{fmtCurrency(s.balance)}</span></p>
                    <button className="mt-3 text-[10px] text-amber-600 hover:underline">View Ledger & Pay</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Supplier Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowAddModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <h3 className="text-gray-900 text-sm font-bold tracking-tight w-full text-center">Add New Supplier</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-655 absolute right-6"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmitAddSupplier} className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Supplier Name *</label>
                <input required type="text" value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm, name: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Contact Person</label>
                <input type="text" value={supplierForm.contact_person} onChange={e => setSupplierForm({...supplierForm, contact_person: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Phone Number</label>
                <input type="text" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Email Address</label>
                <input type="email" value={supplierForm.email} onChange={e => setSupplierForm({...supplierForm, email: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Initial Balance (LKR)</label>
                <input type="number" value={supplierForm.balance} onChange={e => setSupplierForm({...supplierForm, balance: Number(e.target.value)})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Address</label>
                <textarea rows={2} value={supplierForm.address} onChange={e => setSupplierForm({...supplierForm, address: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none resize-none transition-all" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-150 text-gray-600 rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all">Cancel</button>
                <button type="submit"
                  className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-md shadow-purple-600/10">Save Supplier</button>
              </div>
            </form>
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
                <input type="text" value={supplierForm.contact_person} onChange={e => setSupplierForm({...supplierForm, contact_person: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Phone Number</label>
                <input type="text" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-purple-500 outline-none transition-all" />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5 font-bold">Email Address</label>
                <input type="email" value={supplierForm.email} onChange={e => setSupplierForm({...supplierForm, email: e.target.value})}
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

      {/* View Details Modal */}
      {showDetailsModal && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-[3px]" onClick={() => setShowDetailsModal(false)} />
          <div className="bg-white border border-gray-150 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[92vh] flex flex-col overflow-hidden text-gray-700 animate-slide-up pb-5">
            {/* Header X Close Button */}
            <button 
              type="button" 
              onClick={() => setShowDetailsModal(false)} 
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>

            <div className="p-6 overflow-y-auto space-y-5 flex-1 pb-4">
{/* Title & Subtitle */}
              <div className="text-center">
                <h3 className="text-gray-900 text-base sm:text-lg font-bold tracking-tight">Supplier Information</h3>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-1">Supplier Details View</p>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-gray-50/50 border border-gray-100 rounded-2xl p-4 text-xs font-semibold">
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Supplier Name</label>
                  <p className="text-gray-900 font-bold capitalize text-sm">{selectedSupplier.name}</p>
                </div>
                <div>
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Contact Person</label>
                  <p className="text-gray-800 font-bold">{selectedSupplier.contact_person || '—'}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Phone Number</label>
                  <p className="text-gray-800 font-bold">{selectedSupplier.phone || '—'}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Email Address</label>
                  <p className="text-gray-800 font-bold">{selectedSupplier.email || '—'}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Current Balance</label>
                  <p className={`text-sm font-bold ${selectedSupplier.balance < 0 ? 'text-red-655' : 'text-purple-600'}`}>{fmtCurrency(selectedSupplier.balance)}</p>
                </div>
                <div className="border-t border-gray-200/50 pt-2.5">
                  <label className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Address</label>
                  <p className="text-gray-655 font-bold">{selectedSupplier.address || '—'}</p>
                </div>
              </div>

              <div className="pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowDetailsModal(false)}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/10 cursor-pointer text-center"
                >
                  Close Details
                </button>
              </div>
            </div>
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
                <p className="text-lg font-black text-purple-700">{fmtCurrency(selectedSupplier.balance)}</p>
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
                  <p className="text-sm font-extrabold text-amber-600">{fmtCurrency(selectedSupplier.balance)}</p>
                </div>
                <button onClick={() => { setShowLedgerModal(false); handleOpenPaymentModal(selectedSupplier); }}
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
                      <td className="py-2.5 px-3 text-right text-gray-650">{l.debit > 0 ? fmtCurrency(l.debit) : '—'}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-600 font-bold">{l.credit > 0 ? fmtCurrency(l.credit) : '—'}</td>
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
                  const items = po.items || [];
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
                            <span className="text-xs font-bold text-gray-900">{po.po_number}</span>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full border font-bold uppercase ${poStatusClass(po.status)}`}>
                              {po.status}
                            </span>
                          </div>
                          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                            {new Date(po.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            {po.delivery_date ? ` · Delivery ${new Date(po.delivery_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-gray-900">{fmtCurrency(po.total_amount)}</p>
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
                                    <tr key={line.id}>
                                      <td className="py-2 px-3 font-bold text-gray-800">{line.name}</td>
                                      <td className="py-2 px-3 text-center text-gray-600 font-semibold">
                                        {line.quantity} {line.unit}
                                      </td>
                                      <td className="py-2 px-3 text-right text-gray-600">{fmtCurrency(line.unit_price)}</td>
                                      <td className="py-2 px-3 text-right font-bold text-gray-900">{fmtCurrency(line.subtotal)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot>
                                  <tr className="bg-purple-50/50 border-t border-purple-100/50">
                                    <td colSpan="3" className="py-2 px-3 text-right font-bold text-gray-500 uppercase text-[9px]">PO Total</td>
                                    <td className="py-2 px-3 text-right font-bold text-purple-800">{fmtCurrency(po.total_amount)}</td>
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
                  { label: "Outstanding", value: fmtCurrency(supplierReport.outstanding), color: supplierReport.outstanding > 0 ? "text-amber-700" : "text-gray-700" },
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
                    <p className="text-[9px] text-emerald-600 font-bold uppercase">Received</p>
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
                          <div
                            className="h-full bg-purple-600 rounded-full transition-all"
                            style={{ width: `${Math.round((amount / supplierReport.maxMonthSpend) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowReportsModal(false);
                  handleOpenPurchaseHistory(selectedSupplier);
                }}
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
              <button onClick={handleConfirmDelete}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all shadow-lg shadow-red-600/20">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
