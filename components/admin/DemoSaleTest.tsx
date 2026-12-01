"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Loader2, Send } from "lucide-react";

type P = { name: string; durations: string[] };

/** Test sale: pick a product, user or reseller, a name, a duration and a FAKE key. Sends a real-looking Telegram message and shows it in Recent activity. Nothing is bought, released or saved anywhere else. */
export function DemoSaleTest({ destId, disabled }: { destId: string; disabled: boolean }) {
  const [products, setProducts] = useState<P[]>([]);
  const [product, setProduct] = useState("");
  const [who, setWho] = useState<"user" | "reseller">("user");
  const [username, setUsername] = useState("");
  const [duration, setDuration] = useState("");
  const [fakeKey, setFakeKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/catalog", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!live || !Array.isArray(d?.products)) return;
        const list: P[] = d.products.map((r: any) => ({ name: String(r.name || r.data?.name || ""), durations: (r.data?.prices || []).map((t: any) => String(t.duration)).filter(Boolean) })).filter((x: P) => x.name);
        setProducts(list);
      })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  const durations = useMemo(() => products.find((x) => x.name === product)?.durations || [], [products, product]);
  useEffect(() => { setDuration(durations[0] || ""); }, [durations]);

  async function send() {
    setBusy(true); setNote(null);
    try {
      const res = await fetch("/api/admin/telegram", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "demo_sale", id: destId, product, who, username, duration, key: fakeKey }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) throw new Error(data?.error || "Failed.");
      setNote({ ok: !!data.ok, text: data.ok ? "Test sale sent. It also shows in Recent activity." : data.message });
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "Failed." });
    } finally { setBusy(false); }
  }

  const inp = "w-full rounded-lg bg-slate-950 border border-slate-700 focus:border-indigo-500 outline-none px-3 py-2 text-xs text-slate-200";
  return (
    <div className="space-y-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">Test sale (looks like a real purchase)</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <select value={product} onChange={(e) => setProduct(e.target.value)} className={inp}>
          <option value="">Choose product...</option>
          {products.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
        </select>
        <select value={duration} onChange={(e) => setDuration(e.target.value)} className={inp} disabled={!durations.length}>
          {durations.length === 0 && <option value="">Duration</option>}
          {durations.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <div className="flex gap-1.5">
          {(["user", "reseller"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setWho(k)} className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${who === k ? "border-indigo-400 bg-indigo-500/20 text-indigo-200" : "border-slate-700 text-slate-400"}`}>{k === "user" ? "User" : "Reseller"}</button>
          ))}
        </div>
        <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={40} placeholder={who === "user" ? "Username" : "Reseller name"} className={inp} />
        <input value={fakeKey} onChange={(e) => setFakeKey(e.target.value)} maxLength={120} placeholder="Fake key (type anything, e.g. AB12-CD34-EF56)" className={`${inp} sm:col-span-2 font-mono`} />
      </div>
      <button type="button" onClick={send} disabled={busy || disabled || !product || !username || !duration || !fakeKey} title={disabled ? "Save your changes first" : ""} className="flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-100 disabled:opacity-40 cursor-pointer">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}Send test sale
      </button>
      <p className="text-[11px] text-slate-500">Uses no real key and changes no stock, purchase, wallet or report. It only sends this message and adds a line to Recent activity.</p>
      {note && (
        <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${note.ok ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300" : "border-rose-500/25 bg-rose-500/10 text-rose-300"}`}>
          {note.ok ? <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" /> : <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />}<span>{note.text}</span>
        </div>
      )}
    </div>
  );
}
