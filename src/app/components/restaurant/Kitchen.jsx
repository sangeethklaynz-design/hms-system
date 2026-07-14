import { useEffect, useState } from "react";
import { CheckCircle2, Bike, ShoppingBag, Utensils, Timer } from "lucide-react";
import { kitchenAPI, mapApiOrder } from "../../../services/api";

const statusConfig = {
  new:       { label: "New",       color: "text-red-600",     bg: "bg-red-50",      border: "border-red-200",     headerBg: "bg-red-50",    next: "preparing", nextLabel: "Start Cooking" },
  preparing: { label: "Preparing", color: "text-blue-600",    bg: "bg-blue-50",     border: "border-blue-200",    headerBg: "bg-blue-50",   next: "ready",     nextLabel: "Mark Ready" },
  ready:     { label: "Ready",     color: "text-emerald-600", bg: "bg-emerald-50",  border: "border-emerald-200", headerBg: "bg-emerald-50" },
};

const typeConfig = {
  "dine-in":  { icon: Utensils,    color: "text-blue-500",    label: "Dine-in" },
  takeaway:   { icon: ShoppingBag, color: "text-amber-500",   label: "Takeaway" },
  delivery:   { icon: Bike,        color: "text-emerald-500", label: "Delivery" },
};

function elapsed(iso) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  return diff < 1 ? "Just now" : `${diff}m ago`;
}

function orderToKot(order) {
  return {
    id: order.id,
    orderId: order.id,
    tableNumber: order.tableNumber,
    items: order.items,
    status: order.status === "pending" ? "new" : order.status,
    createdAt: order.createdAt,
    type: order.type,
    waiter: order.waiter,
  };
}

export function Kitchen() {
  const [kotList, setKotList] = useState([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let ignore = false;

    const loadKots = () => {
      kitchenAPI.getKOTs()
        .then((response) => {
          const kots = Array.isArray(response.data) ? response.data.map(mapApiOrder).map(orderToKot) : [];
          if (!ignore) {
            setKotList(kots);
          }
        })
        .catch((error) => console.warn("[Kitchen] Failed to load KOTs:", error));
    };

    loadKots();
    const interval = setInterval(loadKots, 3000);

    return () => {
      ignore = true;
      clearInterval(interval);
    };
  }, []);

  const advance = async (id) => {
    const kot = kotList.find((k) => k.id === id);
    const next = kot ? statusConfig[kot.status].next : null;
    if (!next) return;

    setKotList((prev) => prev.map((k) => (k.id === id ? { ...k, status: next } : k)));

    try {
      const action = next === "preparing" ? "start_cooking" : "mark_ready";
      await kitchenAPI.updateKOTStatus(kot.orderId || id, action);
    } catch (error) {
      console.error("[Kitchen] Failed to update KOT status:", error);
    }
  };

  const columns = ["new", "preparing", "ready"];
  const filtered = filter === "all" ? kotList : kotList.filter((k) => k.status === filter);

  const counts = {
    all: kotList.length,
    new: kotList.filter((k) => k.status === "new").length,
    preparing: kotList.filter((k) => k.status === "preparing").length,
    ready: kotList.filter((k) => k.status === "ready").length,
  };

  return (
    <div className="p-5 space-y-4">
      <div className="grid grid-cols-4 gap-3">
        {["all","new","preparing","ready"].map((s) => {
          const cfg = s !== "all" ? statusConfig[s] : null;
          return (
            <button key={s} onClick={() => setFilter(s)}
              className={`p-3 rounded-xl border text-left transition-all shadow-sm ${filter === s ? "border-amber-400/40 bg-amber-50/50" : "border-gray-100 bg-white hover:border-gray-200"}`}>
              <p className={`text-2xl font-semibold ${cfg ? cfg.color : "text-gray-800"}`}>{counts[s]}</p>
              <p className="text-[10px] text-gray-400 capitalize mt-0.5">{s === "all" ? "All KOTs" : `${s}`}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {columns.map((col) => {
          const colKots = filtered.filter((k) => k.status === col);
          const cfg = statusConfig[col];
          return (
            <div key={col} className="bg-gray-50 border border-gray-100 rounded-2xl overflow-hidden">
              <div className={`${cfg.headerBg} border-b ${cfg.border} px-4 py-3 flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col === "new" ? "bg-red-500 animate-pulse" : col === "preparing" ? "bg-blue-500" : "bg-emerald-500"}`} />
                  <span className={`text-sm font-medium ${cfg.color}`}>{cfg.label}</span>
                </div>
              </div>

              <div className="p-3 space-y-3 min-h-[200px]">
                {colKots.length === 0 && (
                  <div className="text-center py-8 text-gray-300 text-xs">No tickets</div>
                )}
                {colKots.map((kot) => {
                  const tcfg = typeConfig[kot.type] || typeConfig["dine-in"];
                  const Icon = tcfg.icon;
                  return (
                    <div key={kot.id} className={`bg-white border ${cfg.border} rounded-xl overflow-hidden shadow-sm`}>
                      <div className={`${cfg.bg} px-3 py-2 flex items-center justify-between`}>
                        <div className="flex items-center gap-2">
                          <Icon size={12} className={tcfg.color} />
                          <span className="text-xs text-gray-800 font-medium">
                            {kot.tableNumber ? `Table ${kot.tableNumber}` : tcfg.label}
                          </span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full bg-gray-100 ${tcfg.color}`}>{tcfg.label}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[9px] text-gray-400">
                          <Timer size={10} />
                          {elapsed(kot.createdAt)}
                        </div>
                      </div>

                      <div className="px-3 py-2.5 space-y-1.5">
                        {kot.items.map((item) => (
                          <div key={item.menuItemId} className="flex items-center gap-2">
                            <span className={`text-xs font-semibold ${cfg.color} w-5 text-center shrink-0`}>{item.qty}</span>
                            <span className="text-xs text-gray-600 flex-1">{item.name}</span>
                          </div>
                        ))}
                        <p className="text-[9px] text-gray-300 mt-1.5">#{kot.orderId.toUpperCase()} · {kot.waiter}</p>
                      </div>

                      {cfg.next && (
                        <div className="px-3 pb-3">
                          <button onClick={() => advance(kot.id)}
                            className={`w-full py-1.5 rounded-lg text-xs font-medium transition-all ${
                              col === "new" ? "bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200"
                            }`}>
                            {cfg.nextLabel}
                          </button>
                        </div>
                      )}
                      {col === "ready" && (
                        <div className="px-3 pb-3">
                          <div className="flex items-center gap-1.5 justify-center text-emerald-600 text-[10px] py-1.5 bg-emerald-50 rounded-lg border border-emerald-200">
                            <CheckCircle2 size={12} />
                            Ready to serve
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
