import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Hotel, Eye, EyeOff, Loader2, AlertCircle, Lock, Mail, KeyRound, CheckCircle2, Copy } from "lucide-react";
import { loginSchema } from "../../validations/loginSchema";
import { useAuth, ROLE_LABELS } from "../context/AuthContext";

const HMS_DEMO_ACCOUNTS = [
  { label: "Admin",      role: "Admin",        email: "hms.admin@billify.com",      password: "admin123",        color: "from-violet-500 to-purple-600" },
  { label: "Reception", role: "Reception",    email: "reception@billify.com",      password: "reception123",    color: "from-blue-500 to-indigo-500" },
  { label: "Accountant",role: "HMSAccountant",email: "hms.accountant@billify.com", password: "hmsaccounts123",  color: "from-amber-500 to-yellow-500" },
  { label: "Housekeep", role: "Housekeeping", email: "housekeeping@billify.com",   password: "housekeeping123", color: "from-emerald-500 to-teal-500" },
];

const RMS_DEMO_ACCOUNTS = [
  { label: "Admin",      role: "Admin",      email: "admin@billify.com",      password: "admin123",    color: "from-violet-500 to-purple-600" },
  { label: "Cashier",   role: "Cashier",    email: "cashier@billify.com",    password: "cashier123",  color: "from-blue-500 to-indigo-500" },
  { label: "Waiter",    role: "Waiter",     email: "waiter@billify.com",     password: "waiter123",   color: "from-emerald-500 to-teal-500" },
  { label: "Chef",      role: "Chef",       email: "chef@billify.com",       password: "kitchen123",  color: "from-orange-500 to-red-500" },
  { label: "Accountant",role: "Accountant", email: "accountant@billify.com", password: "accounts123", color: "from-amber-500 to-yellow-500" },
];

const DEMO_ACCOUNTS = [...HMS_DEMO_ACCOUNTS]; // kept for fillDemo compatibility

const VALID_ACTIVATION_KEYS = ["BLFY-2026-PREM", "BLFY-DEMO-9999", "REST-ENT-2026X"];
const DEMO_KEY = "BLFY-2026-PREM";

function formatKeyInput(raw) {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const parts = [cleaned.slice(0, 4), cleaned.slice(4, 8), cleaned.slice(8, 12)];
  return parts.filter(Boolean).join("-");
}

