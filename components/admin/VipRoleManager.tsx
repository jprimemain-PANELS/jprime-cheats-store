"use client";

import { useEffect, useMemo, useState } from "react";
import { Crown, Loader2, Save, UserPlus, X } from "lucide-react";

type Tier = { duration: string; resellerPrice: string };
type Prod = { name: string; prices: Tier[] };
const dec = (v: string) => v.replace(",", ".").replace(/[^0-9.]/g, "");

async function call(path: string, body?: unknown) {
  const res = await fetch(path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j?.success === false) throw new Error(j?.error || "Request failed.");
  return j;
}

/** VIP role: promote resellers to VIP once, set the common VIP prices once. Individual prices (below) still override per reseller. */
export default function VipRoleManager({ resellers }: { resellers: { username: string }[] }) {
  const [users, setUsers] = useState<string[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<Prod[]>([]);
  const [pick, setPick] = useState("");
  const [product, setProduct] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    call("/api/admin/vip-role").then((j) => { setUsers(j.users || []); setPrices(j.prices || {}); }).catch((e) => setMsg({ ok: false, text: e.message }));
    call("/api/admin/catalog").then((j) => {
      const list: Prod[] = (j.products || []).map((r: any) => ({ name: String(r?.data?.name || r?.name || ""), prices: Array.isArray(r?.data?.prices) ? r.data.prices.map((t: any) => ({ duration: String(t?.duration || ""), resellerPrice: String(t?.resellerPrice || "") })) : [] })).filter((p: Prod) => p.name && p.prices.length);
      setProducts(list); if (list[0]) setProduct(list[0].name);
    }).catch(() => {});
  }, []);

  const cur = products.find((p) => p.name === product);
  const members = useMemo(() => new Set(users), [users]);
  const addable = resellers.filter((r) => !members.has(r.username));

  async function act(body: unknown, ok: string) {
    setBusy(true); setMsg(null);
    try { const j = await call("/api/admin/vip-role", body); setUsers(j.users || []); setPrices(j.prices || {}); setMsg({ ok: true, text: ok }); return true; }
    catch (e: any) { setMsg({ ok: false, text: e?.message || "Failed." }); return false; }
    finally { setBusy(false); }
  }

  async function savePrices() {
    if (!cur) return;
    const out: Record<string, string | null> = {};
    for (const t of cur.prices) {
      const k = `${cur.name}::${t.duration}`;
      if (drafts[k] === undefined) continue;
      out[k] = drafts[k].trim() === "" ? null : drafts[k];
    }
    if (!Object.keys(out).length) return setMsg({ ok: false, text: "Change a price first." });
    if (await act({ action: "prices", prices: out }, "VIP prices saved for every VIP reseller.")) setDrafts((d) => { const n = { ...d }; for (const k of Object.keys(out)) delete n[k]; return n; });
  }

  const box = "w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-right text-xs text-slate-100 outline-none focus:border-amber-500";
  return (
    <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/[0.04] p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-base font-bold text-amber-300"><Crown className="h-5 w-5" />VIP role</h3>
      <p className="mt-1 text-xs text-slate-400">Promote resellers to VIP once, then set the VIP prices once for all of them. A reseller&apos;s own price in the section below still wins, so you can adjust anyone individually.</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select value={pick} onChange={(e) => setPick(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100">
          <option value="">Choose a reseller to make VIP…</option>
          {addable.map((r) => <option key={r.username} value={r.username}>{r.username}</option>)}
        </select>
        <button disabled={busy || !pick} onClick={async () => { if (await act({ action: "add", usernames: [pick] }, `${pick} is now VIP.`)) setPick(""); }} className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-black disabled:opacity-50 cursor-pointer"><UserPlus className="h-4 w-4" />Make VIP</button>
        <button disabled={busy || !addable.length} onClick={() => { if (confirm(`Make all ${addable.length} remaining resellers VIP?`)) act({ action: "add", usernames: "ALL" }, "All resellers are now VIP."); }} className="rounded-lg border border-amber-400/50 px-3 py-2 text-sm font-bold text-amber-300 disabled:opacity-50 cursor-pointer">Make ALL resellers VIP</button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {users.length === 0 && <span className="text-xs text-slate-500">No VIP resellers yet.</span>}
        {users.map((u) => (<span key={u} className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 py-1 pl-3 pr-1.5 text-xs font-semibold text-amber-200">{u}<button disabled={busy} onClick={() => act({ action: "remove", usernames: [u] }, `${u} is no longer VIP.`)} aria-label={`Remove ${u}`} className="grid h-5 w-5 place-items-center rounded-full hover:bg-white/10 cursor-pointer"><X className="h-3 w-3" /></button></span>))}
      </div>

      <div className="mt-5 border-t border-amber-500/20 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-200">VIP prices (all VIP resellers)</p>
          <select value={product} onChange={(e) => setProduct(e.target.value)} className="max-w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100">{products.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}</select>
        </div>
        {cur && (
          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-[1fr_90px_110px] gap-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500"><span>Plan</span><span className="text-right">Reseller ₹</span><span className="text-right">VIP ₹</span></div>
            {cur.prices.map((t) => {
              const k = `${cur.name}::${t.duration}`;
              return (
                <div key={k} className="grid grid-cols-[1fr_90px_110px] items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2">
                  <span className="truncate text-xs font-medium text-slate-300">{t.duration}</span>
                  <span className="text-right text-xs tabular-nums text-slate-500">{t.resellerPrice ? `₹${t.resellerPrice.replace(/[^0-9.]/g, "")}` : "—"}</span>
                  <input type="text" inputMode="decimal" placeholder="not set" value={drafts[k] ?? (prices[k] != null ? String(prices[k]) : "")} onChange={(e) => setDrafts((d) => ({ ...d, [k]: dec(e.target.value) }))} className={box} />
                </div>
              );
            })}
            <button disabled={busy} onClick={savePrices} className="mt-2 flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save VIP prices</button>
            <p className="text-[11px] text-slate-500">Leave a box empty to use the normal reseller price. Prices can have decimals, like 5.50.</p>
          </div>
        )}
      </div>
      {msg && <p className={`mt-3 rounded-lg border px-3 py-2 text-sm ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>{msg.text}</p>}
    </div>
  );
}
