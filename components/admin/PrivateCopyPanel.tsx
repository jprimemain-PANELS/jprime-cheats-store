"use client";

import { useMemo, useState } from "react";
import { Copy, Loader2 } from "lucide-react";

type Row = { product_name: string; duration: string; reseller_price: number };
type Target = { name: string; durations: string[] };
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const base = (name: string) => norm(name.split(/\s+[-–—]\s+/)[0] || name);

/** Copy ONE seller's SAVED private prices from one product to other products (matched by duration name). VIP and reseller prices are never touched. */
export default function PrivateCopyPanel({ username, products, rows, defaultSource, request, onSaved }: {
  username: string; products: Target[]; rows: Row[]; defaultSource: string;
  request: (path: string, options?: RequestInit) => Promise<any>; onSaved: (rows: Row[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const withPrices = useMemo(() => Array.from(new Set(rows.map((r) => r.product_name))), [rows]);
  const src = source || (withPrices.includes(defaultSource) ? defaultSource : withPrices[0] || "");
  const srcRows = rows.filter((r) => r.product_name === src);
  const others = products.filter((p) => p.name !== src);
  const shown = others.filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const same = others.filter((p) => base(p.name) === base(src));
  const chosen = others.filter((p) => picked[p.name]);

  async function run() {
    setMsg(null);
    const prices: Row[] = [];
    for (const t of chosen) for (const d of t.durations) {
      const m = srcRows.find((r) => norm(r.duration) === norm(d));
      if (m) prices.push({ product_name: t.name, duration: d, reseller_price: m.reseller_price });
    }
    if (!prices.length) return setMsg({ ok: false, text: "No matching durations. The duration names must be the same." });
    if (!confirm(`Copy ${prices.length} private prices of @${username} from "${src}" to ${chosen.length} product(s)?`)) return;
    setBusy(true);
    try {
      const res = await request("/api/admin/reseller-prices", { method: "POST", body: JSON.stringify({ username, prices, remove: [] }) });
      onSaved(res.prices || []);
      setPicked({});
      setMsg({ ok: true, text: `Copied ${prices.length} private price(s) for @${username}.` });
    } catch (e: any) { setMsg({ ok: false, text: e?.message || "Copy failed." }); }
    finally { setBusy(false); }
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 text-left text-xs font-bold text-slate-200 cursor-pointer"><Copy className="h-3.5 w-3.5 text-amber-400" />Copy @{username}&apos;s private prices to other products <span className="ml-auto text-slate-500">{open ? "−" : "+"}</span></button>
      {open && (
        <div className="mt-3 space-y-3">
          {withPrices.length === 0 ? <p className="text-xs text-slate-500">This seller has no saved private prices yet. Save some first.</p> : (<>
            <p className="text-[11px] text-slate-500">Copies the SAVED private prices (save your changes first). VIP and reseller prices are not touched.</p>
            <label className="flex flex-wrap items-center gap-2 text-xs text-slate-300">From
              <select value={src} onChange={(e) => { setSource(e.target.value); setPicked({}); }} className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-slate-100">{withPrices.map((n) => <option key={n} value={n}>{n}</option>)}</select>
              <span className="text-slate-500">({srcRows.length} prices)</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product…" className="min-w-[140px] flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-amber-500" />
              <button type="button" disabled={!same.length} onClick={() => setPicked(Object.fromEntries(same.map((t) => [t.name, true])))} className="rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer disabled:opacity-40">Select same name ({same.length})</button>
              <button type="button" onClick={() => setPicked({})} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Clear</button>
            </div>
            <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
              {shown.map((t) => (
                <label key={t.name} className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs cursor-pointer ${picked[t.name] ? "border-amber-500/50 bg-amber-500/5 text-white" : "border-slate-800 text-slate-300"}`}>
                  <input type="checkbox" className="accent-amber-400" checked={!!picked[t.name]} onChange={(e) => setPicked((p) => ({ ...p, [t.name]: e.target.checked }))} />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  {base(t.name) === base(src) && <span className="shrink-0 text-[10px] text-amber-400">same name</span>}
                </label>
              ))}
            </div>
            <button type="button" disabled={busy || !chosen.length} onClick={run} className="flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-black disabled:opacity-50 cursor-pointer">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}Copy to {chosen.length} product(s)</button>
          </>)}
          {msg && <p className={`rounded-lg border px-3 py-2 text-xs ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>{msg.text}</p>}
        </div>
      )}
    </div>
  );
}
