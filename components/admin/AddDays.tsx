"use client";

import { useState } from "react";

/** Small "add days" control: quick +7 / +30 buttons, or type any number (minus removes days). */
export default function AddDays({ onAdd, label = "Store plan days", expiresAt }: { onAdd: (days: number) => Promise<string | null>; label?: string; expiresAt?: string | null }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; t: string } | null>(null);
  async function go(n: number) {
    if (!Number.isFinite(n) || n === 0) { setNote({ ok: false, t: "Enter days." }); return; }
    if (!window.confirm(`${n > 0 ? "Add" : "Remove"} ${Math.abs(n)} day${Math.abs(n) === 1 ? "" : "s"}?`)) return;
    setBusy(true); setNote(null);
    const err = await onAdd(Math.trunc(n));
    setBusy(false);
    setNote(err ? { ok: false, t: err } : { ok: true, t: "Done" });
    if (!err) setV("");
  }
  const left = expiresAt ? Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000) : null;
  const btn = "px-2 py-1 rounded-md border border-slate-700 text-[11px] text-slate-200 hover:bg-slate-800 cursor-pointer disabled:opacity-50";
  return (
    <div className="space-y-2 text-xs">
      <p className="text-slate-300">
        <span className="text-slate-400">{label}: </span>
        {left === null ? <b>No expiry set</b> : left < 0 ? <b className="text-rose-400">Ended {new Date(expiresAt as string).toLocaleDateString("en-IN")}</b> : <b className="text-emerald-300">{left} day{left === 1 ? "" : "s"} left (until {new Date(expiresAt as string).toLocaleDateString("en-IN")})</b>}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button disabled={busy} onClick={() => go(-30)} className={btn + " !border-rose-500/40 !text-rose-300"}>-30</button>
        <button disabled={busy} onClick={() => go(-7)} className={btn + " !border-rose-500/40 !text-rose-300"}>-7</button>
        <button disabled={busy} onClick={() => go(7)} className={btn}>+7</button>
        <button disabled={busy} onClick={() => go(30)} className={btn}>+30</button>
        <input value={v} onChange={(e) => setV(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" placeholder="days" className="w-16 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-[11px] text-white outline-none focus:border-indigo-500" />
        <button disabled={busy || !v} onClick={() => go(Number(v))} className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50">Add</button>
        <button disabled={busy || !v} onClick={() => go(-Number(v))} className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50">Remove</button>
        {note && <span className={note.ok ? "text-emerald-400" : "text-rose-400"}>{note.t}</span>}
      </div>
    </div>
  );
}
