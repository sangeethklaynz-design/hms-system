# Living UI Patterns Log

Newest entries first. Agents: append after meaningful UI work.

---

## 2026-07-17 — Strict RMS role tab access (Cashier / Waiter / Chef / Accountant)

- **Problem:** RMS sidebar used `orders`/`kitchen`/`tables` modules, but demo login gave those roles HMS-style full modules — tabs missing or wrong. `ROLE_ACCESS` still had hotel paths and was unused.
- **Rule:** Only `Cashier`, `Waiter`, `Chef`, `Accountant` are gated by `RMS_ROLE_PERMISSIONS` in `hasPermission` (Admin unrestricted). Matrix: Cashier → Dashboard/Orders/Billing/Reservations; Waiter → Orders/Kitchen/Tables; Chef → Kitchen/Inventory; Accountant → Dashboard/Billing/Expenses/Reports. AuthGate + RMS Layout redirect staff off forbidden routes to their home tab.
- **Files:** `AuthContext.jsx`, `AuthGate.jsx`, `restaurant/Layout.jsx`

## 2026-07-17 — Per-manager notifications + shared user identity

- **Problem:** HMS/RMS shared one activity store, and HMS replaced an authenticated Admin’s name with “Admin User,” causing identity changes when switching modules.
- **Rule:** Notification storage is scoped (`billfy.activity.v2.hms|rms|salary`); entries carry their module scope. All manager shells display `user.name` and `user.avatar` from the single AuthContext without module-specific name overrides.
- **Files:** `notificationStore.js`, HMS/RMS/Salary `Layout.jsx`, Salary `DataPage.jsx`

## 2026-07-17 — Salary Manager as third ModuleSwitcher app

- **Problem:** Billfy Salary Manager lived as a separate Next.js app (`billify-salary/frontend`) and needed to be reachable like HMS/RMS from the brand dropdown, with matching theme (not the salary app’s dark indigo UI).
- **Rule:** Third module id `salary` at `/salary/*`. `ModuleSwitcher` lists Hotel / Restaurant / Salary Manager. Shell matches HMS/RMS: navy `#01052a` sidebar, gray-50 main, amber focus, ActionMenu tables, `rounded-[28px]` modals. Demo data in `salaryMockData.js` (localStorage `billfy.salary.store.v1`). Access: Admin / Accountant / HMSAccountant can switch; Waiter/Chef/Cashier/Reception/Housekeeping blocked from salary Layout.
- **Files:** `ModuleSwitcher.jsx`, `routes.ts`, `components/salary/*`, `data/salaryMockData.js`, HMS/RMS `Layout.jsx` canSwitch

## 2026-07-17 — Housekeeping module redesign (5 sub-tabs)

- **Problem:** Client needed schedules, task assignments, status updates, maintenance requests, and staff workload — old tab was a single room directory only.
- **Rule:** Housekeeping uses Operations-style sub-tabs: **Room Status** | **Schedules** | **Task Assignments** | **Maintenance** | **Staff Workload**. KPI row at top; per-tab header card with search/filters; tables + `ActionMenu`; add modals for schedule/task/maintenance. Mock seed: `housekeepingSchedules`, `housekeepingTasks`, `maintenanceRequests` in `mockData.ts`; localStorage `hms.hk.schedules.v1`, `hms.hk.tasks.v1`, `hms.hk.maintenance.v1`. Room list stays in Layout context (`hms.housekeeping`).
- **Files:** `Housekeeping.jsx`, `mockData.ts`

## 2026-07-17 — Expenses status cells + Income tab

- **Problem:** Payment status belonged in the registry cells, not the add form; inventory POs needed read-only expense rows; hotel needed an Income registry.
- **Rule:** Expenses/Income add forms omit payment status (default `unpaid`); status is changed via per-row dropdown. Rows with `source: "inventory"` (or rooms/restaurant for income) show View only — no Edit/Delete. New POs in Operations sync an inventory expense. Modals use default shell (`rounded-[28px]`, header border-b, centered title + subtitle, X). Income tab at `/income` mirrors Expenses (rooms / restaurant / other). Storage keys: `hms.expenses.v2`, `hms.income.v1`.
- **Files:** `Expenses.jsx`, `Income.jsx`, `Operations.jsx`, `Layout.jsx`, `routes.ts`, `AuthContext.jsx`, `mockData.ts`, `incomeSchema.ts`, restaurant `Expenses.jsx`

