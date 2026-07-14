import { Outlet } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { Login } from "./Login";

export function AuthGate() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Login />;
}
