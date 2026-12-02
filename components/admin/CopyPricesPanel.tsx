"use client";

import { useMemo, useState } from "react";
import { Copy, Loader2 } from "lucide-react";

export type CopyTier = { duration: string; retail: string; reseller: string; vip: string };
type Target = { name: string; durations: string[] };
type Row = { product_name: string; duration: string; price_inr: number; reseller_price: number | null };

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const base = (name: string) => norm(name.split(/\s+[-–—]\s+/)[0] || name);
const num = (v: string) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : NaN; };

/** Copy the prices typed above (User / Reseller / VIP) to other products that have the same durations, e.g. PHANTOM - NON ROOT -> PHANTOM - IOS. */
export default function CopyPricesPanel({ source, tiers, targets, save, onDone }: {
  source: string; tiers: CopyTier[]; targets: Target[];
  save: (rows: Row[]) => Promise<void>; onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [withUser, setWithUser] = useState(true);
  const [withReseller, setWithReseller] = useState(true);
  const [withVip, setWithVip] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const others = useMemo(() => targets.filter((t) => t.name !== source), [targets, source]);
  const shown = others.filter((t) => !q.trim() || t.name.toLowerCase().includes(q.trim().toLowerCase()));
  const same = others.filter((t) => base(t.name) === base(source));
  const chosen = others.filter((t) => picked[t.name]);

  async function run() {
    setMsg(null);
    const rows: Row[] = [];
    const vipOut: Record<string, string> = {};
    for (const t of chosen) {
      for (const d of t.durations) {
        const m = tiers.find((x) => norm(x.duration) === norm(d));
        if (!m) continue;
        const retail = num(m.retail);
        if (!Number.isFinite(retail) || retail <= 0) continue;
        const res = num(m.reseller);
        rows.push({ product_name: t.name, duration: d, price_inr: retail, reseller_price: Number.isFinite(res) && res > 0 ? res : null });
        if (withVip && m.vip.trim() !== "" && Number.isFinite(num(m.vip))) vipOut[`${t.name}::${d}`] = m.vip;
      }
    }
    if (!rows.length) return setMsg({ ok: false, text: "No matching durations found. The durations must have the same names." });
    if (!confirm(`Copy ${rows.length} prices to ${chosen.length} product(s)? Their current prices for these durations will be replaced.`)) return;
    setBusy(true);
    try {
      // Keep each target's own User / Reseller price when that column is switched off.
      const out = rows.map((r) => ({ ...r }));
      if (!withUser || !withReseller) {
        const cur = await fetch("/api/admin/data?only=prices", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
        const have: Record<string, any> = {};
        for (const x of cur?.priceRows || []) have[`${x.product_name}::${x.duration}`] = x;
        for (const r of out) {
          const old = have[`${r.product_name}::${r.duration}`];
          if (!withUser) { if (old && Number(old.price_inr) > 0) r.price_inr = Number(old.price_inr); else { r.price_inr = NaN; } }
          if (!withReseller) r.reseller_price = old && Number(old.reseller_price) > 0 ? Number(old.reseller_price) : null;
        }
      }
      const finalRows = out.filter((r) => Number.isFinite(r.price_inr));
      if (finalRows.length) await save(finalRows);
      if (withVip && Object.keys(vipOut).length) {
        const res = await fetch("/api/admin/vip-role", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "prices", prices: vipOut }), cache: "no-store" });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || j?.success === false) throw new Error(j?.error || "VIP prices could not be copied.");
      }
      setMsg({ ok: true, text: `Copied to ${chosen.length} product(s).` });
      setPicked({});
      onDone();
    } catch (e: any) { setMsg({ ok: false, text: e?.message || "Copy failed." }); }
    finally { setBusy(false); }
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 text-left text-xs font-bold text-slate-200 cursor-pointer"><Copy className="h-3.5 w-3.5 text-emerald-400" />Copy these prices to other products (like iOS / Mobile) <span className="ml-auto text-slate-500">{open ? "−" : "+"}</span></button>
      {open && (
        <div className="mt-3 space-y-3">
          <p className="text-[11px] text-slate-500">Uses the prices in the boxes above (even if not saved yet) and matches by duration name. Save the source product first if you want to be safe.</p>
          <div className="flex flex-wrap items-center gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product…" className="min-w-[140px] flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500" />
            <button type="button" disabled={!same.length} onClick={() => setPicked(Object.fromEntries(same.map((t) => [t.name, true])))} className="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer disabled:opacity-40">Select same name ({same.length})</button>
            <button type="button" onClick={() => setPicked({})} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Clear</button>
          </div>
          <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
            {shown.map((t) => (
              <label key={t.name} className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs cursor-pointer ${picked[t.name] ? "border-emerald-500/50 bg-emerald-500/5 text-white" : "border-slate-800 text-slate-300"}`}>
                <input type="checkbox" className="accent-emerald-500" checked={!!picked[t.name]} onChange={(e) => setPicked((p) => ({ ...p, [t.name]: e.target.checked }))} />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                {base(t.name) === base(source) && <span className="shrink-0 text-[10px] text-emerald-400">same name</span>}
              </label>
            ))}
            {shown.length === 0 && <p className="py-3 text-center text-xs text-slate-500">No products found.</p>}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
            <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={withUser} onChange={(e) => setWithUser(e.target.checked)} />User ₹</label>
            <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={withReseller} onChange={(e) => setWithReseller(e.target.checked)} />Reseller ₹</label>
            <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={withVip} onChange={(e) => setWithVip(e.target.checked)} />VIP ₹</label>
          </div>
          <button type="button" disabled={busy || !chosen.length} onClick={run} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}Copy to {chosen.length} product(s)</button>
          {msg && <p className={`rounded-lg border px-3 py-2 text-xs ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>{msg.text}</p>}
        </div>
      )}
    </div>
  );
}