## 2026-07-17 — Add-ons HK request + checkout charges/payment

- **Problem:** No in-stay housekeeping request path; checkout bill lacked service charge, advance credit, and payment method.
- **Rule:** Guests Add-ons modal includes **Housekeeping** tab (priority + notes only — no item picklist; use Extra Add-ons for towels/toiletries) → prepends a `Need Cleaning` item on `housekeepingList`. Checkout bill shows **Subtotal → Service Charge (10%) → Taxes (15%) → Advance Paid** (from reservation `advancePayment` / method) → **Unpaid Dues**, plus payment method select: Cash | Card | Bank transfer | Online payment | Split payment | Credit or company account. Nationality remains required on Rooms + Reservations book forms.
- **Files:** `Guests.jsx`

## 2026-07-17 — Guest blacklist + check-out finalize

- **Problem:** No way to flag problem guests or finalize a stay/settle dues from Guests.
- **Rule:** Blacklist stored as `blacklistedGuestIds` (guestId array) in `Layout` context + localStorage (`hms.blacklistedGuests.v1`). Guest profile tab has a blacklist toggle; row shows a red **Blacklisted** pill; Rooms/Reservations booking show a red warning banner + suggestion pill when the typed guest name matches a blacklisted guestId. Guests action menu gains **Check-out** + **Blacklist/Remove Blacklist** via `ActionMenu` `extraItems`. Check-out modal shows guest name, mobile, loyalty status, bill + unpaid dues (or "No current stay" empty state); confirming sets reservation `Checked-out`, marks invoice paid, sets physical room to Cleaning, then shows a success modal with Print / Send Email / Done.
- **Files:** `Layout.jsx`, `ActionMenu.jsx` (`extraItems`), `Guests.jsx`, `Rooms.jsx`, `Reservations.jsx`

## 2026-07-17 — Themed DateFilter in forms; navy toasts; PMS status colors

- **Problem:** Native `type="date"` opened a dark OS calendar in booking modals; booking toasts were amber/yellow; status pills mixed ad-hoc colors.
- **Rule:** Never use native date pickers in hotel UI — use shared `DateFilter` (`variant="field"` in modals/forms, default `filter` in toolbars). Selected day uses brand navy (`purple-600` remap). Toasts: white card, `border-[#01052a]/20`, navy dot, `text-xs` bold title / `text-[10px]` gray body. Reservation status colors (industry PMS): Pending amber · Confirmed emerald · Checked-in blue · Checked-out slate · Cancelled red · No-show orange.
- **Files:** `DateFilter.jsx`, `Reservations.jsx`, `Rooms.jsx`, `Guests.jsx`, `Layout.jsx`, `restaurant/Layout.jsx`

## 2026-07-17 — Booking date/time, advance pay, success modal, statuses

- **Problem:** Rooms showed free-text check-in; Reservations lacked time-gated room pick / advance pay; no post-book confirmation; statuses used In Progress / Checked Out.
- **Rule:** Rooms Book Room: **Check-in Date** only in UI; store check-in as `date · booking-completion time` + `bookedAt`. Reservations Add Booking: separate **Check-in Date** + **Check-in Time**; available rooms only after both set; record `advancePayment` / method. Both flows create status **Pending** and open `BookingSuccessModal` (Print / Send Email / Done). Status set: Pending | Confirmed | Checked-in | Checked-out | Cancelled | No-show (`normalizeReservationStatus` maps legacy labels). Seed key `demo-status-pending-2026-07-17`.
- **Files:** `Rooms.jsx`, `Reservations.jsx`, `BookingSuccessModal.jsx`, `mockData.ts`, `Layout.jsx`, Guests/Dashboard consumers

## 2026-07-17 — Booking adults/children + assign room row

- **Problem:** Book Room assign UI was verbose; party size not captured.
- **Rule:** Assign Room + Vehicle Number share one row. Room options are `Room ST02` only (no “Available” suffix / count helper text). Booking forms (Rooms + Reservations) collect **Adults** / **Children**; stored on reservation and shown/editable on Guests profile.
- **Files:** `Rooms.jsx`, `Reservations.jsx`, `Guests.jsx`, `mockData.ts`

