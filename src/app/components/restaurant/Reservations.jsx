import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X, Search, Phone, Mail, Users, Clock, Calendar, AlertCircle } from "lucide-react";
import { employees } from "../data/mockData";
import { useAuth } from "../../context/AuthContext";
import { createReservationSchema } from "../../../validations/reservationsSchema";
import { mapUiStatusToApi, reservationsAPI, tablesAPI } from "../../../services/api";

const statusConfig = {
  confirmed: { label: "Confirmed", color: "text-emerald-600", bg: "bg-emerald-50",  border: "border-emerald-200" },
  pending:   { label: "Pending",   color: "text-yellow-600",  bg: "bg-yellow-50",   border: "border-yellow-200" },
  seated:    { label: "Seated",    color: "text-blue-600",    bg: "bg-blue-50",     border: "border-blue-200" },
  cancelled: { label: "Cancelled", color: "text-gray-400",    bg: "bg-gray-100",    border: "border-gray-200" },
};

const toApiTableId = (tableId) => {
  if (!tableId) return null;
  const numericId = Number(String(tableId).replace(/^t/, ""));
  return Number.isNaN(numericId) ? tableId : numericId;
};

const toApiReservationStatus = (status) => status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
const HANDLER_STORAGE_KEY = "rms.reservationHandlers";

