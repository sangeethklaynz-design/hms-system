import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import logoWebp from "../../assets/Logo.webp";

const MODULES = [
  { id: "hms", label: "Hotel Manager", path: "/" },
  { id: "rms", label: "Restaurant Manager", path: "/restaurant" },
  { id: "salary", label: "Salary Manager", path: "/salary" },
];

function BrandRow({ label, compact = false }) {
  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${compact ? "" : "px-0.5"}`}>
      <img
        src={logoWebp}
        className={`${compact ? "w-9 h-9" : "w-11 h-11"} object-contain shrink-0`}
        alt="Billfy Logo"
      />
      <div className="min-w-0 text-left">
        <span
          className={`${
            compact ? "text-[14px]" : "text-[16px]"
          } tracking-tight font-bold block leading-none`}
        >
          Billfy
        </span>
        <p
          className={`${
            compact ? "text-[9px] mt-1" : "text-[10px] mt-1.5"
          } leading-none font-medium opacity-70`}
        >
          {label}
        </p>
      </div>
    </div>
  );
}

/**
 * Custom HMS / RMS / Salary switcher — each option shows logo + Billfy + module name
 * (native <select> cannot render images).
 */
export function ModuleSwitcher({
  current = "hms",
  canSwitch = false,
  onNavigate,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const active = MODULES.find((m) => m.id === current) || MODULES[0];

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!canSwitch) {
    return (
      <div className="flex items-center gap-3 px-1 py-1 flex-1 min-w-0 text-white">
        <BrandRow label={active.label} />
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Switch management system"
        className="w-full flex items-center justify-between gap-1 px-1 py-1 rounded-xl text-white hover:bg-white/5 transition-colors cursor-pointer"
      >
        <BrandRow label={active.label} />
        <ChevronDown
          size={14}
          className={`shrink-0 text-white/60 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#0a1044] border border-white/15 rounded-2xl shadow-2xl overflow-hidden p-1"
        >
          {MODULES.map((mod) => {
            const selected = mod.id === current;
            return (
              <button
                key={mod.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  setOpen(false);
                  if (mod.id !== current) onNavigate?.(mod.path);
                }}
                className={`w-full flex items-center rounded-xl px-2 py-2 transition-colors cursor-pointer text-left text-white ${
                  selected
                    ? "bg-white/20 border border-white/35 shadow-sm"
                    : "border border-transparent hover:bg-white/10"
                }`}
              >
                <BrandRow label={mod.label} compact />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