## 2026-07-17 — Physical room status + book room assign

- **Problem:** Directory only toggled Available/Blocked; Book Room auto-picked any available room.
- **Rule:** Room Directory **Room Status** select: Available | Reserved | Occupied | Cleaning | Maintenance | Out of service. Book Room requires **Assign Room** dropdown of currently Available rooms for that type; booking sets status to Reserved. Legacy `Unavailable` maps to Out of service. Seed key `hms.individualRooms.v2`.
- **Files:** `Rooms.jsx`, `Layout.jsx`, `Reservations.jsx` (marks Reserved on assign)

## 2026-07-17 — Room type facilities (multi)

- **Problem:** Create/edit room type had beds but no amenities list.
- **Rule:** Below Bed Type, **Facilities** editor mirrors Add Bed (Add Facility pill + select rows + remove). Multiple allowed; duplicates blocked. Persist `facilities: string[]` on room type. Cards show up to 4 facility pills.
- **Files:** `Rooms.jsx`, `mockData.ts` (`Room.facilities`, seeded hotelRooms)

## 2026-07-17 — Dashboard: Occupied label, current guests, inventory txns

- **Problem:** Room Availability said "Occupier" / "Not Ready"; no current-guest or inventory activity on Dashboard.
- **Rule:** Labels are **Occupied** and **Rooms under maintenance**. Dashboard includes **Current Guests** table (Guest ID, Name, Room ID, Check-In/Out + ActionMenu View Details; payment status in view modal) and **Recent Transactions** (inventory, last 7 days). Seed: `inventoryTransactions` in `mockData.ts`. Match Guests/Reservations table + view-detail shell.
- **Files:** `Dashboard.jsx`, `mockData.ts`

## 2026-07-17 — Brand accent is navy (#01052a), not purple

- **Problem:** Buttons, tabs, badges, focus rings used purple across the app after sidebar went navy.
- **Rule:** Brand color is `#01052a`. In `theme.css`, remapped `purple-*`, `violet-*`, and key `indigo-*` tokens to a navy scale (`600`/`700` = `#01052a`/`#00041f`; light tints `#eef0f7`/`#dce0ef`). Global button/tab CSS overrides also force navy. Hardcoded purple hex (`#8b5cf6`, `#faf5ff`) updated in charts/loyalty.
- **Files:** `theme.css`, `Loyalty.jsx`, `restaurant/Loyalty.jsx`, `restaurant/Dashboard.jsx`, `restaurant/Expenses.jsx`

## 2026-07-17 — Sidebar is dark navy (#01052a)

- **Problem:** Sidebar was purple; active tabs used `bg-black/20` which is invisible on dark navy.
- **Rule:** Sidebar `aside` background is `bg-[#01052a]`. Active nav/inventory/settings tabs use `bg-white/10 border border-white/20 text-white shadow-inner`; hover stays `bg-white/10` (or `/5` for sub-links). `ModuleSwitcher` dropdown panel is `bg-[#0a1044]`. Mirror hotel + restaurant Layout.
- **Files:** `Layout.jsx`, `restaurant/Layout.jsx`, `ModuleSwitcher.jsx`

## 2026-07-16 — HMS/RMS switcher is a dropdown

- **Problem:** Sidebar used a dual-tile slider; plain `<select>` cannot show logos.
- **Rule:** Use `ModuleSwitcher` custom dropdown. Trigger and each option show **logo + Billfy + module name** (Hotel Manager / Restaurant Manager). Selected option uses white card on purple. Navigates `/` or `/restaurant`.
- **Files:** `ModuleSwitcher.jsx`, `Layout.jsx`, `restaurant/Layout.jsx`

## 2026-07-16 — Currency display is LKR

- **Problem:** Amounts showed as `Rs.` or `$`.
- **Rule:** Use `fmtCurrency` (`LKR 1,250`) everywhere. Labels use `(LKR)`. Chart ticks/prefixes and ShiftModal cash inputs show **LKR**, never Rs. or $.
- **Files:** `mockData.ts` (`fmtCurrency`), Dashboard, Rooms, Reports, Billing, Expenses, ShiftModal, Loyalty, Menu, Employees (+ restaurant twins)

