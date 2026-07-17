# Component & Route Map

## Hotel (staff) — `src/app/components/`

| Screen | Path | Component |
|--------|------|-----------|
| Dashboard | `/` | `Dashboard.jsx` |
| Guests | `/guests` | `Guests.jsx` |
| Rooms | `/rooms` | `Rooms.jsx` |
| Reservations | `/reservations` | `Reservations.jsx` |
| Calendar | `/calendar` | `Calendar.jsx` |
| Housekeeping | `/housekeeping` | `Housekeeping.jsx` |
| Inventory | `/inventory` | `Inventory.jsx` |
| Inventory ops | `/inventory/operations` | `Operations.jsx` |
| Sales & Billings | `/billing` | `Billing.jsx` |
| Income | `/income` | `Income.jsx` |
| Expenses | `/expenses` | `Expenses.jsx` |
| Reports | `/reports` | `Reports.jsx` |
| Employees | `/employees` | `Employees.jsx` |
| Settings | `/settings` | `Settings.jsx` |

Nav label **Sales & Billings** → Billing component.

## Restaurant — `src/app/components/restaurant/`

Mirrored modules under `/restaurant/*` (Orders, Kitchen, Tables, Menu, Inventory, Billing, etc.). Prefer editing both trees when UX is shared.

## Salary Manager — `src/app/components/salary/`

Third module via `ModuleSwitcher` under `/salary/*`. Same navy sidebar / gray-50 shell as HMS & RMS. Pages: Dashboard, Employees, Departments, Positions, Locations, Payroll, Attendance, Approvals, Payslips, Salary Components/Grades, Settings, Reports, Users, Audit Logs, My Payslips/Requests. Local demo store: `src/app/data/salaryMockData.js`.

## Shared UI helpers

| File | Role |
|------|------|
| `ActionMenu.jsx` | Default table ⋮ menu (supports `extraItems=[{label,icon,onClick,danger}]`) |
| `DateFilter.jsx` | Themed date filter popover |
| `BookingSuccessModal.jsx` | Post-booking Print / Email confirmation |
| `ModuleSwitcher.jsx` | HMS / RMS / Salary Manager brand dropdown |
| `ui/*` | shadcn-style primitives (Calendar, Popover, …) |
| `styles/theme.css` | CSS variables + global purple button overrides |


## State / data

- Outlet context from `Layout.jsx` / restaurant `Layout.jsx` (lists, toasts, setters).
- Mock seed: `src/app/data/mockData.ts`
- API: `src/services/api.js` (restaurant inventory often API-backed)

## When adding a new screen pattern

1. Copy the closest existing page (table + filters + modal).
2. Use `ActionMenu` / `DateFilter` if applicable.
3. Note the new route + file here.
