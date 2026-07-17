/** Display name for the logged-in user who records a booking. */
export function resolveBookedByName(user) {
  const name = user?.name?.trim();
  if (name) return name;
  const email = user?.email?.trim();
  if (email) return email.split("@")[0];
  return "Front Desk";
}

const DEMO_STAFF_NAMES = [
  "Reception Staff",
  "Admin User",
  "Malith Gunaratne",
  "Nuwan Perera",
];

export function demoBookedByForIndex(index = 0) {
  return DEMO_STAFF_NAMES[Math.abs(index) % DEMO_STAFF_NAMES.length];
}

/** Backfill bookedBy on cached reservations missing the field. */
export function patchReservationsBookedBy(reservations) {
  if (!Array.isArray(reservations)) return reservations;
  return reservations.map((r, i) => ({
    ...r,
    bookedBy: r.bookedBy || demoBookedByForIndex(i),
  }));
}

/** Backfill bookedBy on invoices using reservation map when missing. */
export function patchInvoicesBookedBy(invoiceList, reservations = []) {
  if (!Array.isArray(invoiceList)) return invoiceList;
  const byBookingId = Object.fromEntries(
    (reservations || []).filter((r) => r.bookingId).map((r) => [r.bookingId, r.bookedBy])
  );
  return invoiceList.map((inv, i) => ({
    ...inv,
    bookedBy:
      inv.bookedBy ||
      (inv.bookingId ? byBookingId[inv.bookingId] : undefined) ||
      demoBookedByForIndex(i),
  }));
}
