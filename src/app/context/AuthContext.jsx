import { createContext, useContext, useState } from "react";
import { authAPI } from "../../services/api";

// ─── RMS Role avatars/labels/access (unchanged) ───────────────────────────────
const ROLE_AVATARS = {
  // RMS roles
  Admin: "AM", Cashier: "CA", Waiter: "WA", Chef: "CH", Accountant: "AC",
  // HMS-specific roles
  Reception: "RC", HMSAccountant: "HA", Housekeeping: "HK",
};

/** Roles with strict client-side RMS tab access (Settings matrix). Admin is unrestricted. */
export const RMS_STRICT_ROLES = ["Cashier", "Waiter", "Chef", "Accountant"];

/** Default landing path per RMS staff role (roles without Dashboard). */
export const RMS_HOME_PATH = {
  Cashier: "/restaurant",
  Waiter: "/restaurant/orders",
  Chef: "/restaurant/kitchen",
  Accountant: "/restaurant",
};

function perm(module_name, can_write = true) {
  return { module_name, can_read: true, can_write };
}

/**
 * Strict RMS permissions — matches restaurant Settings "Roles & Permissions".
 * Modules align with restaurant Layout pathToModule keys.
 * Cashier: Dashboard, Orders, Billing, Reservations
 * Waiter: Orders, Kitchen, Tables
 * Chef: Kitchen, Inventory
 * Accountant: Dashboard, Billing, Expenses, Reports
 */
export const RMS_ROLE_PERMISSIONS = {
  Cashier: [
    perm("dashboard"),
    perm("orders"),
    perm("sales"),
    perm("reservations"),
  ],
  Waiter: [
    perm("orders"),
    perm("kitchen"),
    perm("tables"),
  ],
  Chef: [
    perm("kitchen"),
    perm("inventory"),
  ],
  Accountant: [
    perm("dashboard"),
    perm("sales"),
    perm("expenses"),
    perm("reports"),
  ],
};

// ROLE_ACCESS — path lists for docs / legacy; RMS Layout uses hasPermission + pathToModule
export const ROLE_ACCESS = {
  Admin: [
    "/restaurant", "/restaurant/orders", "/restaurant/kitchen", "/restaurant/tables",
    "/restaurant/menu", "/restaurant/inventory", "/restaurant/billing", "/restaurant/expenses",
    "/restaurant/reports", "/restaurant/employees", "/restaurant/employees/shift-history",
    "/restaurant/reservations", "/restaurant/settings",
  ],
  Cashier: ["/restaurant", "/restaurant/orders", "/restaurant/billing", "/restaurant/reservations"],
  Waiter: ["/restaurant/orders", "/restaurant/kitchen", "/restaurant/tables"],
  Chef: ["/restaurant/kitchen", "/restaurant/inventory"],
  Accountant: ["/restaurant", "/restaurant/billing", "/restaurant/expenses", "/restaurant/reports"],
  // HMS-specific roles
  Reception:     ["/", "/guests", "/rooms", "/services", "/reservations", "/calendar", "/housekeeping"],
  HMSAccountant: ["/billing", "/income", "/expenses", "/restaurant", "/restaurant/billing", "/restaurant/expenses"],
  Housekeeping:  ["/housekeeping"],
};

export const ROLE_LABELS = {
  // RMS roles
  Admin: "Administrator", Cashier: "Cashier", Waiter: "Waiter",
  Chef: "Chef", Accountant: "Accountant",
  // HMS-specific roles
  Reception: "Reception Staff", HMSAccountant: "Hotel Accountant", Housekeeping: "Housekeeping Staff",
};

// ─── HMS Role permission sets ─────────────────────────────────────────────────
const HMS_ROLE_PERMISSIONS = {
  Admin: [
    { module_name: "dashboard",    can_read: true, can_write: true },
    { module_name: "reservations", can_read: true, can_write: true },
    { module_name: "rooms",        can_read: true, can_write: true },
    { module_name: "calendar",     can_read: true, can_write: true },
    { module_name: "housekeeping", can_read: true, can_write: true },
    { module_name: "inventory",    can_read: true, can_write: true },
    { module_name: "sales",        can_read: true, can_write: true },
    { module_name: "expenses",     can_read: true, can_write: true },
    { module_name: "reports",      can_read: true, can_write: true },
    { module_name: "employees",    can_read: true, can_write: true },
    { module_name: "settings",     can_read: true, can_write: true },
  ],
  Reception: [
    { module_name: "dashboard",    can_read: true,  can_write: false },
    { module_name: "reservations", can_read: true,  can_write: true  },
    { module_name: "rooms",        can_read: true,  can_write: false },
    { module_name: "calendar",     can_read: true,  can_write: false },
    { module_name: "housekeeping", can_read: true,  can_write: true  },
  ],
  HMSAccountant: [
    { module_name: "sales",        can_read: true, can_write: true },
    { module_name: "expenses",     can_read: true, can_write: true },
    // RMS finance access (billing maps to "sales", expenses to "expenses" in both systems)
  ],
  Housekeeping: [
    { module_name: "housekeeping", can_read: true, can_write: true },
  ],
};