## 2026-07-16 — Reservations table + view modal

- **Problem:** Duration column cluttered list; Booking ID not first; check-in/out were single-line; view modal used avatar + icon rows unlike Guests.
- **Rule:** Columns: **Booking ID**, Guest Name, Assigned Room, Check-In, Check-Out, Status, Actions (no Duration). Dates use Guests pattern (date bold + time under). View Details: shared shell, **no sub-tabs**; brief guest line (name + SKU/phone/nationality) then stay field cards + Close.
- **Files:** `Reservations.jsx`

## 2026-07-16 — Guests filter dropdown + Reservations book form

- **Problem:** Stay filter was a toggle + date pickers; Reservations Add Booking collected less guest data than Rooms Book Room.
- **Rule:** Guests directory uses a select: **All Guests** | **Current Guests** (In Progress). No check-in/out date filters. Reservations **Add New Booking** mirrors Rooms Book Room guest fields (name autocomplete, NIC, nationality, emergency contacts, vehicles) plus room type/number assignment; auto Guest ID; marks physical room Unavailable.
- **Files:** `Guests.jsx`, `Reservations.jsx`

## 2026-07-16 — Guests: Loyalty tab + stay filters

- **Problem:** No loyalty view on guest details; directory lacked stay/date filters.
- **Rule:** View Details tabs include **Loyalty & Rewards** (tier, points, rewards, activity) after Stay Overview. Directory filter: **All Guests** | **Current Guests** dropdown.
- **Files:** `Guests.jsx`, `mockData.ts` (`guestLoyaltyProfiles`, `hotelLoyaltyRewards`)

## 2026-07-16 — Guest view: Profile / Stay / Complaints

- **Problem:** Profile and stay were one tab; stays lacked purchase/bill context.
- **Rule:** View Details tabs are **Guest Profile** | **Stay Overview** | **Complaints**. Stay Overview shows Current + Previous stay cards with purchase line items and bill summary (subtotal/tax/discount/total/payment), linked by `bookingId` to invoices.
- **Files:** `Guests.jsx`, `mockData.ts` invoices

## 2026-07-16 — Guests directory actions & profile

- **Problem:** Avatar + Add-on button; no Guest ID; dates without times; weak view/edit/add-on flows.
- **Rule:** Table columns: Guest ID, Guest Name (no avatar), Check-In/Out with time. Actions via `ActionMenu` (View / Edit / Add-ons / Delete Guest). View modal tabs: Overview & Stay (+ visit history) | Complaints. Edit = guest profile fields only. Add-ons tabs: Requirements, Food to Room, Extend Stay. Auto-assign `GST-####` on book / reuse for past guests.
- **Files:** `Guests.jsx`, `ActionMenu.jsx`, `Rooms.jsx`, `mockData.ts`

## 2026-07-16 — Book Room guest profile + autocomplete

- **Problem:** Book modal only collected name / dates; no ID, nationality, emergency contact, or vehicles; no past-guest reuse.
- **Rule:** Book modal is wide (`max-w-2xl`). Collect NIC/passport, nationality, emergency name+number, vehicle numbers with **Add Vehicle**. Guest name autocomplete from unique `reservationsList` guests; selecting a past guest autofills editable fields. Persist profile fields on the new reservation.
- **Files:** `Rooms.jsx`, `mockData.ts`

## 2026-07-16 — No decorative modal header icons

- **Problem:** View/edit/add modals showed a centered purple icon tile (Eye, Edit, Package, etc.).
- **Rule:** Default popup header is title + optional subtitle + top-right X only. Never add `w-14 h-14 rounded-2xl bg-purple-50/70 ... mx-auto` icon blocks.
- **Files:** Billing, Inventory, InventoryCatalog, Operations, Suppliers (+ restaurant twins)

## 2026-07-16 — Rooms edit modal layout

- **Problem:** Empty space under photo preview; Add Bed was a text link.
- **Rule:** Put Description under Item Photo in the left column. Use compact purple pill for Add Bed (`bg-purple-50 border-purple-100 text-[9px] uppercase rounded-xl`).
- **Files:** `Rooms.jsx`

## 2026-07-16 — Multi bed types

