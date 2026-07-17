import { useState } from "react";
import { Search } from "lucide-react";
import { restaurantShiftHistory } from "../../data/mockData";
import { DateFilter } from "../DateFilter";

function formatShiftDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatEndTime(endTime, status) {
  if (endTime) return endTime;
  if (status === "active") return "Active";
  return "—";
}

export function ShiftHistory() {
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const filtered = restaurantShiftHistory.filter((shift) => {
    const matchDate = !dateFilter || shift.date === dateFilter;
    const q = search.toLowerCase();
    const matchSearch =
      shift.cashierName.toLowerCase().includes(q) ||
      shift.role.toLowerCase().includes(q);
    return matchDate && matchSearch;
  });

  return (
    <div className="p-5 space-y-5 bg-gray-50/50 h-full overflow-y-auto">
      <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-gray-900 text-sm font-bold">Shift History</h2>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">
            Track employee shifts and login sessions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
            <input
              type="text"
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs text-gray-800 focus:border-amber-400 outline-none w-48 shadow-sm transition-all"
            />
          </div>
          <DateFilter value={dateFilter} onChange={setDateFilter} variant="filter" />
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100/75 border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 text-center">Employee Name</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Start Time</th>
                <th className="py-3 px-4">End Time</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-gray-700 font-medium">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-400">No shift records found</td>
                </tr>
              ) : (
                filtered.map((shift) => (
                  <tr key={shift.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 text-center font-bold text-gray-900">{shift.cashierName}</td>
                    <td className="py-3.5 px-4 text-gray-500 text-[10px]">{shift.role}</td>
                    <td className="py-3.5 px-4 text-gray-500">{formatShiftDate(shift.date)}</td>
                    <td className="py-3.5 px-4 text-gray-600">{shift.startTime}</td>
                    <td className="py-3.5 px-4 text-gray-600">{formatEndTime(shift.endTime, shift.status)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-lg text-[9px] font-bold border capitalize ${
                          shift.status === "active"
                            ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                            : "text-rose-700 bg-rose-50 border-rose-200"
                        }`}
                      >
                        {shift.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
