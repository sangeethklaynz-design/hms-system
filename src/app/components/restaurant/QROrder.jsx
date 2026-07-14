import { useState } from "react";
import { useParams } from "react-router";
import {
  ChefHat, ShoppingCart, Plus, Minus, Trash2, CheckCircle2,
  ChevronLeft, Flame, Clock, Search, X,
} from "lucide-react";
import { menuItems, fmtCurrency } from "../data/mockData";

const CATS = [
  { id: "starters", label: "Starters", emoji: "🥗" },
  { id: "mains",    label: "Mains",    emoji: "🍛" },
  { id: "desserts", label: "Desserts", emoji: "🍮" },
  { id: "drinks",   label: "Drinks",   emoji: "🥥" },
];

const PAY_OPTS = [
  { id: "cash",   label: "Pay at Counter", icon: "💵" },
  { id: "card",   label: "Card / Tap",     icon: "💳" },
  { id: "mobile", label: "eZ Cash / FriMi", icon: "📱" },
];

const VAT = 0.15;

export function QROrder() {
  const { tableId } = useParams();
  const tableNum = tableId ? parseInt(tableId, 10) : null;

  const [step, setStep] = useState("menu");
  const [category, setCategory] = useState("mains");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [payMethod, setPayMethod] = useState("card");
  const [memberPhone, setMemberPhone] = useState("");
  const [memberFound, setMemberFound] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [notes, setNotes] = useState("");
  const [orderId, setOrderId] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const filtered = menuItems.filter((m) => {
    const catOk = m.category === category;
    const searchOk = !search || m.name.toLowerCase().includes(search.toLowerCase());
    return catOk && searchOk && m.available;
  });

  const allFiltered = search ? menuItems.filter((m) => m.name.toLowerCase().includes(search.toLowerCase()) && m.available) : [];

  const addToCart = (item) => {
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
  const itemCount = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal = cart.reduce((s, c) => s + c.qty * c.price, 0);
  const tax = Math.round(subtotal * VAT);
  const total = subtotal + tax;

  const lookupMember = () => {
    if (memberPhone.includes("77 201") || memberPhone === "0772010001") {
      setMemberFound(true); setMemberName("Anura Perera");
    } else if (memberPhone.includes("76 203") || memberPhone === "0762030003") {
      setMemberFound(true); setMemberName("Chaminda Fernando");
    } else {
      setMemberFound(false); setMemberName("");
    }
  };

  const placeOrder = () => {
    setOrderId(`QR-${Date.now().toString().slice(-6)}`);
    setStep("confirm");
  };

  // ── Confirm ────────────────────────────────────────────────────────────────
  if (step === "confirm") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-5 py-10 text-center">
        <div className="w-full max-w-sm space-y-6">
          <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 size={40} className="text-emerald-500" />
          </div>
          <div>
            <h2 className="text-2xl text-gray-900 mb-2">Order Confirmed!</h2>
            <p className="text-gray-400 text-sm">Your order has been sent to the kitchen.</p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-4 text-left space-y-3 shadow-sm">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Order ID</span>
              <span className="text-amber-600 font-mono">{orderId}</span>
            </div>
            {tableNum && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Table</span>
                <span className="text-gray-800">Table {tableNum}</span>
              </div>
            )}
            <div className="flex justify-between text-sm border-t border-gray-100 pt-3">
              <span className="text-gray-400">Total</span>
              <span className="text-amber-600">{fmtCurrency(total)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Payment</span>
              <span className="text-gray-800 capitalize">{payMethod === "cash" ? "Cash at Counter" : payMethod === "card" ? "Card / Tap" : "Mobile Pay"}</span>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-amber-600 text-sm flex items-center justify-center gap-2">
              <Clock size={14} /> Estimated: <strong>15–20 mins</strong>
            </p>
          </div>

          {memberFound && (
            <p className="text-emerald-600 text-sm">+{Math.floor(total / 10)} loyalty points added for {memberName} 🎉</p>
          )}

          <p className="text-gray-400 text-xs">You can request additional items by scanning the QR code again.</p>
        </div>
      </div>
    );
  }

  // ── Checkout ───────────────────────────────────────────────────────────────
  if (step === "checkout") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <header className="flex items-center gap-3 px-4 py-4 border-b border-gray-100 bg-white sticky top-0 z-10">
          <button onClick={() => setStep("cart")} className="p-2 rounded-xl bg-gray-100"><ChevronLeft size={18} /></button>
          <h1 className="flex-1 text-center text-base text-gray-800">Checkout</h1>
          <div className="w-9" />
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-3">Order Items</p>
            <div className="space-y-2">
              {cart.map((c) => (
                <div key={c.menuItemId} className="flex justify-between text-sm">
                  <span className="text-gray-600">{c.name} × {c.qty}</span>
                  <span className="text-gray-800">{fmtCurrency(c.qty * c.price)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 mt-3 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-400"><span>Subtotal</span><span>{fmtCurrency(subtotal)}</span></div>
              <div className="flex justify-between text-gray-400"><span>VAT (15%)</span><span>{fmtCurrency(tax)}</span></div>
              <div className="flex justify-between text-gray-800 pt-1 border-t border-gray-100">
                <span>Total</span><span className="text-amber-600">{fmtCurrency(total)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-3">Loyalty Member (Optional)</p>
            <div className="flex gap-2">
              <input type="tel" placeholder="+94 7x xxx xxxx" value={memberPhone}
                onChange={(e) => { setMemberPhone(e.target.value); setMemberFound(false); }}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-amber-400"
              />
              <button onClick={lookupMember} className="px-3 py-2.5 bg-amber-50 border border-amber-200 text-amber-600 rounded-xl text-xs">Lookup</button>
            </div>
            {memberFound && (
              <div className="mt-2 flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                <CheckCircle2 size={14} />
                <span>{memberName} · +{Math.floor(total / 10)} pts today</span>
              </div>
            )}
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-3">Payment</p>
            <div className="space-y-2">
              {PAY_OPTS.map((p) => (
                <button key={p.id} onClick={() => setPayMethod(p.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${payMethod === p.id ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "bg-gray-50 border border-transparent text-gray-500 hover:bg-gray-100"}`}>
                  <span className="text-xl">{p.icon}</span>
                  {p.label}
                  {payMethod === p.id && <CheckCircle2 size={14} className="ml-auto text-amber-500" />}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] text-gray-400 uppercase tracking-wider mb-2">Special Requests</p>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. No onions, extra sambol…"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none resize-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="sticky bottom-0 px-4 py-4 bg-white border-t border-gray-100">
          <button onClick={placeOrder} className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-base hover:shadow-xl hover:shadow-amber-500/20 transition-all">
            Place Order · {fmtCurrency(total)}
          </button>
        </div>
      </div>
    );
  }

  // ── Cart ───────────────────────────────────────────────────────────────────
  if (step === "cart") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <header className="flex items-center gap-3 px-4 py-4 border-b border-gray-100 bg-white sticky top-0 z-10">
          <button onClick={() => setStep("menu")} className="p-2 rounded-xl bg-gray-100"><ChevronLeft size={18} /></button>
          <h1 className="flex-1 text-center text-base text-gray-800">Your Order</h1>
          <div className="w-9" />
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-20 text-gray-300">
              <ShoppingCart size={40} /><p>Cart is empty</p>
            </div>
          ) : (
            cart.map((item) => {
              const meta = menuItems.find((m) => m.id === item.menuItemId);
              return (
                <div key={item.menuItemId} className="flex items-center gap-3 bg-white border border-gray-100 rounded-2xl p-3 shadow-sm">
                  {meta && <img src={meta.image} alt={item.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 truncate">{item.name}</p>
                    <p className="text-xs text-amber-600">{fmtCurrency(item.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.menuItemId, -1)} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                      {item.qty === 1 ? <Trash2 size={13} className="text-red-500" /> : <Minus size={13} />}
                    </button>
                    <span className="text-sm w-4 text-center text-gray-800">{item.qty}</span>
                    <button onClick={() => updateQty(item.menuItemId, 1)} className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                      <Plus size={13} className="text-amber-600" />
                    </button>
                  </div>
                  <p className="text-sm text-gray-800 w-16 text-right">{fmtCurrency(item.qty * item.price)}</p>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="sticky bottom-0 bg-white border-t border-gray-100 px-4 py-4 space-y-2">
            <div className="flex justify-between text-sm text-gray-400"><span>Subtotal</span><span>{fmtCurrency(subtotal)}</span></div>
            <div className="flex justify-between text-sm text-gray-400"><span>VAT (15%)</span><span>{fmtCurrency(tax)}</span></div>
            <div className="flex justify-between text-sm text-gray-800 border-t border-gray-100 pt-2">
              <span>Total</span><span className="text-amber-600">{fmtCurrency(total)}</span>
            </div>
            <button onClick={() => setStep("checkout")} className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-xl hover:shadow-amber-500/20 transition-all">
              Continue →
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── Menu ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <ChefHat size={18} className="text-amber-500" />
            <div>
              <p className="text-sm text-gray-800 leading-none">Billify</p>
              {tableNum && <p className="text-[10px] text-gray-400 leading-none mt-0.5">Table {tableNum}</p>}
            </div>
          </div>
          <div className="flex-1" />
          <button onClick={() => setSearchOpen(!searchOpen)} className="p-2 rounded-xl bg-gray-100 text-gray-600">
            {searchOpen ? <X size={16} /> : <Search size={16} />}
          </button>
          <button onClick={() => setStep("cart")} className="relative p-2 rounded-xl bg-amber-50 border border-amber-200">
            <ShoppingCart size={16} className="text-amber-600" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full text-[9px] text-white font-bold flex items-center justify-center">{itemCount}</span>
            )}
          </button>
        </div>

        {searchOpen && (
          <div className="px-4 py-2 border-b border-gray-100 bg-white">
            <input autoFocus type="text" placeholder="Search dishes…" value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-gray-100 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none"
            />
          </div>
        )}

        <div className="flex gap-2 px-4 py-2 overflow-x-auto border-b border-gray-100 scrollbar-hide">
          {CATS.map((c) => (
            <button key={c.id} onClick={() => setCategory(c.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs whitespace-nowrap shrink-0 transition-all ${category === c.id ? "bg-amber-500 text-white" : "bg-gray-100 text-gray-500"}`}>
              <span>{c.emoji}</span>{c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero banner */}
      {!search && (
        <div className="mx-4 mt-4 mb-2 rounded-2xl overflow-hidden relative h-28 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 flex items-center px-5 gap-4">
          <div>
            <p className="text-amber-600 text-xs uppercase tracking-wider mb-1">Authentic Sri Lankan</p>
            <p className="text-gray-800 text-lg leading-snug">Scan · Order · Enjoy</p>
            <p className="text-gray-400 text-xs mt-0.5">Fresh from our kitchen</p>
          </div>
          <div className="ml-auto text-4xl">🍛</div>
        </div>
      )}

      {/* Items */}
      <div className="flex-1 px-4 pb-24 space-y-3">
        {(search ? allFiltered : filtered).map((item) => {
          const qty = getQty(item.id);
          return (
            <div key={item.id} className="flex gap-3 bg-white border border-gray-100 rounded-2xl p-3 hover:border-amber-200 hover:shadow-sm transition-all shadow-sm">
              <div className="relative shrink-0">
                <img src={item.image} alt={item.name} className="w-20 h-20 rounded-xl object-cover" />
                {item.popular && (
                  <div className="absolute -top-1 -left-1 bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    <Flame size={8} /><span>Hot</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 mb-0.5">{item.name}</p>
                <p className="text-[11px] text-gray-400 leading-relaxed line-clamp-2 mb-2">{item.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-amber-600 text-sm">{fmtCurrency(item.price)}</span>
                  {qty === 0 ? (
                    <button onClick={() => addToCart(item)} className="flex items-center gap-1 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-600 rounded-xl text-xs hover:bg-amber-100 transition-all">
                      <Plus size={12} /> Add
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQty(item.id, -1)} className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center">
                        <Minus size={12} />
                      </button>
                      <span className="text-sm text-amber-600 w-4 text-center">{qty}</span>
                      <button onClick={() => addToCart(item)} className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center">
                        <Plus size={12} className="text-amber-600" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sticky cart bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 px-4 pb-5 pt-2 bg-gradient-to-t from-gray-50 to-transparent">
          <button onClick={() => setStep("cart")}
            className="w-full flex items-center justify-between py-4 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-2xl shadow-amber-500/30">
            <span className="flex items-center gap-2"><ShoppingCart size={16} />{itemCount} items</span>
            <span>View Order</span>
            <span>{fmtCurrency(total)}</span>
          </button>
        </div>
      )}
    </div>
  );
}