// ─── Dummy JWT functions (for demo only) ─────────────────────────────────────
const decodeToken = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    if (payload.exp && payload.exp < Date.now() / 1000) return null;
    return {
      id: payload.id,
      role: payload.role,
      token,
      exp: payload.exp ? payload.exp * 1000 : Date.now() + 8 * 60 * 60 * 1000,
    };
  } catch {
    return null;
  }
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      // Read full persisted user object (name, avatar, email, role, permissions)
      const storedUser = localStorage.getItem("billify_user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        // Verify token hasn't expired
        const stored = localStorage.getItem("billify_token");
        if (stored) {
          const decoded = decodeToken(stored);
          if (!decoded) {
            localStorage.removeItem("billify_user");
            localStorage.removeItem("billify_token");
            localStorage.removeItem("billify_permissions");
            return null;
          }
        }
        return parsed;
      }
      // Fallback: try to reconstruct from JWT (backwards compat)
      const stored = localStorage.getItem("billify_token");
      if (!stored) return null;
      const decoded = decodeToken(stored);
      if (!decoded) return null;
      const storedPerms = localStorage.getItem("billify_permissions");
      decoded.permissions = storedPerms ? JSON.parse(storedPerms) : [];
      return decoded;
    } catch { return null; }
  });

  const login = async (email, password) => {
    try {
      // Call the real backend API
      const response = await authAPI.login(email, password);
      
      if (!response.token) {
        return { success: false, error: "No token received from server" };
      }

      const decoded = decodeToken(response.token);
      if (!decoded) {
        return { success: false, error: "Invalid token received" };
      }

      const authUser = {
        id: decoded.id,
        name: response.user?.name || "User",
        email: email,
        role: decoded.role,
        avatar: ROLE_AVATARS[decoded.role] || "U",
        token: response.token,
        exp: decoded.exp,
        permissions: response.user?.permissions || [],
      };

      localStorage.setItem("billify_permissions", JSON.stringify(authUser.permissions));
      localStorage.setItem("billify_token", response.token);
      localStorage.setItem("billify_user", JSON.stringify(authUser));
      setUser(authUser);
      return { success: true };
    } catch (error) {
      console.warn("Backend API login failed, trying demo mock accounts:", error);
      
      // ─── Demo accounts ────────────────────────────────────────────────────
      // RMS demo accounts
      const rmsAccounts = {
        "admin@billify.com":      { role: "Admin",      name: "Admin User",       password: "admin123"    },
        "cashier@billify.com":    { role: "Cashier",    name: "Nuwan Perera",     password: "cashier123"  },
        "waiter@billify.com":     { role: "Waiter",     name: "Kumari Silva",     password: "waiter123"   },
        "chef@billify.com":       { role: "Chef",       name: "Tharaka Fernando", password: "kitchen123"  },
        "accountant@billify.com": { role: "Accountant", name: "Nishani Perera",   password: "accounts123" },
      };

      // HMS-specific demo accounts
      const hmsAccounts = {
        "hms.admin@billify.com":         { role: "Admin",        name: "Hotel Admin",           password: "admin123"        },
        "reception@billify.com":         { role: "Reception",    name: "Reception Staff",       password: "reception123"    },
        "hms.accountant@billify.com":    { role: "HMSAccountant", name: "Hotel Accountant",     password: "hmsaccounts123"  },
        "housekeeping@billify.com":      { role: "Housekeeping", name: "Housekeeping Staff",    password: "housekeeping123" },
      };

      const allAccounts = { ...rmsAccounts, ...hmsAccounts };
      const demoAcc = allAccounts[email.toLowerCase()];

      if (demoAcc && password === demoAcc.password) {
        const payload = {
          id: demoAcc.role.toLowerCase() + "_id",
          role: demoAcc.role,
          exp: Math.floor(Date.now() / 1000) + 8 * 3600,
        };
        const dummyToken = "header." + btoa(JSON.stringify(payload)) + ".signature";

        // HMS roles → HMS_ROLE_PERMISSIONS; RMS staff → strict RMS matrix; Admin → full
        const isHmsRole = ["Reception", "HMSAccountant", "Housekeeping"].includes(demoAcc.role);
        const isRmsStrict = RMS_STRICT_ROLES.includes(demoAcc.role);
        const adminFullPerms = [
          perm("dashboard"),
          perm("orders"),
          perm("kitchen"),
          perm("tables"),
          perm("menu"),
          perm("inventory"),
          perm("sales"),
          perm("expenses"),
          perm("reports"),
          perm("employees"),
          perm("reservations"),
          perm("loyalty"),
          perm("settings"),
          // HMS modules when Admin switches to hotel
          perm("rooms"),
          perm("calendar"),
          perm("housekeeping"),
        ];
        const permissions = isHmsRole
          ? (HMS_ROLE_PERMISSIONS[demoAcc.role] || [])
          : isRmsStrict
            ? (RMS_ROLE_PERMISSIONS[demoAcc.role] || [])
            : adminFullPerms;

        const authUser = {
          id: payload.id,
          name: demoAcc.name,
          email: email,
          role: demoAcc.role,
          avatar: ROLE_AVATARS[demoAcc.role] || "U",
          token: dummyToken,
          exp: payload.exp * 1000,
          permissions,
        };
        
        localStorage.setItem("billify_permissions", JSON.stringify(authUser.permissions));
        localStorage.setItem("billify_token", dummyToken);
        localStorage.setItem("billify_user", JSON.stringify(authUser));
        setUser(authUser);
        return { success: true };
      }

      return {
        success: false,
        error: "Cannot connect to server, and demo credentials did not match.",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("billify_token");
    localStorage.removeItem("billify_permissions");
    localStorage.removeItem("billify_user");
    setUser(null);
  };

  const hasPermission = (moduleName, action = "can_read") => {
    if (user?.role === "Admin") return true;
    // Strict RMS staff: always enforce Settings matrix (ignore stale/full localStorage perms)
    if (RMS_STRICT_ROLES.includes(user?.role)) {
      const rolePerm = RMS_ROLE_PERMISSIONS[user.role]?.find((p) => p.module_name === moduleName);
      return rolePerm ? !!rolePerm[action] : false;
    }
    const entry = user?.permissions?.find((p) => p.module_name === moduleName);
    return entry ? !!entry[action] : false;
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, hasPermission, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}