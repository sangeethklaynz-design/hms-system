import { useState, useEffect } from "react";
import { Plus, Search, Truck, FileText, Activity } from "lucide-react";
import { suppliersAPI } from "../../../services/api";
import { fmtCurrency } from "../data/mockData";

export function Suppliers() {
  const [activeTab, setActiveTab] = useState("suppliers"); // suppliers, pos, ledger
  const [suppliers, setSuppliers] = useState([]);
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (activeTab === "suppliers" || activeTab === "ledger") {
        const res = await suppliersAPI.getSuppliers();
        if (res.success) setSuppliers(res.data);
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
                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
                  <Plus size={13} /> Add Supplier
                </button>
              </div>
              <table className="w-full text-left text-sm text-gray-600">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] text-gray-400 uppercase tracking-wider">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map(s => (
                    <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">{s.name}</td>
                      <td className="px-4 py-3 text-xs">{s.contact_person || '—'}</td>
                      <td className="px-4 py-3 text-xs">{s.phone || '—'}</td>
                      <td className="px-4 py-3 text-xs text-amber-600 font-medium">{fmtCurrency(s.balance)}</td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr><td colSpan="4" className="text-center py-4 text-xs text-gray-400">No suppliers found</td></tr>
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
    </div>
  );
}
