"use client";

import { ArrowRight, Wallet } from "lucide-react";
import { AuthButtons } from "@/components/auth-buttons";
import { Brand, Frame } from "./parts";
import { type DesignProps, ProductGrid, STATS, catIcon, catName, useCopy, useWallet } from "./shared";

/** COBALT BLOOM (private, owner's main website only): midnight black + cobalt, bold headline, a big luminous blue flower photo (public/bloom-flower.webp) blended into the dark background. */
export function Bloom(p: DesignProps) {
  const c = useCopy(); const w = useWallet();
  const words = String(c.title || "").trim().split(/\s+/);
  const first = words[0] || "";
  const rest = words.slice(1).join(" ");
  return (
    <Frame w={w}>
      <header className="relative z-20 mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-4 sm:px-8 md:gap-x-4 md:py-5">
        <div className="order-1 min-w-0 flex-1 md:order-1 md:flex-none"><Brand name={c.name} textClass="text-xs font-semibold uppercase tracking-[0.28em]" /></div>
        <nav className="order-2 mx-auto hidden items-center gap-9 md:flex">
          {p.categoryIds.map((id) => <button key={id} data-on={id === p.active ? "1" : "0"} onClick={() => { p.onCategory(id); p.onScroll(); }} className={`dz-bl-nav cursor-pointer ${id === p.active ? "text-white" : "text-white/55 hover:text-white"}`}>{catName(id)}</button>)}
        </nav>
        <button onClick={p.onProfile} aria-label="Profile" className="order-2 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--store-line)] text-xs font-bold cursor-pointer md:order-5">{(p.username || "?").slice(0, 1).toUpperCase()}</button>
        <div className="order-3 flex w-full items-center justify-between gap-2 md:contents">
          <button onClick={() => w.setOpen(true)} className="flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--store-primary)] px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_8px_26px_-8px_var(--store-primary)] cursor-pointer md:order-4 md:px-4"><Wallet className="h-3.5 w-3.5" />{w.text}</button>
          <AuthButtons className="justify-end md:order-3" />
        </div>
      </header>

      <section className="relative overflow-hidden">
        {/* the flower: screen-blended + feathered so it melts into the midnight background (not a pasted picture) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[24%] top-[2%] z-0 aspect-[505/598] w-[96%] select-none md:bottom-0 md:right-0 md:top-0 md:aspect-auto md:w-[56%]"
         
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/bloom-flower-soft.webp" alt="" draggable={false} className="h-full w-full object-contain object-right" style={{ mixBlendMode: "screen" }} />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-6 pt-4 sm:px-8 md:pb-24 md:pt-16">
          <div className="min-h-[470px] max-w-xl md:min-h-[600px] md:max-w-[48%]">
            <p className="mb-5 text-[10px] font-semibold uppercase leading-relaxed tracking-[0.4em] text-[var(--store-accent)]">{c.tag || "Instant delivery"}<span className="mt-2 block h-px w-10 bg-[var(--store-accent)]/60" /></p>
            <h1 className="font-black leading-[0.95] tracking-[-0.03em]" style={{ fontSize: "clamp(2.9rem, 10vw, 6.2rem)", overflowWrap: "anywhere" }}>
              <span className="block bg-gradient-to-r from-[var(--store-accent)] to-[var(--store-primary)] bg-clip-text text-transparent">{first}</span>
              {rest && <span className="block text-white">{rest}</span>}
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/65">{c.sub}</p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <button onClick={p.onScroll} className="inline-flex items-center gap-2 rounded-full bg-[var(--store-primary)] px-7 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-white shadow-[0_12px_34px_-10px_var(--store-primary)] cursor-pointer">{c.cta}<ArrowRight className="h-4 w-4" /></button>
            </div>
            {c.stats && (
              <ul className="mt-10 flex flex-wrap items-stretch gap-x-0 gap-y-4">
                {STATS.map((s, i) => <li key={s.label} className={`pr-4 sm:pr-6 ${i ? "border-l border-[var(--store-line)] pl-4 sm:pl-6" : ""}`}><b className="block text-xl font-bold text-white">{s.value}</b><span className="text-[10px] uppercase tracking-[0.22em] text-white/50">{s.label}</span></li>)}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section ref={p.productsRef} className="mx-auto w-full max-w-7xl scroll-mt-4 px-4 pb-16 pt-4 sm:px-8">
        <nav aria-label="Categories" className="mb-6 flex gap-2 overflow-x-auto pb-1 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {p.categoryIds.map((id) => { const I = catIcon(id); const on = id === p.active; return (
            <button key={id} onClick={() => p.onCategory(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-wider cursor-pointer ${on ? "border-transparent bg-[var(--store-primary)] text-white" : "border-[var(--store-line)] text-white/70"}`}><I className="h-3.5 w-3.5" />{catName(id)}</button>
          ); })}
        </nav>
        <ProductGrid p={p} cols={Math.min(p.columns, 3)} />
      </section>
    </Frame>
  );
}
