import { Printer, Mail, X, CheckCircle2 } from "lucide-react";
import { fmtCurrency } from "../data/mockData";

/**
 * Post-booking confirmation with Print / Email actions.
 * Matches standard view-detail modal shell (title + X, no icon tile).
 */
export function BookingSuccessModal({
  open,
  booking,
  onClose,
  triggerToast,
  variant = "room",
}) {
  if (!open || !booking) return null;

  const isService = variant === "service" || booking.serviceBooking;
  const durationSummary = isService
    ? `${booking.duration} hour${booking.duration === 1 ? "" : "s"}`
    : `${booking.duration} night${booking.duration === 1 ? "" : "s"}`;
  const guestCount = booking.guests ?? booking.adults ?? "—";

  const handlePrint = () => {
    const win = window.open("", "_blank", "noopener,noreferrer,width=720,height=900");
    if (!win) {
      triggerToast?.("housekeeping", "Print Blocked", "Allow pop-ups to print the booking confirmation");
      return;
    }
    const rows = [
      ["Booking ID", booking.bookingId],
      ["Guest", booking.guestName],
      ["Guest ID", booking.guestId ? `SKU - ${booking.guestId}` : "—"],
      [isService ? "Service" : "Room", booking.room],
      [isService ? "Reservation Date" : "Check-In", booking.checkIn],
      [isService ? "End Time" : "Check-Out", booking.checkOut],
      [isService ? "Hours" : "Nights", booking.duration],
      [isService ? "Guests" : "Adults", isService ? guestCount : booking.adults ?? "—"],
      !isService ? ["Children", booking.children ?? "—"] : null,
      ["Status", booking.status],
      booking.bookedBy ? ["Booked By", booking.bookedBy] : null,
      booking.advancePayment != null && Number(booking.advancePayment) > 0
        ? ["Advance Payment", `${fmtCurrency(Number(booking.advancePayment))} (${booking.advancePaymentMethod || "cash"})`]
        : null,
      booking.email ? ["Email", booking.email] : null,
    ].filter(Boolean);

    win.document.write(`<!doctype html><html><head><title>Booking ${booking.bookingId}</title>
      <style>
        body{font-family:system-ui,sans-serif;padding:32px;color:#111}
        h1{font-size:18px;margin:0 0 4px}
        p{font-size:12px;color:#666;margin:0 0 20px}
        table{width:100%;border-collapse:collapse;font-size:13px}
        td{padding:8px 0;border-bottom:1px solid #eee}
        td:first-child{color:#666;width:40%}
        td:last-child{font-weight:600}
      </style></head><body>
      <h1>Booking Confirmation</h1>
      <p>Billfy Hotel · ${new Date().toLocaleString()}</p>
      <table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleSendEmail = () => {
    const email = (booking.email || "").trim();
    if (!email) {
      triggerToast?.(
        "housekeeping",
        "Email Missing",
        "No guest email on file for this booking"
      );
      return;
    }
    triggerToast?.(
      "booking",
      "Confirmation Sent",
      `Booking ${booking.bookingId} sent to ${email}`
    );
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 sm:p-10">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="bg-white border border-gray-100 rounded-[28px] shadow-2xl relative z-10 w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden text-gray-700">
        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-100 shrink-0">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-gray-900 text-base font-bold tracking-tight">
                Booking Successful
              </h3>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5 font-sans">
                {booking.bookingId}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-3">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900">{booking.guestName}</p>
              <p className="text-[10px] text-gray-500 font-medium mt-1 font-sans">
                {[booking.room, durationSummary, booking.status]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              [isService ? "Reservation Date" : "Check-In", booking.checkIn],
              [isService ? "End Time" : "Check-Out", booking.checkOut],
              [isService ? "Guests" : "Adults", isService ? guestCount : booking.adults ?? "—"],
              !isService ? ["Children", booking.children ?? "—"] : [isService ? "Hours" : "Nights", booking.duration],
              booking.bookedBy ? ["Booked By", booking.bookedBy] : null,
            ]
              .filter(Boolean)
              .map(([label, value]) => (
              <div
                key={label}
                className="bg-gray-50/80 border border-gray-100 rounded-xl px-3.5 py-2.5"
              >
                <p className="text-[9px] text-gray-400 uppercase tracking-wider font-bold">
                  {label}
                </p>
                <p className="text-gray-800 font-semibold mt-1 break-words">{value}</p>
              </div>
            ))}
          </div>

          {booking.advancePayment != null && Number(booking.advancePayment) > 0 && (
            <div className="bg-purple-50/50 border border-purple-100 rounded-xl px-3.5 py-2.5 text-xs">
              <p className="text-[9px] text-purple-600 uppercase tracking-wider font-bold">
                Advance Payment
              </p>
              <p className="text-gray-800 font-semibold mt-1">
                {fmtCurrency(Number(booking.advancePayment))}
                <span className="text-gray-400 font-medium ml-1.5 capitalize">
                  · {booking.advancePaymentMethod || "cash"}
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="px-6 sm:px-8 py-4 border-t border-gray-100 flex flex-col sm:flex-row gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
          >
            <Printer size={13} /> Print
          </button>
          <button
            type="button"
            onClick={handleSendEmail}
            className="flex-1 inline-flex items-center justify-center gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold px-4 py-2.5 rounded-full text-xs transition-colors cursor-pointer"
          >
            <Mail size={13} /> Send Email
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-4 py-2.5 rounded-full text-xs transition-colors shadow-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