- **Problem:** Single Category dropdown could not express multiple beds.
- **Rule:** Label is **Bed Type**. Form state is `[{ type, qty }]`; persist as formatted `bedType` string via `formatBedsLabel` / `parseBeds`.
- **Files:** `Rooms.jsx`

## 2026-07-16 — Room directory moved into edit

- **Problem:** Global Room Directory duplicated category management.
- **Rule:** Remove page-level directory. Edit Room Type modal is wide (`max-w-4xl`) with tabs: **Edit Details** | **Rooms Directory** (filtered to that category). Nested add/delete modals use `z-[60]`.
- **Files:** `Rooms.jsx`

## 2026-07-16 — Inventory SKU in Product Details

- **Problem:** Header showed `SKU: —`; field was disabled; SKU not saved.
- **Rule:** Seed SKU with the same table formula; header shows `detailForm.sku`; field editable; persist `sku` on update. Mirror hotel + restaurant Inventory/Catalog.
- **Files:** `Inventory.jsx`, `InventoryCatalog.jsx`, restaurant twins

## 2026-07-16 — No modal bottom accent bars

- **Problem:** Purple/red `h-1.5` strips under rounded modals.
- **Rule:** Never add `absolute bottom-0 left-0 right-0 h-1.5 bg-*-600 rounded-b-[28px]`. Remove if found.
- **Files:** Billing, Inventory, Operations, Suppliers (+ restaurant)

## 2026-07-16 — Date filter theme

- **Problem:** Native `input[type=date]` opened OS dark picker.
- **Rule:** Use shared `DateFilter` (light popover, amber active border, purple selected day).
- **Files:** `DateFilter.jsx`, hotel + restaurant `Billing.jsx`

## 2026-07-16 — Action menus standardized

- **Problem:** Inconsistent action menu colors/labels.
- **Rule:** Use `ActionMenu` — View Details / Edit Details / Delete; charcoal text; purple view/edit; red delete. See `.cursor/rules/action-menu.mdc`.
- **Files:** `ActionMenu.jsx`, `Billing.jsx`, `Reservations.jsx`

## 2026-07-16 — Reservations Cancelled tab + Actions

- **Rule:** Status tabs include **Cancelled** after Pending. Table uses Actions menu (View/Edit), not separate View/Edit/Delete columns.
- **Files:** `Reservations.jsx`, `mockData.ts`

## 2026-07-17 — Suppliers: purchase history + supplier report actions

- **Rule:** Supplier row action menu includes **Purchase History** (expandable PO list with line items, payment/delivery details) and **Supplier Report** (KPIs, status breakdown, monthly spend). In **Inventory → Operations → Suppliers** tab use `Operations.jsx` (not standalone `Suppliers.jsx`). PO data is local state in Operations. Page title for `/inventory/operations` is **Operations** in `Layout.jsx` pageTitles.
- **Files:** `Operations.jsx`, `restaurant/Operations.jsx`, `Layout.jsx`, `Suppliers.jsx`, `restaurant/Suppliers.jsx`, `api.js`

## 2026-07-17 — Inventory catalog: department field

- **Rule:** When adding/editing catalog items, require **Department** (Kitchen, Restaurant, Hotel, Bar, Maintenance, Pool, Housekeeping, Spa, Front Office). Shared list: `INVENTORY_DEPARTMENTS` in `inventorySchema.ts`. Show department in catalog table + product details. Persist on create/update (hotel context + restaurant API).
- **Files:** `inventorySchema.ts`, `InventoryCatalog.jsx`, `restaurant/InventoryCatalog.jsx`, `mockData.ts`, `api.js`

## 2026-07-17 — Food-to-Room: dish type + dish name, RMS-connected

- **Rule:** Guests add-ons "Food" tab picks **Dish Type** (category) then **Dish Name** (filtered by type). Source is the shared RMS menu `menuItems` from `components/data/mockData.ts` (HMS food-to-room = RMS menu). Category labels via `FOOD_CATEGORY_LABELS` (Starter/Soup/Main Course/Dessert/Drink); ordered/filtered by `FOOD_CATEGORIES`. Keep ≥5 categories, ≥2 dishes each (added `soups`).
- **Rule:** In add-ons modal, place the **Add Add-on / Add Dish** button directly above the Extras/Food total summary box (not in the section header).
- **Files:** `Guests.jsx`, `components/data/mockData.ts`
