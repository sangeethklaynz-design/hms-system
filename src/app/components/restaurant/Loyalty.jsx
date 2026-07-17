import { useState, useMemo } from "react";
import {
  Crown, Users, Star, Gift, TrendingUp, Search, Plus, X,
  Phone, Mail, Calendar, Award, CheckCircle2, Flame, Settings2,
  ArrowUpRight, ArrowDownLeft, Sparkles, ToggleLeft, ToggleRight, Clock,
} from "lucide-react";
import {
  loyaltyMembers as initialMembers, loyaltyTransactions, loyaltyRewards as initialRewards,
  LOYALTY_TIERS, fmtCurrency,
} from "../data/mockData";

const TIER_ORDER = ["bronze", "silver", "gold", "platinum"];

function getTier(pts) {
  if (pts >= 15000) return "platinum";
  if (pts >= 5000) return "gold";
  if (pts >= 1000) return "silver";
  return "bronze";
}

function TierBadge({ tier, size = "sm" }) {
  const t = LOYALTY_TIERS[tier];
  const padding = size === "lg" ? "px-3 py-1.5 text-xs" : size === "md" ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[10px]";
  return (
    <span className={`${padding} rounded-full border inline-flex items-center gap-1`} style={{ color: t.color, borderColor: t.color + "55", background: t.bg }}>
      <Crown size={size === "lg" ? 11 : 9} />
      {t.label}
    </span>
  );
}

function TierProgress({ points }) {
  const tier = getTier(points);
  const t = LOYALTY_TIERS[tier];
  const next = tier === "platinum" ? null : LOYALTY_TIERS[TIER_ORDER[TIER_ORDER.indexOf(tier) + 1]];
  const pct = next ? Math.min(100, ((points - t.minPts) / (next.minPts - t.minPts)) * 100) : 100;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[10px]">
        <span style={{ color: t.color }}>{t.label}</span>
        {next ? <span className="text-gray-400">{(next.minPts - points).toLocaleString()} pts to {next.label}</span> : <span className="text-gray-400">Max tier</span>}
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: t.color }} />
      </div>
    </div>
  );
}

