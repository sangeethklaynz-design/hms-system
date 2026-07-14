import { useState, useEffect } from "react";
import { ChefHat, Search, ShoppingCart, Plus, Minus, Trash2, CheckCircle2, ChevronLeft, Star, Clock, X, QrCode, Flame } from "lucide-react";
import { menuItems, fmtCurrency } from "../data/mockData";

const VAT = 0.15;
const POINTS_PER_10 = 1; // 1 point per Rs.10

const CATEGORY_LABELS = {
  all: "All Items", starters: "Starters", mains: "Mains", desserts: "Desserts", drinks: "Drinks",
};

const PAY_ICONS = { cash: "💵", card: "💳", mobile: "📱" };
const PAY_LABELS = { cash: "Cash", card: "Card / Tap", mobile: "eZ Cash / FriMi" };

function TierBadge({ pts }) {
  const tier = pts >= 15000 ? { label: "Platinum", color: "#e5e4e2" }
    : pts >= 5000 ? { label: "Gold", color: "#ffd700" }
    : pts >= 1000 ? { label: "Silver", color: "#adb5bd" }
    : { label: "Bronze", color: "#cd7f32" };
  return (
    <span className="text-[10px] px-1.5 py-0.5 rounded-full border" style={{ color: tier.color, borderColor: tier.color, background: tier.color + "22" }}>
      {tier.label}
    </span>
  );
}

