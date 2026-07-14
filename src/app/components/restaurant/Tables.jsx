import { useState } from "react";
import { useOutletContext } from "react-router";
import { fmtCurrency } from "../data/mockData";
import { activeDineInStatuses } from "../../utils/orderTableState";
import { mapApiTable, mapUiStatusToApi, tablesAPI } from "../../../services/api";
import { Users, Clock, CheckCircle2, Plus, ChevronRight, Utensils, X } from "lucide-react";

const statusConfig = {
  available: { label: "Available", color: "text-emerald-600", bg: "bg-emerald-50",  border: "border-emerald-200", dot: "bg-emerald-500" },
  occupied:  { label: "Occupied",  color: "text-red-600",     bg: "bg-red-50",      border: "border-red-200",     dot: "bg-red-500"     },
  reserved:  { label: "Reserved",  color: "text-yellow-600",  bg: "bg-yellow-50",   border: "border-yellow-200",  dot: "bg-yellow-400"  },
};

export function Tables() {
  const { orderList, setOrderList, tableList, setTableList } = useOutletContext();
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTableCap, setNewTableCap] = useState("4");

  const filtered = filter === "all" ? tableList : tableList.filter((t) => t.status === filter);
  const selectedTable = tableList.find((table) => table.id === selectedTableId);
  const getOrderForTable = (tableId) =>
    orderList.find((o) => o.tableId === tableId && !["served", "cancelled"].includes(o.status));

  const handleStatusChange = (tableId, status) => {
    if (status === "available") {
      setOrderList((prev) =>
        prev.map((order) =>
          order.tableId === tableId && activeDineInStatuses.has(order.status)
            ? { ...order, status: "served" }
            : order
        )
      );
    }

    setTableList((prev) =>
      prev.map((t) => {
        if (t.id !== tableId) return t;
        if (status === "available") {
          const { currentOrderId, ...availableTable } = t;
          return { ...availableTable, status };
        }
        return { ...t, status };
      })
    );

    tablesAPI.updateStatus(tableId, mapUiStatusToApi(status))
      .catch((error) => console.warn("[Tables] Failed to update backend table status:", error));
  };

  const handleAddTable = async () => {
    const maxNum = Math.max(...tableList.map((t) => t.number));
    const newTable = { id: `t${Date.now()}`, number: maxNum + 1, capacity: parseInt(newTableCap) || 4, status: "available" };
    try {
      const response = await tablesAPI.create({
        table_number: newTable.number,
        capacity: newTable.capacity,
      });
      setTableList((prev) => [...prev, response.data ? mapApiTable(response.data) : newTable]);
    } catch (error) {
      console.warn("[Tables] Failed to create backend table, using local table:", error);
      setTableList((prev) => [...prev, newTable]);
    }
    setShowAddModal(false);
    setNewTableCap("4");
  };

  const summaryStats = [
    { label: "Total Tables", value: tableList.length,                                               color: "text-gray-800" },
    { label: "Available",    value: tableList.filter((t) => t.status === "available").length,       color: "text-emerald-600" },
    { label: "Occupied",     value: tableList.filter((t) => t.status === "occupied").length,        color: "text-red-600" },
    { label: "Reserved",     value: tableList.filter((t) => t.status === "reserved").length,        color: "text-yellow-600" },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryStats.map((s) => (
          <div key={s.label} className="bg-white border border-gray-100 rounded-2xl p-4 text-center shadow-sm">
            <p className={`text-3xl font-semibold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters + Add */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {["all", "available", "occupied", "reserved"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide capitalize transition-all ${
                filter === f ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"
              }`}>
              {f}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm hover:opacity-90 transition-all shadow-lg shadow-amber-500/20">
          <Plus size={16} />Add Table
        </button>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {filtered.map((table) => {
          const cfg = statusConfig[table.status];
          const order = getOrderForTable(table.id);
          return (
            <button key={table.id} onClick={() => setSelectedTableId(table.id)}
              className={`relative bg-white border rounded-2xl p-4 text-left hover:scale-105 transition-all duration-200 group shadow-sm ${
                selectedTableId === table.id ? "border-amber-300 shadow-amber-100" : `border-gray-100 hover:border-gray-200`
              }`}>
              <span className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full ${cfg.dot} ${table.status === "available" ? "animate-pulse" : ""}`} />
              <div className="mb-3">
                <span className="text-xs text-gray-400">Table</span>
                <p className="text-2xl text-gray-900 font-semibold">{table.number}</p>
              </div>
              <div className="flex items-center gap-1.5 mb-2">
                <Users size={12} className="text-gray-300" />
                <span className="text-xs text-gray-400">{table.capacity} seats</span>
              </div>
              <span className={`inline-flex text-[10px] px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color} ${cfg.border} border`}>
                {cfg.label}
              </span>
              {table.status === "occupied" && order && (
                <p className="text-[10px] text-gray-400 mt-2 truncate">{fmtCurrency(order.total)}</p>
              )}
              {table.status === "reserved" && (
                <p className="text-[10px] text-yellow-500 mt-2 truncate">{table.reservedAt}</p>
              )}
            </button>
          );
        })}
      </div>

      {/* Detail Panel */}
      {selectedTable && (
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-gray-900">Table {selectedTable.number}</h2>
              <p className="text-sm text-gray-400 mt-0.5">
                {selectedTable.capacity} seats · {statusConfig[selectedTable.status].label}
              </p>
            </div>
            <button onClick={() => setSelectedTableId(null)} className="p-1.5 rounded-lg text-gray-300 hover:text-gray-600 hover:bg-gray-50">
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            {["available", "occupied", "reserved"].map((s) => {
              const cfg = statusConfig[s];
              const active = selectedTable.status === s;
              return (
                <button key={s} onClick={() => handleStatusChange(selectedTable.id, s)}
                  className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                    active ? `${cfg.bg} ${cfg.border} border` : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                  }`}>
                  <span className={`w-3 h-3 rounded-full ${cfg.dot}`} />
                  <span className={`text-sm ${active ? cfg.color : "text-gray-400"}`}>{cfg.label}</span>
                  {active && <CheckCircle2 size={14} className={`ml-auto ${cfg.color}`} />}
                </button>
              );
            })}
          </div>

          {selectedTable.status === "occupied" && getOrderForTable(selectedTable.id) && (
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
              <p className="text-sm text-gray-500 mb-3 flex items-center gap-2">
                <Utensils size={14} />Current Order
              </p>
              {getOrderForTable(selectedTable.id)?.items.map((item) => (
                <div key={item.menuItemId} className="flex justify-between text-sm mb-1.5">
                  <span className="text-gray-600">{item.qty}× {item.name}</span>
                  <span className="text-gray-400">{fmtCurrency(item.qty * item.price)}</span>
                </div>
              ))}
              <div className="border-t border-gray-100 mt-3 pt-3 flex justify-between">
                <span className="text-sm text-gray-500">Total</span>
                <span className="text-amber-600 font-semibold">{fmtCurrency(getOrderForTable(selectedTable.id)?.total)}</span>
              </div>
            </div>
          )}

          {selectedTable.status === "reserved" && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <p className="text-sm text-yellow-600 mb-1">Reservation Details</p>
              <p className="text-gray-700 text-sm">{selectedTable.reservedFor}</p>
              <p className="text-gray-400 text-xs mt-1 flex items-center gap-1">
                <Clock size={12} />{selectedTable.reservedAt}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Add Table Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 text-sm font-semibold">Add New Table</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
            </div>
            <div className="mb-4">
              <label className="block text-sm text-gray-500 mb-2">Seating Capacity</label>
              <select value={newTableCap} onChange={(e) => setNewTableCap(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-gray-800 text-sm outline-none focus:border-amber-400">
                {[2, 4, 6, 8, 10, 12].map((n) => (
                  <option key={n} value={n}>{n} seats</option>
                ))}
              </select>
            </div>
            <button onClick={handleAddTable}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm hover:opacity-90 transition-all">
              Add Table
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