export function Loyalty() {
  const [tab, setTab] = useState("overview");
  const [members, setMembers] = useState(initialMembers);
  const [rewards, setRewards] = useState(initialRewards);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const [selectedMember, setSelectedMember] = useState(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [addRewardOpen, setAddRewardOpen] = useState(false);
  const [txFilter, setTxFilter] = useState("all");
  const [newMember, setNewMember] = useState({ name: "", phone: "", email: "", notes: "" });
  const [formError, setFormError] = useState("");
  const [newReward, setNewReward] = useState({ name: "", description: "", pointsCost: "", category: "freeitem" });

  const stats = useMemo(() => {
    const total = members.length;
    const byTier = TIER_ORDER.reduce((acc, t) => ({ ...acc, [t]: members.filter((m) => m.tier === t).length }), {});
    const totalPts = members.reduce((s, m) => s + m.points, 0);
    const totalSpent = members.reduce((s, m) => s + m.totalSpent, 0);
    const totalRedemptions = rewards.reduce((s, r) => s + r.redemptions, 0);
    const activeThisMonth = members.filter((m) => m.lastVisit && m.lastVisit >= "2026-04-01").length;
    return { total, byTier, totalPts, totalSpent, totalRedemptions, activeThisMonth };
  }, [members, rewards]);

  const filteredMembers = useMemo(() =>
    members.filter((m) => {
      const matchSearch = !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.memberId.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search);
      const matchTier = tierFilter === "all" || m.tier === tierFilter;
      return matchSearch && matchTier;
    }),
    [members, search, tierFilter]
  );

  const filteredTx = useMemo(() =>
    loyaltyTransactions.filter((t) => txFilter === "all" || t.type === txFilter)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [txFilter]
  );

  const addMember = () => {
    if (!newMember.name.trim() || !newMember.phone.trim()) { setFormError("Name and phone are required."); return; }
    const id = `lm${Date.now()}`;
    const memberId = `BLF-${String(members.length + 1).padStart(4, "0")}`;
    const m = {
      id, memberId, name: newMember.name.trim(), phone: newMember.phone.trim(),
      email: newMember.email.trim() || undefined, notes: newMember.notes.trim() || undefined,
      joinDate: new Date().toISOString().slice(0, 10), points: 0, lifetimePoints: 0,
      tier: "bronze", visits: 0, totalSpent: 0,
    };
    setMembers((prev) => [m, ...prev]);
    setNewMember({ name: "", phone: "", email: "", notes: "" });
    setFormError(""); setAddMemberOpen(false);
  };

  const addReward = () => {
    if (!newReward.name.trim() || !newReward.pointsCost) return;
    const r = {
      id: `rw${Date.now()}`, name: newReward.name.trim(), description: newReward.description.trim(),
      pointsCost: parseInt(newReward.pointsCost, 10), category: newReward.category, active: true, redemptions: 0,
    };
    setRewards((prev) => [...prev, r]);
    setNewReward({ name: "", description: "", pointsCost: "", category: "freeitem" });
    setAddRewardOpen(false);
  };

  const toggleReward = (id) => setRewards((prev) => prev.map((r) => r.id === id ? { ...r, active: !r.active } : r));
  const memberTx = selectedMember ? loyaltyTransactions.filter((t) => t.memberId === selectedMember.id) : [];

  const tabs = [
    { id: "overview",     label: "Overview",     icon: TrendingUp },
    { id: "members",      label: "Members",      icon: Users },
    { id: "transactions", label: "Transactions", icon: ArrowUpRight },
    { id: "rewards",      label: "Rewards",      icon: Gift },
    { id: "settings",     label: "Settings",     icon: Settings2 },
  ];

  const inputCls = "w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-amber-400";

  return (
    <div className="p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-gray-900 flex items-center gap-2">
            <Crown size={18} className="text-amber-500" /> Loyalty & Membership
          </h2>
          <p className="text-gray-400 text-xs mt-0.5">Manage members, points, tiers and rewards</p>
        </div>
        <div className="flex gap-2">
          {tab === "members" && (
            <button onClick={() => setAddMemberOpen(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50/50 border border-amber-400/40 text-amber-600 text-xs font-semibold tracking-wide hover:bg-amber-100/50 transition-all shadow-sm">
              <Plus size={13} /> Add Member
            </button>
          )}
          {tab === "rewards" && (
            <button onClick={() => setAddRewardOpen(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50/50 border border-amber-400/40 text-amber-600 text-xs font-semibold tracking-wide hover:bg-amber-100/50 transition-all shadow-sm">
              <Plus size={13} /> New Reward
            </button>
          )}
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 border border-gray-200 rounded-xl p-1 flex-wrap">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${tab === id ? "bg-white text-amber-600 border border-amber-400/40 shadow-sm" : "text-gray-500 hover:text-gray-800"}`}>
            <Icon size={12} />{label}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Total Members",        value: stats.total,                     sub: `${stats.activeThisMonth} active this month`, icon: Users,     color: "text-blue-600",    bg: "bg-blue-50 border-blue-200" },
              { label: "Points in Circulation",value: stats.totalPts.toLocaleString(), sub: "Current redeemable pts",                     icon: Star,      color: "text-amber-600",   bg: "bg-amber-50 border-amber-200" },
              { label: "Total Member Spend",   value: fmtCurrency(stats.totalSpent),   sub: "Lifetime across members",                   icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
              { label: "Total Redemptions",    value: stats.totalRedemptions,          sub: "All-time rewards used",                     icon: Gift,      color: "text-purple-600",  bg: "bg-purple-50 border-purple-200" },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                <div className={`w-8 h-8 rounded-lg ${k.bg} border flex items-center justify-center mb-3`}>
                  <k.icon size={16} className={k.color} />
                </div>
                <p className={`text-xl ${k.color}`}>{k.value}</p>
                <p className="text-gray-700 text-xs mt-0.5">{k.label}</p>
                <p className="text-gray-400 text-[10px] mt-0.5">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <p className="text-gray-800 text-sm font-semibold mb-4 flex items-center gap-2"><Crown size={14} className="text-amber-500" /> Tier Distribution</p>
              <div className="space-y-3">
                {TIER_ORDER.map((t) => {
                  const cnt = stats.byTier[t];
                  const pct = stats.total ? Math.round((cnt / stats.total) * 100) : 0;
                  const tier = LOYALTY_TIERS[t];
                  return (
                    <div key={t} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="flex items-center gap-1.5">
                          <Crown size={10} style={{ color: tier.color }} />
                          <span className="text-gray-600">{tier.label}</span>
                        </span>
                        <span className="text-gray-400">{cnt} members · {pct}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: tier.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <p className="text-gray-800 text-sm font-semibold mb-4 flex items-center gap-2"><Flame size={14} className="text-amber-500" /> Top Spenders</p>
              <div className="space-y-3">
                {[...members].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5).map((m, i) => (
                  <div key={m.id} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] shrink-0 ${i === 0 ? "bg-amber-500 text-white" : i === 1 ? "bg-gray-200 text-gray-600" : "bg-gray-100 text-gray-400"}`}>
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-800 truncate">{m.name}</p>
                      <p className="text-[10px] text-gray-400">{m.memberId}</p>
                    </div>
                    <TierBadge tier={m.tier} />
                    <span className="text-xs text-gray-500 shrink-0">{fmtCurrency(m.totalSpent)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <p className="text-gray-800 text-sm font-semibold mb-4 flex items-center gap-2"><Clock size={14} className="text-amber-500" /> Recent Activity</p>
            <div className="space-y-2">
              {loyaltyTransactions.slice(0, 6).map((tx) => {
                const member = members.find((m) => m.id === tx.memberId);
                return (
                  <div key={tx.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${tx.type === "earn" ? "bg-emerald-50" : tx.type === "redeem" ? "bg-red-50" : "bg-amber-50"}`}>
                      {tx.type === "earn" ? <ArrowUpRight size={13} className="text-emerald-600" /> :
                       tx.type === "redeem" ? <ArrowDownLeft size={13} className="text-red-500" /> :
                       <Sparkles size={13} className="text-amber-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-800 truncate">{member?.name ?? "—"}</p>
                      <p className="text-[10px] text-gray-400 truncate">{tx.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-xs ${tx.points > 0 ? "text-emerald-600" : "text-red-500"}`}>
                        {tx.points > 0 ? "+" : ""}{tx.points} pts
                      </p>
                      <p className="text-[10px] text-gray-300">{tx.date}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Members ── */}
      {tab === "members" && (
        <div className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-48 bg-white border border-gray-200 rounded-xl px-3 py-2.5 shadow-sm">
              <Search size={13} className="text-gray-400 shrink-0" />
              <input type="text" placeholder="Search name, ID or phone…" value={search} onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-xs text-gray-800 placeholder-gray-400 focus:outline-none" />
            </div>
            <div className="flex gap-1">
              {(["all", ...TIER_ORDER]).map((t) => (
                <button key={t} onClick={() => setTierFilter(t)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold tracking-wide capitalize transition-all ${tierFilter === t ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                  {t === "all" ? "All" : t}
                </button>
              ))}
            </div>
          </div>
          <p className="text-gray-400 text-xs">{filteredMembers.length} members</p>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredMembers.map((m) => (
              <div key={m.id} onClick={() => setSelectedMember(m)}
                className="bg-white border border-gray-100 rounded-2xl p-4 cursor-pointer hover:border-amber-200 hover:shadow-md transition-all shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm shrink-0"
                      style={{ background: LOYALTY_TIERS[m.tier].bg, color: LOYALTY_TIERS[m.tier].color }}>
                      {m.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm text-gray-800">{m.name}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{m.memberId}</p>
                    </div>
                  </div>
                  <TierBadge tier={m.tier} />
                </div>
                <TierProgress points={m.points} />
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="text-center">
                    <p className="text-sm text-amber-600">{m.points.toLocaleString()}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5">Points</p>
                  </div>
                  <div className="text-center border-x border-gray-100">
                    <p className="text-sm text-gray-700">{m.visits}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5">Visits</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-gray-700">{fmtCurrency(m.totalSpent)}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5">Spent</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[10px] text-gray-400">
                  <Phone size={9} /><span>{m.phone}</span>
                  {m.lastVisit && <span className="ml-auto">Last: {m.lastVisit}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Transactions ── */}
      {tab === "transactions" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(["all", "earn", "redeem", "bonus"]).map((t) => (
              <button key={t} onClick={() => setTxFilter(t)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold tracking-wide capitalize transition-all ${txFilter === t ? "bg-amber-50/50 border border-amber-400/40 text-amber-600 shadow-sm" : "border border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50"}`}>
                {t}
              </button>
            ))}
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-100">
                  {["Date", "Member", "Type", "Description", "Points", "Balance After"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-gray-400 text-[10px] uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredTx.map((tx) => {
                  const m = members.find((mb) => mb.id === tx.memberId);
                  return (
                    <tr key={tx.id} className="border-b border-gray-50 hover:bg-gray-50 transition-all last:border-0">
                      <td className="px-4 py-3 text-gray-400">{tx.date}</td>
                      <td className="px-4 py-3">
                        <p className="text-gray-700">{m?.name ?? "—"}</p>
                        <p className="text-gray-400 font-mono">{m?.memberId ?? ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border ${
                          tx.type === "earn" ? "bg-emerald-50 text-emerald-600 border-emerald-200" :
                          tx.type === "redeem" ? "bg-red-50 text-red-500 border-red-200" :
                          tx.type === "bonus" ? "bg-amber-50 text-amber-600 border-amber-200" :
                          "bg-gray-100 text-gray-400 border-gray-200"
                        }`}>
                          {tx.type === "earn" ? <ArrowUpRight size={8} /> : tx.type === "redeem" ? <ArrowDownLeft size={8} /> : <Sparkles size={8} />}
                          {tx.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{tx.description}</td>
                      <td className={`px-4 py-3 ${tx.points > 0 ? "text-emerald-600" : "text-red-500"}`}>
                        {tx.points > 0 ? "+" : ""}{tx.points}
                      </td>
                      <td className="px-4 py-3 text-gray-400">{tx.balanceAfter.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Rewards ── */}
      {tab === "rewards" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {rewards.map((r) => (
            <div key={r.id} className={`bg-white border rounded-2xl p-4 transition-all shadow-sm ${r.active ? "border-gray-100" : "border-gray-100 opacity-50"}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: r.category === "discount" ? "#eff6ff" : r.category === "freeitem" ? "#f0fdf4" : r.category === "upgrade" ? "#fffbeb" : "#eef0f7" }}>
                  <span className="text-base">{r.category === "discount" ? "🏷️" : r.category === "freeitem" ? "🍽️" : r.category === "upgrade" ? "⭐" : "✨"}</span>
                </div>
                <button onClick={() => toggleReward(r.id)} className="text-gray-300 hover:text-gray-600 transition-all">
                  {r.active ? <ToggleRight size={20} className="text-emerald-500" /> : <ToggleLeft size={20} />}
                </button>
              </div>
              <p className="text-sm text-gray-800 mb-1">{r.name}</p>
              <p className="text-[11px] text-gray-400 mb-3 leading-relaxed">{r.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-amber-600 text-sm flex items-center gap-1">
                  <Star size={11} /> {r.pointsCost === 0 ? "Free" : `${r.pointsCost.toLocaleString()} pts`}
                </span>
                <span className="text-[10px] text-gray-400">{r.redemptions} redeemed</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Settings ── */}
      {tab === "settings" && (
        <div className="space-y-5 max-w-2xl">
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <p className="text-gray-800 text-sm font-semibold mb-4 flex items-center gap-2"><Star size={14} className="text-amber-500" /> Points Earn Rate</p>
            <div className="space-y-4">
              {[
                { label: "Points per LKR 10 spent", sub: "Applied on subtotal before VAT", def: 1, unit: "pts" },
                { label: "Birthday bonus multiplier", sub: "Earn 2× on birthday month", def: 2, unit: "×" },
                { label: "Welcome bonus points", sub: "Given on new member registration", def: 100, unit: "pts" },
              ].map((s, i) => (
                <div key={i} className={`flex items-center justify-between py-3 ${i < 2 ? "border-b border-gray-100" : ""}`}>
                  <div>
                    <p className="text-sm text-gray-700">{s.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="number" defaultValue={s.def} min={1}
                      className="w-16 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 text-center text-sm text-gray-800 focus:outline-none" />
                    <span className="text-gray-400 text-xs">{s.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <p className="text-gray-800 text-sm font-semibold mb-4 flex items-center gap-2"><Crown size={14} className="text-amber-500" /> Tier Thresholds & Discounts</p>
            <div className="space-y-3">
              {TIER_ORDER.map((t) => {
                const tier = LOYALTY_TIERS[t];
                return (
                  <div key={t} className="flex items-center gap-4 py-3 border-b border-gray-100 last:border-0">
                    <TierBadge tier={t} size="md" />
                    <div className="flex-1 text-xs text-gray-400">
                      {tier.maxPts ? `${tier.minPts.toLocaleString()} – ${tier.maxPts.toLocaleString()} pts` : `${tier.minPts.toLocaleString()}+ pts`}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input type="number" defaultValue={tier.discount} min={0} max={50}
                        className="w-12 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-center text-xs text-gray-800 focus:outline-none" />
                      <span className="text-gray-400 text-xs">% off</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button className="px-5 py-2.5 bg-amber-50 border border-amber-200 text-amber-600 rounded-xl text-sm hover:bg-amber-100 transition-all">
              Save Settings
            </button>
          </div>
        </div>
      )}

      {/* ── Member Detail Modal ── */}
      {selectedMember && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedMember(null)}>
          <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="text-gray-800 text-sm font-semibold">Member Profile</p>
              <button onClick={() => setSelectedMember(null)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl shrink-0"
                  style={{ background: LOYALTY_TIERS[selectedMember.tier].bg, color: LOYALTY_TIERS[selectedMember.tier].color }}>
                  {selectedMember.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="text-gray-800">{selectedMember.name}</p>
                  <p className="text-gray-400 text-xs font-mono">{selectedMember.memberId}</p>
                  <div className="mt-1.5"><TierBadge tier={selectedMember.tier} size="md" /></div>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Current Balance</span>
                  <span className="text-amber-600">{selectedMember.points.toLocaleString()} pts</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Lifetime Points</span>
                  <span className="text-gray-700">{selectedMember.lifetimePoints.toLocaleString()} pts</span>
                </div>
                <TierProgress points={selectedMember.points} />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: "Visits",      value: selectedMember.visits },
                  { label: "Total Spent", value: fmtCurrency(selectedMember.totalSpent) },
                  { label: "Discount",    value: `${LOYALTY_TIERS[selectedMember.tier].discount}%` },
                ].map((s) => (
                  <div key={s.label} className="bg-gray-50 border border-gray-100 rounded-xl py-3">
                    <p className="text-sm text-gray-800">{s.value}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-gray-500"><Phone size={12} className="text-gray-400" /> {selectedMember.phone}</div>
                {selectedMember.email && <div className="flex items-center gap-2 text-xs text-gray-500"><Mail size={12} className="text-gray-400" /> {selectedMember.email}</div>}
                <div className="flex items-center gap-2 text-xs text-gray-500"><Calendar size={12} className="text-gray-400" /> Member since {selectedMember.joinDate}</div>
                {selectedMember.lastVisit && <div className="flex items-center gap-2 text-xs text-gray-500"><Clock size={12} className="text-gray-400" /> Last visit: {selectedMember.lastVisit}</div>}
              </div>

              {memberTx.length > 0 && (
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Point History</p>
                  <div className="space-y-2">
                    {memberTx.map((tx) => (
                      <div key={tx.id} className="flex items-center gap-2.5 py-2 border-b border-gray-50 last:border-0">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${tx.type === "earn" ? "bg-emerald-50" : tx.type === "redeem" ? "bg-red-50" : "bg-amber-50"}`}>
                          {tx.type === "earn" ? <ArrowUpRight size={11} className="text-emerald-600" /> :
                           tx.type === "redeem" ? <ArrowDownLeft size={11} className="text-red-500" /> :
                           <Sparkles size={11} className="text-amber-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-gray-600 truncate">{tx.description}</p>
                          <p className="text-[10px] text-gray-400">{tx.date}</p>
                        </div>
                        <p className={`text-xs shrink-0 ${tx.points > 0 ? "text-emerald-600" : "text-red-500"}`}>
                          {tx.points > 0 ? "+" : ""}{tx.points}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Add Member Modal ── */}
      {addMemberOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setAddMemberOpen(false)}>
          <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="text-gray-800 text-sm font-semibold">New Member</p>
              <button onClick={() => setAddMemberOpen(false)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3">
              {[
                { label: "Full Name *", key: "name", type: "text", placeholder: "e.g. Kamal Perera" },
                { label: "Phone *", key: "phone", type: "tel", placeholder: "+94 7x xxx xxxx" },
                { label: "Email", key: "email", type: "email", placeholder: "optional" },
                { label: "Notes", key: "notes", type: "text", placeholder: "optional" },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] text-gray-500 uppercase tracking-wider mb-1.5">{f.label}</label>
                  <input type={f.type} placeholder={f.placeholder}
                    value={newMember[f.key]}
                    onChange={(e) => setNewMember((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    className={inputCls} />
                </div>
              ))}
              {formError && <p className="text-red-500 text-xs">{formError}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={() => setAddMemberOpen(false)} className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm hover:bg-gray-200 transition-all">Cancel</button>
                <button onClick={addMember} className="flex-1 py-2.5 rounded-xl bg-amber-50/50 border border-amber-400/40 text-amber-600 text-sm font-semibold tracking-wide hover:bg-amber-100/50 transition-all shadow-sm">Add Member</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Reward Modal ── */}
      {addRewardOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setAddRewardOpen(false)}>
          <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="text-gray-800 text-sm font-semibold">New Reward</p>
              <button onClick={() => setAddRewardOpen(false)} className="text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-[11px] text-gray-500 uppercase tracking-wider mb-1.5">Reward Name *</label>
                <input type="text" placeholder="e.g. Free Faluda" value={newReward.name}
                  onChange={(e) => setNewReward((p) => ({ ...p, name: e.target.value }))} className={inputCls} />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 uppercase tracking-wider mb-1.5">Description</label>
                <input type="text" placeholder="Short description" value={newReward.description}
                  onChange={(e) => setNewReward((p) => ({ ...p, description: e.target.value }))} className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-gray-500 uppercase tracking-wider mb-1.5">Points Cost *</label>
                  <input type="number" placeholder="e.g. 500" value={newReward.pointsCost}
                    onChange={(e) => setNewReward((p) => ({ ...p, pointsCost: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-500 uppercase tracking-wider mb-1.5">Category</label>
                  <select value={newReward.category} onChange={(e) => setNewReward((p) => ({ ...p, category: e.target.value }))}
                    className={inputCls}>
                    <option value="freeitem">Free Item</option>
                    <option value="discount">Discount</option>
                    <option value="upgrade">Upgrade</option>
                    <option value="special">Special</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setAddRewardOpen(false)} className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm hover:bg-gray-200 transition-all">Cancel</button>
                <button onClick={addReward} className="flex-1 py-2.5 rounded-xl bg-amber-50/50 border border-amber-400/40 text-amber-600 text-sm font-semibold tracking-wide hover:bg-amber-100/50 transition-all shadow-sm">Create Reward</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
