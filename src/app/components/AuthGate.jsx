import { Outlet, Navigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { Login } from "./Login";

// Roles that belong exclusively to RMS — they should never land on HMS routes
const RMS_ONLY_ROLES = ["Cashier", "Waiter", "Chef"];

export function AuthGate() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Login />;

  // If an RMS-only role tries to access an HMS route (anything not under /restaurant),
  // redirect them to /restaurant
  const isOnRestaurantRoute = location.pathname.startsWith("/restaurant");
  if (RMS_ONLY_ROLES.includes(user?.role) && !isOnRestaurantRoute) {
    return <Navigate to="/restaurant" replace />;
  }

  return <Outlet />;
}