"use client";

import { ArrowRight, Wallet } from "lucide-react";
import { AuthButtons } from "@/components/auth-buttons";
import { Brand, Frame } from "./parts";
import { type DesignProps, ProductGrid, STATS, catIcon, catName, useCopy, useWallet } from "./shared";

/** OBSIDIAN PRIME (private, owner's main website only): floating glass top bar, left headline + live pill, big category tiles. */
export function Obsidian(p: DesignProps) {
  const c = useCopy(); const w = useWallet();
  return (
    <Frame w={w}>
      <header className="sticky top-3 z-40 mx-auto w-[calc(100%-1.5rem)] max-w-6xl">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--store-line)] bg-[color:var(--store-surface)]/80 px-3 py-2 shadow-2xl backdrop-blur-xl">
          <Brand name={c.name} textClass="text-sm font-bold" />
          <span className="flex-1" />
          <AuthButtons />
          <button onClick={() => w.setOpen(true)} className="flex items-center gap-1.5 rounded-xl bg-[var(--store-primary)] px-3.5 py-2 text-xs font-bold text-[var(--store-on)] cursor-pointer"><Wallet className="h-4 w-4" />{w.text}</button>
          <button onClick={p.onProfile} aria-label="Profile" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[var(--store-line)] text-xs font-bold cursor-pointer">{(p.username || "?").slice(0, 1).toUpperCase()}</button>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pb-8 pt-12 sm:px-6 md:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--store-line)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]"><i className="dz-ob-pulse h-2 w-2 rounded-full bg-emerald-400" />{c.tag || "Live - instant delivery"}</span>
          <h1 className="dz-ob-grad mt-5 text-[clamp(2.2rem,7vw,4.6rem)] font-extrabold leading-[1.02] tracking-[-0.035em]" style={{ overflowWrap: "anywhere" }}>{c.title}</h1>
          <p className="mt-4 max-w-md text-sm opacity-70">{c.sub}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={p.onScroll} className="inline-flex items-center gap-2 rounded-xl bg-[var(--store-primary)] px-6 py-3 text-sm font-bold text-[var(--store-on)] shadow-[0_12px_30px_-12px_var(--store-primary)] cursor-pointer">{c.cta}<ArrowRight className="h-4 w-4" /></button>
          </div>
          {c.stats && <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-xs opacity-80">{STATS.map((s) => <li key={s.label} className="flex items-center gap-2"><s.icon className="h-4 w-4 text-[var(--store-accent)]" /><b>{s.value}</b>{s.label}</li>)}</ul>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {p.categoryIds.map((id) => { const I = catIcon(id); const on = id === p.active; return (
            <button key={id} onClick={() => { p.onCategory(id); p.onScroll(); }} className={`dz-ob-tile p-4 text-left cursor-pointer ${on ? "dz-ob-on" : ""}`}>
              <I className="h-6 w-6 text-[var(--store-accent)]" />
              <div className="mt-6 text-base font-bold">{catName(id)}</div>
              <div className="text-[11px] opacity-60">{on ? "Showing now" : "Tap to view"}</div>
            </button>
          ); })}
        </div>
      </section>

      <section ref={p.productsRef} className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pb-16 pt-4 sm:px-6">
        <div className="mb-5 flex items-center gap-3"><h2 className="text-lg font-bold">{catName(p.active)}</h2><span className="h-px flex-1 bg-[var(--store-line)]" /></div>
        <ProductGrid p={p} cols={Math.min(p.columns, 3)} />
      </section>
    </Frame>
  );
}