function readReservationHandlers() {
  try {
    return JSON.parse(window.localStorage.getItem(HANDLER_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeReservationHandler(reservation, handledBy) {
  if (!handledBy) return;

  try {
    const handlers = readReservationHandlers();
    const detailKey = `${reservation.phone}-${reservation.date}-${reservation.time}`;
    window.localStorage.setItem(HANDLER_STORAGE_KEY, JSON.stringify({
      ...handlers,
      [reservation.id]: handledBy,
      [detailKey]: handledBy,
    }));
  } catch (error) {
    console.warn("[Reservations] Failed to persist reservation handler:", error);
  }
}

export function Reservations() {
  const { user } = useAuth();
  const { tableList, setTableList } = useOutletContext();
  const [resList, setResList] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, confirmed: 0, pending: 0, seated: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const mapReservation = (res) => {
    const id = String(res.id);
    const date = res.reservation_date;
    const time = res.reservation_time;
    const handlers = readReservationHandlers();
    const detailKey = `${res.phone}-${date}-${time}`;

    return {
      id,
      customerName: res.customer_name,
      phone: res.phone,
      email: res.email,
      tableId: res.preferred_table ? String(res.preferred_table) : "",
      tableNumber: res.Table?.table_number || "",
      date,
      time,
      guests: res.guests,
      status: res.status.toLowerCase(),
      notes: res.special_notes || "",
      handledBy: res.handled_by || res.employee_name || handlers[id] || handlers[detailKey] || user?.name || "",
    };
  };

  const reserveTableForReservation = useCallback((reservation) => {
    if (!reservation.tableId) return;

    setTableList((prev) =>
      prev.map((table) => {
        if (table.id !== reservation.tableId && String(toApiTableId(table.id)) !== String(reservation.tableId)) return table;
        return {
          ...table,
          status: "reserved",
          reservedFor: `${reservation.customerName}, Party of ${reservation.guests}`,
          reservedAt: reservation.time,
          reservationId: reservation.id,
        };
      })
    );
  }, [setTableList]);

  const updateTableForReservationStatus = useCallback((reservation, status) => {
    if (!reservation?.tableId) return;

    const nextTableStatus = status === "seated"
      ? "occupied"
      : ["confirmed", "pending"].includes(status)
        ? "reserved"
        : "available";

    setTableList((prev) =>
      prev.map((table) => {
        if (table.id !== reservation.tableId && String(toApiTableId(table.id)) !== String(reservation.tableId)) return table;

        if (nextTableStatus === "available") {
          const { reservedFor, reservedAt, reservationId, ...availableTable } = table;
          return { ...availableTable, status: "available" };
        }

        if (nextTableStatus === "occupied") {
          const { reservedFor, reservedAt, reservationId, ...occupiedTable } = table;
          return { ...occupiedTable, status: "occupied" };
        }

        return {
          ...table,
          status: "reserved",
          reservedFor: `${reservation.customerName}, Party of ${reservation.guests}`,
          reservedAt: reservation.time,
          reservationId: reservation.id,
        };
      })
    );

    tablesAPI.updateStatus(toApiTableId(reservation.tableId), mapUiStatusToApi(nextTableStatus))
      .catch((error) => console.warn("[Reservations] Failed to update backend table status:", error));
  }, [setTableList]);

  const fetchReservations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await reservationsAPI.getAll();
      if (response.success) {
        const reservations = response.data.map(mapReservation);
        
        // Preserve handledBy from previous state if it exists
        setResList((prevList) => {
          const prevMap = new Map(prevList.map((r) => [r.id, r]));
          return reservations.map((newRes) => {
            const prevRes = prevMap.get(newRes.id);
            if (prevRes && prevRes.handledBy && !newRes.handledBy) {
              return { ...newRes, handledBy: prevRes.handledBy };
            }
            return newRes;
          });
        });
        
        setKpis(response.kpis || { total: 0, confirmed: 0, pending: 0, seated: 0 });
        reservations
          .filter((reservation) => reservation.tableId && ["confirmed", "pending"].includes(reservation.status))
          .forEach(reserveTableForReservation);
      }
    } catch (err) {
      console.error('Error fetching reservations:', err);
      setError(err.message || 'Failed to fetch reservations');
    } finally {
      setLoading(false);
    }
  }, [reserveTableForReservation]);

  // Fetch reservations on mount
  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  // Sync selected state with refetched data to preserve handledBy
  useEffect(() => {
    if (selected) {
      const updatedReservation = resList.find((r) => r.id === selected.id);
      if (updatedReservation) {
        setSelected({
          ...updatedReservation,
          handledBy: selected.handledBy || updatedReservation.handledBy,
        });
      }
    }
  }, [resList]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(createReservationSchema),
    defaultValues: {
      customerName: "",
      email: "",
      phone: "",
      preferredTableId: "",
      handledBy: user?.name || employees.find((employee) => employee.status === "active")?.name || "",
      reservationDate: new Date().toISOString().slice(0, 10),
      reservationTime: "19:00",
      guestCount: 2,
      notes: "",
      specialRequirements: "",
    },
  });

  const filtered = resList.filter((r) => {
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    const matchSearch = r.customerName.toLowerCase().includes(search.toLowerCase()) || r.phone.includes(search);
    return matchStatus && matchSearch;
  });

  const updateStatus = async (id, newStatus) => {
    try {
      const reservation = resList.find((r) => r.id === id);
      await reservationsAPI.update(id, { status: toApiReservationStatus(newStatus) });
      // Update local state optimistically
      setResList((prev) => prev.map((r) => r.id === id ? { ...r, status: newStatus } : r));
      setSelected((prev) => prev?.id === id ? { ...prev, status: newStatus } : prev);
      updateTableForReservationStatus(reservation, newStatus);
      // Refetch to sync with backend
      fetchReservations();
    } catch (err) {
      console.error('Error updating status:', err);
      setError('Failed to update reservation status');
    }
  };

  const onSubmit = async (data) => {
    try {
      const selectedTable = tableList.find((table) => table.id === data.preferredTableId);
      const reservationData = {
        customer_name: data.customerName,
        phone: data.phone,
        email: data.email,
        preferred_table: toApiTableId(data.preferredTableId),
        reservation_date: data.reservationDate,
        reservation_time: data.reservationTime,
        guests: data.guestCount,
        special_notes: data.notes || "",
        handled_by: data.handledBy,
        status: "Pending",
      };
      
      const response = await reservationsAPI.create(reservationData);
      const createdReservation = response?.data
        ? {
            ...mapReservation(response.data),
            tableId: data.preferredTableId || mapReservation(response.data).tableId,
            tableNumber: selectedTable?.number || mapReservation(response.data).tableNumber,
            handledBy: data.handledBy,
          }
        : {
            id: `local-${Date.now()}`,
            customerName: data.customerName,
            phone: data.phone,
            email: data.email,
            tableId: data.preferredTableId,
            tableNumber: selectedTable?.number || "",
            date: data.reservationDate,
            time: data.reservationTime,
            guests: data.guestCount,
            status: "pending",
            notes: data.notes || "",
            handledBy: data.handledBy,
          };

      writeReservationHandler(createdReservation, data.handledBy);

      reserveTableForReservation(createdReservation);

      if (createdReservation.tableId) {
        tablesAPI.updateStatus(toApiTableId(createdReservation.tableId), mapUiStatusToApi("reserved"))
          .catch((error) => console.warn("[Reservations] Failed to update backend table status:", error));
      }

      setResList((prev) => [createdReservation, ...prev]);
      setKpis((prev) => ({
        ...prev,
        total: prev.total + 1,
        pending: prev.pending + 1,
      }));
      setShowAdd(false);
      reset();
      // Refetch to get the newly created reservation
      fetchReservations();
    } catch (err) {
      console.error('Error creating reservation:', err);
      setError('Failed to create reservation');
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
            <p>Loading reservations...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total",     value: kpis.total,     color: "text-gray-800" },
              { label: "Confirmed", value: kpis.confirmed, color: "text-emerald-600" },
              { label: "Pending",   value: kpis.pending,   color: "text-yellow-600" },
              { label: "Seated",    value: kpis.seated,    color: "text-blue-600" },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
                <p className={`text-2xl font-semibold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
                  className="bg-white border border-gray-200 rounded-xl pl-7 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-amber-400 w-44 shadow-sm" />
              </div>
              <div className="flex gap-1.5">
                {["all","confirmed","pending","seated","cancelled"].map((s) => (
                  <button key={s} onClick={() => setStatusFilter(s)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide capitalize transition-all ${statusFilter === s ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                    {s}
                  </button>
                ))}
              </div>
                </div>
            <button onClick={() => setShowAdd(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs shadow-lg shadow-amber-500/20">
              <Plus size={13} />New Reservation
            </button>
          </div>

          {/* List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filtered.map((res) => {
            const cfg = statusConfig[res.status];
            const isSelected = selected?.id === res.id;
            return (
              <button key={res.id} onClick={() => setSelected(isSelected ? null : res)}
                className={`bg-white border rounded-2xl p-4 text-left transition-all shadow-sm hover:border-gray-200 ${isSelected ? "border-amber-300" : "border-gray-100"} ${res.status === "cancelled" ? "opacity-50" : ""}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm text-gray-800 font-medium">{res.customerName}</p>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>{cfg.label}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-gray-400">
                      <span className="flex items-center gap-1"><Calendar size={10} />{res.date}</span>
                      <span className="flex items-center gap-1"><Clock size={10} />{res.time}</span>
                      <span className="flex items-center gap-1"><Users size={10} />{res.guests} guests</span>
                    </div>
                  </div>
                  {res.tableNumber && (
                    <span className="text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                      T{res.tableNumber}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-[10px] text-gray-400">
                  <span className="flex items-center gap-1"><Phone size={10} />{res.phone}</span>
                  {res.email && <span className="flex items-center gap-1 truncate"><Mail size={10} />{res.email}</span>}
                </div>
                {res.notes && <p className="text-[10px] text-yellow-600 mt-2 bg-yellow-50 rounded-lg px-2 py-1">📝 {res.notes}</p>}

                <p className="text-[10px] text-gray-400 mt-2">Reservation taken by <span className="text-gray-600">{res.handledBy || "Front Desk"}</span></p>

                {isSelected && (
                  <div className="mt-3 pt-3 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
                    <p className="text-[10px] text-gray-400 mb-2">Update Status</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {["confirmed","pending","seated","cancelled"].map((s) => {
                        const c = statusConfig[s];
                        return (
                          <button key={s} onClick={() => updateStatus(res.id, s)}
                            className={`py-1.5 rounded-lg text-[10px] transition-all ${res.status === s ? `${c.bg} ${c.color} border ${c.border}` : "bg-gray-50 text-gray-400 hover:bg-gray-100"}`}>
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
          {filtered.length === 0 && <div className="col-span-2 text-center py-12 text-gray-400 text-sm">No reservations found</div>}
          </div>

          {/* Add Modal */}
          {showAdd && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-lg shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-gray-900 text-sm font-semibold">New Reservation</h3>
                  <button type="button" onClick={() => {
                    setShowAdd(false);
                    reset();
                  }} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
                </div>
                <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Customer Name *</label>
                    <input placeholder="Full name"
                      {...register("customerName")}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.customerName ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.customerName && <p className="text-[9px] text-red-500 mt-1">{errors.customerName.message}</p>}
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Preferred Table</label>
                    <select
                      {...register("preferredTableId")}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all focus:border-amber-400">
                      <option value="">No preference</option>
                      {tableList.map((t) => (
                        <option key={t.id} value={t.id}>
                          Table {t.number} ({t.capacity} seats, {t.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Reservation Taken By *</label>
                    <select
                      {...register("handledBy")}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.handledBy ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}>
                      {user?.name && !employees.some((employee) => employee.name === user.name) && (
                        <option value={user.name}>{user.name} - Current user</option>
                      )}
                      {employees.filter((employee) => employee.status === "active").map((employee) => (
                        <option key={employee.id} value={employee.name}>
                          {employee.name} - {employee.role}
                        </option>
                      ))}
                    </select>
                    {errors.handledBy && <p className="text-[9px] text-red-500 mt-1">{errors.handledBy.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Email *</label>
                    <input placeholder="email@example.com"
                      {...register("email")}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.email ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.email && <p className="text-[9px] text-red-500 mt-1">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Phone *</label>
                    <input placeholder="+94 7x xxx xxxx"
                      {...register("phone")}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none transition-all ${errors.phone ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.phone && <p className="text-[9px] text-red-500 mt-1">{errors.phone.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Date *</label>
                    <input type="date"
                      {...register("reservationDate")}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.reservationDate ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.reservationDate && <p className="text-[9px] text-red-500 mt-1">{errors.reservationDate.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Time *</label>
                    <input type="time"
                      {...register("reservationTime")}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.reservationTime ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.reservationTime && <p className="text-[9px] text-red-500 mt-1">{errors.reservationTime.message}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Guest Count *</label>
                    <input type="number" min="1" max="300"
                      {...register("guestCount", { valueAsNumber: true })}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 outline-none transition-all ${errors.guestCount ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.guestCount && <p className="text-[9px] text-red-500 mt-1">{errors.guestCount.message}</p>}
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Special Notes</label>
                    <textarea placeholder="Anniversary, allergies, special requests..."
                      {...register("notes")}
                      rows={2}
                      className={`w-full bg-gray-50 border rounded-lg px-3 py-2 text-xs text-gray-800 placeholder-gray-400 outline-none resize-none transition-all ${errors.notes ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`} />
                    {errors.notes && <p className="text-[9px] text-red-500 mt-1">{errors.notes.message}</p>}
                  </div>
                  <div className="col-span-2 flex gap-3 mt-2">
                    <button type="button" onClick={() => {
                      setShowAdd(false);
                      reset();
                    }} className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-500 text-xs">Cancel</button>
                    <button type="submit" disabled={isSubmitting}
                      className="flex-1 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs disabled:opacity-40">
                      {isSubmitting ? "Booking..." : "Book Reservation"}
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
