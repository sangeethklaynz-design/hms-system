import { createElement, lazy, Suspense } from "react";
import { createBrowserRouter, Outlet } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import { AuthGate } from "./components/AuthGate";
import { Layout } from "./components/Layout";

// Lazy load route components for smaller bundle sizes
const Dashboard = lazy(() => import("./components/Dashboard").then(m => ({ default: m.Dashboard })));
const Guests = lazy(() => import("./components/Guests").then(m => ({ default: m.Guests })));
const Rooms = lazy(() => import("./components/Rooms").then(m => ({ default: m.Rooms })));
const Reservations = lazy(() => import("./components/Reservations").then(m => ({ default: m.Reservations })));
const Calendar = lazy(() => import("./components/Calendar").then(m => ({ default: m.Calendar })));
const Housekeeping = lazy(() => import("./components/Housekeeping").then(m => ({ default: m.Housekeeping })));
const Inventory = lazy(() => import("./components/Inventory").then(m => ({ default: m.Inventory })));
const Billing = lazy(() => import("./components/Billing").then(m => ({ default: m.Billing })));
const Expenses = lazy(() => import("./components/Expenses").then(m => ({ default: m.Expenses })));
const Reports = lazy(() => import("./components/Reports").then(m => ({ default: m.Reports })));
const Employees = lazy(() => import("./components/Employees").then(m => ({ default: m.Employees })));
const Settings = lazy(() => import("./components/Settings").then(m => ({ default: m.Settings })));

// Restaurant UI Components
const RestLayout = lazy(() => import("./components/restaurant/Layout").then(m => ({ default: m.Layout })));
const RestDashboard = lazy(() => import("./components/restaurant/Dashboard").then(m => ({ default: m.Dashboard })));
const RestOrders = lazy(() => import("./components/restaurant/Orders").then(m => ({ default: m.Orders })));
const RestKitchen = lazy(() => import("./components/restaurant/Kitchen").then(m => ({ default: m.Kitchen })));
const RestTables = lazy(() => import("./components/restaurant/Tables").then(m => ({ default: m.Tables })));
const RestMenu = lazy(() => import("./components/restaurant/Menu").then(m => ({ default: m.Menu })));
const RestBilling = lazy(() => import("./components/restaurant/Billing").then(m => ({ default: m.Billing })));
const RestInventory = lazy(() => import("./components/restaurant/Inventory").then(m => ({ default: m.Inventory })));
const RestSuppliers = lazy(() => import("./components/restaurant/Suppliers").then(m => ({ default: m.Suppliers })));
const RestExpenses = lazy(() => import("./components/restaurant/Expenses").then(m => ({ default: m.Expenses })));
const RestEmployees = lazy(() => import("./components/restaurant/Employees").then(m => ({ default: m.Employees })));
const RestReports = lazy(() => import("./components/restaurant/Reports").then(m => ({ default: m.Reports })));
const RestReservations = lazy(() => import("./components/restaurant/Reservations").then(m => ({ default: m.Reservations })));
const RestLoyalty = lazy(() => import("./components/restaurant/Loyalty").then(m => ({ default: m.Loyalty })));
const RestSettings = lazy(() => import("./components/restaurant/Settings").then(m => ({ default: m.Settings })));
const RestKiosk = lazy(() => import("./components/restaurant/Kiosk").then(m => ({ default: m.Kiosk })));
const RestQROrder = lazy(() => import("./components/restaurant/QROrder").then(m => ({ default: m.QROrder })));

// Loading Fallback
const PageLoader = () => createElement(
  "div",
  { className: "flex h-full w-full items-center justify-center p-10 bg-gray-50/20" },
  createElement("div", { className: "inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500" })
);

function AppProviders() {
  return createElement(
    AuthProvider,
    null,
    createElement(Suspense, { fallback: createElement(PageLoader) }, createElement(Outlet))
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: AppProviders,
    children: [
      // Admin / staff routes (auth-protected)
      {
        Component: AuthGate,
        children: [
          {
            Component: Layout,
            children: [
              { index: true, Component: Dashboard },
              { path: "guests", Component: Guests },
              { path: "rooms", Component: Rooms },
              { path: "reservations", Component: Reservations },
              { path: "calendar", Component: Calendar },
              { path: "housekeeping", Component: Housekeeping },
              { path: "inventory", Component: Inventory },
              { path: "billing", Component: Billing },
              { path: "expenses", Component: Expenses },
              { path: "reports", Component: Reports },
              { path: "employees", Component: Employees },
              { path: "settings", Component: Settings },
            ],
          },
          {
            path: "restaurant",
            Component: RestLayout,
            children: [
              { index: true, Component: RestDashboard },
              { path: "orders", Component: RestOrders },
              { path: "kitchen", Component: RestKitchen },
              { path: "tables", Component: RestTables },
              { path: "menu", Component: RestMenu },
              { path: "billing", Component: RestBilling },
              { path: "inventory", Component: RestInventory },
              { path: "suppliers", Component: RestSuppliers },
              { path: "expenses", Component: RestExpenses },
              { path: "reports", Component: RestReports },
              { path: "employees", Component: RestEmployees },
              { path: "reservations", Component: RestReservations },
              { path: "loyalty", Component: RestLoyalty },
              { path: "settings", Component: RestSettings },
            ],
          },
        ],
      },
      // Public self-order routes (no auth required)
      { path: "kiosk", Component: RestKiosk },
      { path: "qr/:tableId", Component: RestQROrder },
      { path: "qr", Component: RestQROrder },
    ],
  },
]);
