import { Outlet, Navigate, useLocation } from "react-router";
import { useAuth, RMS_STRICT_ROLES, RMS_HOME_PATH } from "../context/AuthContext";
import { Login } from "./Login";

// Roles that belong exclusively to RMS — they should never land on HMS routes
const RMS_ONLY_ROLES = ["Cashier", "Waiter", "Chef"];

export function AuthGate() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Login />;

  // If an RMS-only role tries to access an HMS route (anything not under /restaurant),
  // redirect them to their allowed home tab
  const isOnRestaurantRoute = location.pathname.startsWith("/restaurant");
  if (RMS_ONLY_ROLES.includes(user?.role) && !isOnRestaurantRoute) {
    const home = RMS_HOME_PATH[user.role] || "/restaurant";
    return <Navigate to={home} replace />;
  }

  // Strict RMS roles without Dashboard must not stay on bare /restaurant
  if (
    RMS_STRICT_ROLES.includes(user?.role) &&
    location.pathname === "/restaurant" &&
    RMS_HOME_PATH[user.role] &&
    RMS_HOME_PATH[user.role] !== "/restaurant"
  ) {
    return <Navigate to={RMS_HOME_PATH[user.role]} replace />;
  }

  return <Outlet />;
}