export function Kiosk() {
  const [step, setStep] = useState("welcome");
  const [orderMode, setOrderMode] = useState("dine-in");
  const [tableNo, setTableNo] = useState(null);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [payMethod, setPayMethod] = useState("card");
  const [memberPhone, setMemberPhone] = useState("");
  const [memberFound, setMemberFound] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [memberPts, setMemberPts] = useState(0);
  const [notes, setNotes] = useState("");
  const [orderId, setOrderId] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [idleTimer, setIdleTimer] = useState(0);

  // Idle timeout → back to welcome after 120s
  useEffect(() => {
    if (step === "welcome") return;
    const interval = setInterval(() => setIdleTimer((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [step]);
  useEffect(() => {
    if (idleTimer >= 120) { resetKiosk(); }
  }, [idleTimer]);
  const resetIdle = () => setIdleTimer(0);

  const resetKiosk = () => {
    setStep("welcome"); setCart([]); setCategory("all"); setSearch("");
    setMemberPhone(""); setMemberFound(false); setMemberName(""); setMemberPts(0);
    setNotes(""); setOrderId(""); setCartOpen(false); setIdleTimer(0);
  };

  const filtered = menuItems.filter((m) => {
    const catOk = category === "all" || m.category === category;
    const searchOk = !search || m.name.toLowerCase().includes(search.toLowerCase());
    return catOk && searchOk && m.available;
  });

  const addToCart = (item) => {
    resetIdle();
    setCart((prev) => {
      const ex = prev.find((c) => c.menuItemId === item.id);
      if (ex) return prev.map((c) => c.menuItemId === item.id ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { menuItemId: item.id, name: item.name, qty: 1, price: item.price }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) => prev.map((c) => c.menuItemId === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c).filter((c) => c.qty > 0));
  };

  const getQty = (id) => cart.find((c) => c.menuItemId === id)?.qty ?? 0;

  const subtotal = cart.reduce((s, c) => s + c.qty * c.price, 0);
  const tax = Math.round(subtotal * VAT);
  const total = subtotal + tax;
  const earnedPts = Math.floor(total / 10) * POINTS_PER_10;

  const lookupMember = () => {
    if (memberPhone.trim().length < 9) return;
    if (memberPhone.includes("77 201") || memberPhone === "0772010001") {
      setMemberFound(true); setMemberName("Anura Perera"); setMemberPts(8420);
    } else if (memberPhone.includes("76 203") || memberPhone === "0762030003") {
      setMemberFound(true); setMemberName("Chaminda Fernando"); setMemberPts(22100);
    } else {
      setMemberFound(false); setMemberName(""); setMemberPts(0);
    }
  };

  const placeOrder = () => {
    const id = `KSK-${Date.now().toString().slice(-6)}`;
    setOrderId(id);
    setStep("confirm");
  };

  if (step === "welcome") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-white flex flex-col items-center justify-center relative overflow-hidden select-none">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-amber-300/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-orange-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center gap-8 px-6 text-center">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-2xl shadow-amber-500/30">
            <ChefHat size={44} className="text-white" />
          </div>
          <div>
            <h1 className="text-5xl text-gray-900 tracking-tight mb-2">Billify</h1>
            <p className="text-gray-400 text-lg">Self-Order Kiosk</p>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-sm mt-4">
            <button
              onClick={() => { setOrderMode("dine-in"); setStep("menu"); }}
              className="w-full py-5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-lg shadow-xl shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              🍽️&nbsp;&nbsp;Dine In
            </button>
            <button
              onClick={() => { setOrderMode("takeaway"); setStep("menu"); }}
              className="w-full py-5 rounded-2xl bg-white border border-gray-200 text-gray-700 text-lg hover:bg-gray-50 active:scale-[0.98] transition-all shadow-sm"
            >
              🥡&nbsp;&nbsp;Takeaway
            </button>
          </div>

          <div className="flex items-center gap-2 mt-6 text-gray-400 text-sm">
            <QrCode size={14} />
            <span>Or scan QR code at your table to order on your phone</span>
          </div>
        </div>

        <p className="absolute bottom-6 text-gray-300 text-xs">Tap anywhere to start · Billify Restaurant Manager</p>
      </div>
    );
  }

  if (step === "confirm") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-6 text-center select-none">
        <div className="max-w-md w-full flex flex-col items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <CheckCircle2 size={44} className="text-emerald-500" />
          </div>
          <div>
            <h2 className="text-3xl text-gray-900 mb-2">Order Placed!</h2>
            <p className="text-gray-400">Your order has been sent to the kitchen.</p>
          </div>

          <div className="w-full bg-white border border-gray-100 rounded-2xl p-5 text-left space-y-3 shadow-sm">
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Order ID</span>
              <span className="text-amber-600 font-mono">{orderId}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Type</span>
              <span className="text-gray-800 text-sm capitalize">{orderMode === "dine-in" ? `Dine-in${tableNo ? ` · Table ${tableNo}` : ""}` : "Takeaway"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Total Paid</span>
              <span className="text-gray-800">{fmtCurrency(total)}</span>
            </div>
            {memberFound && (
              <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                <span className="text-gray-400 text-sm">Points Earned</span>
                <span className="text-amber-600">+{earnedPts} pts 🎉</span>
              </div>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 w-full text-center">
            <p className="text-amber-600 text-sm flex items-center justify-center gap-2">
              <Clock size={14} /> Estimated wait: <strong>15–20 mins</strong>
            </p>
          </div>

          {memberFound && (
            <p className="text-gray-400 text-xs">Updated balance: {(memberPts + earnedPts).toLocaleString()} pts for {memberName}</p>
          )}

          <button onClick={resetKiosk} className="mt-2 w-full py-4 rounded-2xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all shadow-sm">
            ← Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (step === "checkout") {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col select-none" onClick={resetIdle}>
        <header className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 bg-white">
          <button onClick={() => setStep("cart")} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-all">
            <ChevronLeft size={18} />
          </button>
          <h2 className="flex-1 text-center text-gray-800 font-semibold">Checkout</h2>
          <div className="w-9" />
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 max-w-lg mx-auto w-full">
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Order Summary</p>
            <div className="space-y-2 mb-3">
              {cart.map((c) => (
                <div key={c.menuItemId} className="flex justify-between text-sm">
                  <span className="text-gray-600">{c.name} × {c.qty}</span>
                  <span className="text-gray-800">{fmtCurrency(c.qty * c.price)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-400"><span>Subtotal</span><span>{fmtCurrency(subtotal)}</span></div>
              <div className="flex justify-between text-gray-400"><span>VAT (15%)</span><span>{fmtCurrency(tax)}</span></div>
              <div className="flex justify-between text-gray-800 pt-1 border-t border-gray-100">
                <span>Total</span><span className="text-amber-600">{fmtCurrency(total)}</span>
              </div>
            </div>
          </div>

          {orderMode === "dine-in" && (
            <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
              <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Table Number</p>
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <button key={n} onClick={() => setTableNo(n)}
                    className={`py-2.5 rounded-xl text-sm transition-all ${tableNo === n ? "bg-amber-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Loyalty Member (Optional)</p>
            <div className="flex gap-2">
              <input type="tel" placeholder="+94 7x xxx xxxx"
                value={memberPhone} onChange={(e) => { setMemberPhone(e.target.value); setMemberFound(false); }}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-amber-400"
              />
              <button onClick={lookupMember} className="px-4 py-2.5 bg-amber-50/50 border border-amber-400/40 text-amber-600 rounded-xl text-sm font-semibold tracking-wide hover:bg-amber-100/50 transition-all shadow-sm">
                Look up
              </button>
            </div>
            {memberFound && (
              <div className="mt-3 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <div className="flex-1 text-sm">
                  <p className="text-gray-800">{memberName}</p>
                  <p className="text-gray-400 text-xs">{memberPts.toLocaleString()} pts · +{earnedPts} pts today</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Payment Method</p>
            <div className="grid grid-cols-3 gap-2">
              {["cash", "card", "mobile"].map((m) => (
                <button key={m} onClick={() => setPayMethod(m)}
                  className={`py-3 rounded-xl flex flex-col items-center gap-1.5 text-xs font-semibold tracking-wide transition-all ${payMethod === m ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "bg-gray-50 border border-gray-100 text-gray-500 hover:bg-gray-100"}`}>
                  <span className="text-2xl">{PAY_ICONS[m]}</span>
                  {PAY_LABELS[m]}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-xs text-gray-400 mb-3 uppercase tracking-wider">Special Requests</p>
            <textarea rows={2} placeholder="e.g. Less spicy, no onions…"
              value={notes} onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-amber-400 resize-none"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-100 bg-white max-w-lg mx-auto w-full">
          <button onClick={placeOrder}
            disabled={orderMode === "dine-in" && !tableNo}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-xl hover:shadow-amber-500/20 transition-all text-base">
            {orderMode === "dine-in" && !tableNo ? "Select a table to continue" : `Place Order · ${fmtCurrency(total)}`}
          </button>
        </div>
      </div>
    );
  }

  if (step === "cart") {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col select-none" onClick={resetIdle}>
        <header className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 bg-white">
          <button onClick={() => setStep("menu")} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-all">
            <ChevronLeft size={18} />
          </button>
          <h2 className="flex-1 text-center text-gray-800 font-semibold">Your Order</h2>
          <div className="w-9" />
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 max-w-lg mx-auto w-full">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3 text-gray-300">
              <ShoppingCart size={40} />
              <p>Your cart is empty</p>
            </div>
          ) : (
            cart.map((item) => {
              const meta = menuItems.find((m) => m.id === item.menuItemId);
              return (
                <div key={item.menuItemId} className="flex items-center gap-3 bg-white border border-gray-100 rounded-2xl p-3 shadow-sm">
                  {meta && <img src={meta.image} alt={item.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 truncate">{item.name}</p>
                    <p className="text-xs text-amber-600">{fmtCurrency(item.price)} each</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => updateQty(item.menuItemId, -1)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-all">
                      {item.qty === 1 ? <Trash2 size={14} className="text-red-500" /> : <Minus size={14} />}
                    </button>
                    <span className="w-6 text-center text-sm text-gray-800">{item.qty}</span>
                    <button onClick={() => updateQty(item.menuItemId, 1)} className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center hover:bg-amber-200 transition-all">
                      <Plus size={14} className="text-amber-600" />
                    </button>
                  </div>
                  <p className="w-20 text-right text-sm text-gray-800 shrink-0">{fmtCurrency(item.qty * item.price)}</p>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-5 py-4 border-t border-gray-100 bg-white max-w-lg mx-auto w-full space-y-3">
            <div className="flex justify-between text-sm text-gray-400">
              <span>Subtotal</span><span>{fmtCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-400">
              <span>VAT (15%)</span><span>{fmtCurrency(tax)}</span>
            </div>
            <div className="flex justify-between text-base text-gray-800 border-t border-gray-100 pt-2">
              <span>Total</span><span className="text-amber-600">{fmtCurrency(total)}</span>
            </div>
            <button onClick={() => setStep("checkout")} className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-xl hover:shadow-amber-500/20 transition-all text-base">
              Continue to Checkout →
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col select-none" onClick={resetIdle}>
      <header className="flex items-center gap-3 px-5 py-3 border-b border-gray-100 bg-white shrink-0">
        <button onClick={() => setStep("welcome")} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 transition-all">
          <ChevronLeft size={18} />
        </button>
        <div className="flex items-center gap-2">
          <ChefHat size={18} className="text-amber-500" />
          <span className="text-sm text-gray-800">Billify · {orderMode === "dine-in" ? "Dine In" : "Takeaway"}</span>
        </div>
        <div className="flex-1 flex items-center bg-gray-100 border border-gray-200 rounded-xl px-3 py-2 gap-2 ml-2">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input type="text" placeholder="Search dishes…" value={search} onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 focus:outline-none" />
        </div>
        <button onClick={() => setStep("cart")} className="relative p-2.5 rounded-xl bg-amber-50/50 border border-amber-400/40 hover:bg-amber-100/50 transition-all shadow-sm">
          <ShoppingCart size={18} className="text-amber-600" />
          {cart.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 rounded-full text-[10px] text-white font-bold flex items-center justify-center">
              {cart.reduce((s, c) => s + c.qty, 0)}
            </span>
          )}
        </button>
      </header>

      <div className="flex gap-2 px-5 py-3 overflow-x-auto border-b border-gray-100 shrink-0 scrollbar-hide bg-white">
        {Object.keys(CATEGORY_LABELS).map((cat) => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-xl text-sm whitespace-nowrap transition-all shrink-0 ${category === cat ? "bg-amber-500 text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}>
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 max-w-6xl mx-auto">
          {filtered.map((item) => {
            const qty = getQty(item.id);
            return (
              <div key={item.id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden flex flex-col hover:border-amber-200 hover:shadow-md transition-all group shadow-sm">
                <div className="relative">
                  <img src={item.image} alt={item.name} className="w-full h-36 object-cover" />
                  {item.popular && (
                    <div className="absolute top-2 left-2 flex items-center gap-1 bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full">
                      <Flame size={9} /><span>Popular</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 p-3 flex flex-col gap-2">
                  <p className="text-sm text-gray-800 leading-snug">{item.name}</p>
                  <p className="text-[10px] text-gray-400 leading-relaxed line-clamp-2">{item.description}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="text-amber-600 text-sm">{fmtCurrency(item.price)}</span>
                    {qty === 0 ? (
                      <button onClick={() => addToCart(item)}
                        className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center hover:bg-amber-200 transition-all">
                        <Plus size={16} className="text-amber-600" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => updateQty(item.id, -1)} className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-all">
                          <Minus size={13} />
                        </button>
                        <span className="text-sm w-4 text-center text-amber-600">{qty}</span>
                        <button onClick={() => addToCart(item)} className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center hover:bg-amber-200 transition-all">
                          <Plus size={13} className="text-amber-600" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {cart.length > 0 && (
        <div className="px-5 py-3 border-t border-gray-100 bg-white shrink-0">
          <button onClick={() => setStep("cart")}
            className="w-full max-w-2xl mx-auto flex items-center justify-between py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-xl hover:shadow-amber-500/20 transition-all">
            <span className="flex items-center gap-2.5">
              <ShoppingCart size={16} />
              <span>{cart.reduce((s, c) => s + c.qty, 0)} items</span>
            </span>
            <span>Review Order</span>
            <span>{fmtCurrency(total)}</span>
          </button>
        </div>
      )}

      {idleTimer >= 100 && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center max-w-sm w-full shadow-2xl">
            <Clock size={36} className="text-amber-500 mx-auto mb-4" />
            <p className="text-gray-900 text-xl mb-2">Still there?</p>
            <p className="text-gray-400 text-sm mb-6">Session will reset in {120 - idleTimer}s</p>
            <button onClick={resetIdle} className="w-full py-3 rounded-xl bg-amber-500 text-white">Yes, continue</button>
          </div>
        </div>
      )}
    </div>
  );
}
