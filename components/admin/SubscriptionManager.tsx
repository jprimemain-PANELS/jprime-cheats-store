"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, Loader2, Wallet } from "lucide-react";

type Plan = { label: string; price: number; days: number; note: string };
type S = { owner?: boolean; available: boolean; expiresAt: string | null; expired: boolean; daysLeft: number | null; payer: string | null; walletBalance: number | null; parentName?: string | null; plans: Record<string, Plan>; trialDays: number };

export default function SubscriptionManager() {
  const [s, setS] = useState<S | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try { const r = await fetch("/api/admin/subscription", { cache: "no-store" }); const j = await r.json(); if (j.success) setS(j); } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const [lu, setLu] = useState("");
  const [lp, setLp] = useState("");
  async function link() {
    setBusy("link"); setMsg(null);
    try {
      const r = await fetch("/api/admin/subscription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "link", username: lu, password: lp }) });
      const j = await r.json();
      if (!r.ok || !j.success) setMsg({ ok: false, text: j.error || "Could not connect." });
      else { setMsg({ ok: true, text: `Connected. Your wallet is now used for your plan and ${s?.parentName || "JPRIME"} API stock.` }); setLu(""); setLp(""); await load(); }
    } catch { setMsg({ ok: false, text: "Network error." }); }
    setBusy(null);
  }

  async function pay(plan: string, p: Plan) {
    if (!window.confirm(`Pay ₹${p.price} from your wallet for the ${p.label} plan (${p.days} days)?`)) return;
    setBusy(plan); setMsg(null);
    try {
      const r = await fetch("/api/admin/subscription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      const j = await r.json();
      if (!r.ok || !j.success) setMsg({ ok: false, text: j.error || "Payment failed." });
      else { setMsg({ ok: true, text: `Paid. Your store is active until ${new Date(j.expiresAt).toLocaleDateString()}.` }); await load(); }
    } catch { setMsg({ ok: false, text: "Network error." }); }
    setBusy(null);
  }

  if (!s) return <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  if (s.owner) return <p className="text-sm text-slate-400">The main store has no subscription.</p>;

  const status = !s.available ? "Subscriptions are not switched on yet." : s.expiresAt === null ? "No expiry (your plan is managed by the platform owner)."
    : s.expired ? "Your plan has ENDED. Customers cannot buy until you renew."
    : `Active. ${s.daysLeft} day${s.daysLeft === 1 ? "" : "s"} left (until ${new Date(s.expiresAt).toLocaleDateString()}).`;

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center gap-2"><CreditCard className="h-5 w-5 text-indigo-400" /><h2 className="text-lg font-bold text-white">Subscription</h2></div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className={`rounded-xl border p-4 ${s.expired ? "border-rose-500/30 bg-rose-500/10" : "border-slate-800 bg-slate-900/60"}`}>
          <p className="text-xs text-slate-400">Your plan</p>
          <p className="text-sm text-white mt-1">{status}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="flex items-center gap-1.5 text-xs text-slate-400"><Wallet className="h-3.5 w-3.5" />{s.payer ? <>Your reseller account <b className="text-white">{s.payer}</b> wallet balance</> : "Your wallet balance"}</p>
          <p className="text-2xl font-bold text-white mt-1">{s.walletBalance === null ? "—" : `₹${s.walletBalance.toLocaleString("en-IN")}`}</p>
          {s.parentName ? <p className="text-[11px] text-slate-400">Add money on {s.parentName}'s website (your co-admin).</p> : <a href="https://jprimecheats.store" className="text-[11px] text-indigo-300 underline">Add money on the main website</a>}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
        <p className="text-sm font-semibold text-white">{s.payer ? (s.parentName ? "Your account on your co-admin's website (locked)" : "Your main website account (locked)") : s.parentName ? "Connect your account on your co-admin's website" : "Connect your main website account"}</p>
        {s.payer ? (
          <>
            <p className="text-[11px] text-slate-400">Your plan and {s.parentName || "JPRIME"} API stock are paid from this wallet. It is locked so it cannot be switched. If you need a change, contact the platform owner.</p>
            <div className="grid sm:grid-cols-2 gap-2">
              <input value={s.payer} readOnly disabled aria-label="Main website username (locked)" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-300 cursor-not-allowed opacity-80" />
              <input value="••••••••••" readOnly disabled aria-label="Main website password (locked)" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-300 tracking-widest cursor-not-allowed opacity-80" />
            </div>
            <p className="text-[10px] text-slate-500">For safety, passwords are stored scrambled (hashed) by the system, so nobody - not even us - can read it. Use "Forgot password" on the main website if you lose it.</p>
          </>
        ) : (
          <>
            <p className="text-[11px] text-slate-400">Enter the username and password you use on {s.parentName ? `${s.parentName}'s website` : "jprimecheats.store"}. Your wallet pays for your plan and for {s.parentName || "JPRIME"} API stock sales. You can do this only once.</p>
            <div className="grid sm:grid-cols-3 gap-2">
              <input value={lu} onChange={(e) => setLu(e.target.value)} placeholder="Main website username" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white" />
              <input type="password" value={lp} onChange={(e) => setLp(e.target.value)} placeholder="Main website password" className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white" />
              <button disabled={!!busy || !lu || !lp} onClick={link} className="rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer">{busy === "link" ? "Checking..." : "Connect"}</button>
            </div>
          </>
        )}
      </div>

      {msg && <div className={`rounded-lg border px-3 py-2 text-xs ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>{msg.text}</div>}

      {s.available && (
        <div className="grid sm:grid-cols-3 gap-3">
          {Object.entries(s.plans).map(([k, p]) => (
            <div key={k} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-center space-y-2">
              <p className="text-sm font-semibold text-white">{p.label}</p>
              <p className="text-2xl font-bold text-white">₹{p.price}</p>
              <p className="text-[11px] text-slate-400">{p.days} days{p.note ? ` · ${p.note}` : ""}</p>
              <button disabled={!!busy} onClick={() => pay(k, p)} className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer">
                {busy === k ? "Paying..." : "Pay from wallet"}
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-[11px] text-slate-500">New days are added after your current days, nothing is lost. Free trial is only for the first time ({s.trialDays} days).</p>
    </div>
  );
}