export function Login() {
  const { login } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [copied, setCopied] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      activationKey: "",
    },
  });

  const activationKey = watch("activationKey");
  const keyValid = activationKey?.length === 14 ? VALID_ACTIVATION_KEYS.includes(activationKey) : null;

  const handleKeyChange = (e) => {
    const formatted = formatKeyInput(e.target.value);
    if (formatted.replace(/-/g, "").length > 12) return;
    setValue("activationKey", formatted);
  };

  const onSubmit = async (data) => {
    setLoginError("");
    if (!VALID_ACTIVATION_KEYS.includes(data.activationKey)) {
      setLoginError("Invalid activation key. Please check and try again.");
      return;
    }
    const result = await login(data.email, data.password);
    if (!result.success) setLoginError(result.error ?? "Login failed");
  };

  const fillDemo = (acc) => {
    setValue("email", acc.email);
    setValue("password", acc.password);
    if (!VALID_ACTIVATION_KEYS.includes(activationKey)) {
      setValue("activationKey", DEMO_KEY);
    }
    setLoginError("");
  };

  const copyDemoKey = () => {
    navigator.clipboard.writeText(DEMO_KEY);
    setCopied(true);
    setValue("activationKey", DEMO_KEY);
    setTimeout(() => setCopied(false), 2000);
  };

  const keyBorderClass =
    keyValid === true  ? "border-emerald-400 focus:border-emerald-500" :
    keyValid === false ? "border-red-400 focus:border-red-500" :
    "border-gray-200 focus:border-amber-400";

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-white flex items-center justify-center p-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-300/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-orange-300/15 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-2xl shadow-amber-500/30 mb-4">
            <Hotel size={26} className="text-white" />
          </div>
          <h1 className="text-gray-900 text-2xl tracking-tight font-semibold">Billfy</h1>
          <p className="text-gray-400 text-xs mt-1">Hotel and Restaurant Management System</p>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-7 shadow-xl shadow-gray-200/60">
          <div className="flex items-center gap-2 mb-5">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-[10px] text-gray-400 flex items-center gap-1.5">
              <Lock size={10} />JWT · Secured
            </span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10px] text-gray-500 uppercase tracking-wider">Activation Key</label>
                <button type="button" onClick={copyDemoKey}
                  className="flex items-center gap-1 text-[9px] text-amber-500 hover:text-amber-600 transition-colors">
                  {copied ? <><CheckCircle2 size={9} />Copied!</> : <><Copy size={9} />Use demo key</>}
                </button>
              </div>
              <div className="relative">
                <KeyRound size={13} className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${keyValid === true ? "text-emerald-500" : keyValid === false ? "text-red-400" : "text-gray-400"}`} />
                <input
                  type="text" placeholder="XXXX-XXXX-XXXX"
                  {...register("activationKey")}
                  onChange={handleKeyChange}
                  maxLength={14}
                  className={`w-full bg-gray-50 border rounded-xl pl-9 pr-9 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none focus:bg-white transition-all font-mono tracking-widest ${errors.activationKey ? "border-red-400 focus:border-red-500" : keyValid === true ? "border-emerald-400 focus:border-emerald-500" : keyValid === false ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400"}`}
                />
                {keyValid === true && <CheckCircle2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500" />}
                {(errors.activationKey || keyValid === false) && <AlertCircle size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-400" />}
              </div>
              {keyValid === true && (
                <p className="text-[9px] text-emerald-600 mt-1 flex items-center gap-1">
                  <CheckCircle2 size={8} />License verified — Premium plan active
                </p>
              )}
              {errors.activationKey && (
                <p className="text-[9px] text-red-500 mt-1">{errors.activationKey.message}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-[9px] text-gray-400">credentials</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <div>
              <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5">Email Address</label>
              <div className="relative">
                <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email" autoComplete="email"
                  placeholder="you@billify.com"
                  {...register("email")}
                  className={`w-full bg-gray-50 border rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all ${errors.email ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400 focus:bg-white"}`}
                />
              </div>
              {errors.email && <p className="text-[9px] text-red-500 mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1.5">Password</label>
              <div className="relative">
                <Lock size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPass ? "text" : "password"} autoComplete="current-password"
                  placeholder="••••••••"
                  {...register("password")}
                  className={`w-full bg-gray-50 border rounded-xl pl-9 pr-10 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all ${errors.password ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-amber-400 focus:bg-white"}`}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {errors.password && <p className="text-[9px] text-red-500 mt-1">{errors.password.message}</p>}
            </div>

            {loginError && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                <AlertCircle size={13} className="text-red-500 shrink-0" />
                <span className="text-xs text-red-600">{loginError}</span>
              </div>
            )}

            <button type="submit" disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-medium shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all disabled:opacity-60 flex items-center justify-center gap-2 mt-1">
              {isSubmitting ? <><Loader2 size={14} className="animate-spin" />Signing in…</> : "Sign In"}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-[9px] text-gray-400 text-center mb-2">Demo Activation Keys</p>
            <div className="flex flex-wrap gap-1.5 justify-center">
              {VALID_ACTIVATION_KEYS.map((k) => (
                <button key={k} type="button" onClick={() => { setActivationKey(k); setKeyValid(true); setError(""); }}
                  className={`font-mono text-[9px] px-2 py-1 rounded-lg border transition-all ${activationKey === k ? "border-amber-400 bg-amber-50 text-amber-600" : "border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-600"}`}>
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-3">
          {/* HMS Demo Accounts */}
          <div>
            <p className="text-[9px] text-gray-400 mb-2 font-semibold uppercase tracking-wider">Hotel Manager (HMS)</p>
            <div className="grid grid-cols-4 gap-2">
              {HMS_DEMO_ACCOUNTS.map((acc) => (
                <button key={acc.role} type="button" onClick={() => fillDemo(acc)}
                  className={`group flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                    watch("email") === acc.email
                      ? "border-amber-300 bg-amber-50"
                      : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                  }`}>
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${acc.color} flex items-center justify-center text-white text-[9px] font-semibold`}>
                    {acc.label[0]}
                  </div>
                  <span className="text-[9px] text-gray-400 group-hover:text-gray-600 leading-none">{acc.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 space-y-0.5">
              {HMS_DEMO_ACCOUNTS.map((acc) => (
                <div key={acc.role} className="flex items-center gap-2 text-[9px] text-gray-400">
                  <span className="w-16 text-gray-500 shrink-0">{acc.label}</span>
                  <span className="font-mono truncate">{acc.email}</span>
                  <span className="text-gray-300 mx-1">·</span>
                  <span className="font-mono text-gray-300 shrink-0">{acc.password}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-[9px] text-gray-400 mb-2 font-semibold uppercase tracking-wider">Restaurant Manager (RMS)</p>
            <div className="grid grid-cols-5 gap-2">
              {RMS_DEMO_ACCOUNTS.map((acc) => (
                <button key={acc.email} type="button" onClick={() => fillDemo(acc)}
                  className={`group flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                    watch("email") === acc.email
                      ? "border-amber-300 bg-amber-50"
                      : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                  }`}>
                  <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${acc.color} flex items-center justify-center text-white text-[9px] font-semibold`}>
                    {acc.label[0]}
                  </div>
                  <span className="text-[9px] text-gray-400 group-hover:text-gray-600 leading-none">{acc.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 space-y-0.5">
              {RMS_DEMO_ACCOUNTS.map((acc) => (
                <div key={acc.email} className="flex items-center gap-2 text-[9px] text-gray-400">
                  <span className="w-16 text-gray-500 shrink-0">{acc.label}</span>
                  <span className="font-mono truncate">{acc.email}</span>
                  <span className="text-gray-300 mx-1">·</span>
                  <span className="font-mono text-gray-300 shrink-0">{acc.password}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-gray-300 mt-4">
          Secured with JWT + bcrypt · Activation Key required · Billify v2.0
        </p>
      </div>
    </div>
  );
}