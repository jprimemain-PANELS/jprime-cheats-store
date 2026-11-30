"use client";

import { ArrowRight, Wallet } from "lucide-react";
import { AuthButtons } from "@/components/auth-buttons";
import { Brand, Frame } from "./parts";
import { type DesignProps, ProductGrid, STATS, catIcon, catName, useCopy, useWallet } from "./shared";

/** A hand-drawn glowing blue lotus: three rings of petals, veins, a bright core and floating light dots. */
function BlueFlower() {
  const petal = "M0 0C-30 -24 -34 -72 0 -112C34 -72 30 -24 0 0Z";
  const ring = (n: number, off: number, fill: string, scale: number, op: number) =>
    Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`rotate(${off + (360 / n) * i}) scale(${scale})`} opacity={op}>
        <path d={petal} fill={fill} />
        <path d="M0 -8C-6 -40 -5 -72 0 -100" stroke="#cfe3ff" strokeOpacity=".35" strokeWidth="1" fill="none" />
        <path d="M0 -6C14 -34 14 -70 2 -104" stroke="#9cc4ff" strokeOpacity=".18" strokeWidth=".8" fill="none" />
      </g>
    ));
  const dots = [[40, 60, 2.2, 0], [330, 40, 1.6, .6], [80, 330, 1.8, 1.1], [350, 300, 2.4, 1.7], [190, 14, 1.5, .3], [20, 190, 1.4, 2.1], [372, 180, 1.7, 2.6], [250, 372, 1.4, .9]];
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full overflow-visible" role="img" aria-label="Glowing blue flower">
      <defs>
        <radialGradient id="bl-halo" cx="50%" cy="52%" r="50%"><stop offset="0" stopColor="#3b82f6" stopOpacity=".55" /><stop offset=".55" stopColor="#1558C9" stopOpacity=".18" /><stop offset="1" stopColor="#1558C9" stopOpacity="0" /></radialGradient>
        <linearGradient id="bl-back" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#06143d" /><stop offset=".6" stopColor="#0c2f86" /><stop offset="1" stopColor="#1f5fd6" /></linearGradient>
        <linearGradient id="bl-mid" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0a2a78" /><stop offset=".55" stopColor="#1558C9" /><stop offset="1" stopColor="#5b9bff" /></linearGradient>
        <linearGradient id="bl-front" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1558C9" /><stop offset=".5" stopColor="#5a9bff" /><stop offset="1" stopColor="#dbeaff" /></linearGradient>
        <radialGradient id="bl-core" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffffff" /><stop offset=".35" stopColor="#bfe0ff" /><stop offset="1" stopColor="#3b82f6" stopOpacity="0" /></radialGradient>
        <filter id="bl-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <circle cx="200" cy="210" r="196" fill="url(#bl-halo)" />
      <g className="dz-bl-sway">
        <g transform="translate(200 224) scale(1.28)">
          <g className="dz-bl-breathe" filter="url(#bl-soft)" opacity=".55">{ring(8, 22, "#2f6df0", 1.18, 1)}</g>
          {ring(8, 22.5, "url(#bl-back)", 1.16, .95)}
          {ring(7, 0, "url(#bl-mid)", 1.02, .96)}
          {ring(6, 30, "url(#bl-front)", .78, .97)}
          {ring(5, 6, "url(#bl-front)", .5, 1)}
          <circle r="22" fill="url(#bl-core)" />
          {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 15} cy={Math.sin(a) * 15} r="1.6" fill="#fff" opacity=".9" />; })}
          <circle r="5" fill="#fff" />
        </g>
      </g>
      {dots.map(([x, y, r, d], i) => <circle key={i} className="dz-bl-tw" cx={x} cy={y} r={r} fill="#bcd8ff" style={{ animationDelay: `${d}s` }} />)}
    </svg>
  );
}

/** COBALT BLOOM (private, owner's main website only): midnight black + cobalt, serif italic headline, thin small-caps menu, glowing flower. */
export function Bloom(p: DesignProps) {
  const c = useCopy(); const w = useWallet();
  const words = String(c.title || "").trim().split(/\s+/);
  const first = words[0] || "";
  const rest = words.slice(1).join(" ");
  return (
    <Frame w={w}>
      <header className="mx-auto flex w-full max-w-7xl items-center gap-5 px-4 py-5 sm:px-8">
        <Brand name={c.name} textClass="text-xs font-semibold uppercase tracking-[0.28em]" />
        <nav className="mx-auto hidden items-center gap-9 md:flex">
          {p.categoryIds.map((id) => <button key={id} data-on={id === p.active ? "1" : "0"} onClick={() => { p.onCategory(id); p.onScroll(); }} className={`dz-bl-nav cursor-pointer ${id === p.active ? "text-white" : "text-white/55 hover:text-white"}`}>{catName(id)}</button>)}
        </nav>
        <span className="flex-1 md:hidden" />
        <AuthButtons />
        <button onClick={() => w.setOpen(true)} className="flex items-center gap-1.5 rounded-full bg-[var(--store-primary)] px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white shadow-[0_8px_26px_-8px_var(--store-primary)] cursor-pointer"><Wallet className="h-3.5 w-3.5" />{w.text}</button>
        <button onClick={p.onProfile} aria-label="Profile" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--store-line)] text-xs font-bold cursor-pointer">{(p.username || "?").slice(0, 1).toUpperCase()}</button>
      </header>

      <section className="relative mx-auto grid w-full max-w-7xl items-center gap-4 px-4 pb-6 pt-6 sm:px-8 md:grid-cols-[1.05fr_1fr] md:pt-10">
        <div className="relative z-10 min-w-0">
          <p className="mb-5 text-[10px] font-semibold uppercase leading-relaxed tracking-[0.4em] text-[var(--store-accent)]">{c.tag || "Instant delivery"}<span className="mt-2 block h-px w-10 bg-[var(--store-accent)]/60" /></p>
          <h1 className="dz-bl-serif leading-[0.95]" style={{ fontSize: "clamp(2.8rem, 9.5vw, 6.6rem)", overflowWrap: "anywhere" }}>
            <span className="block italic text-[var(--store-accent)]" style={{ textShadow: "0 0 40px color-mix(in srgb,var(--store-primary) 60%,transparent)" }}>{first}</span>
            {rest && <span className="block font-normal text-white">{rest}</span>}
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60">{c.sub}</p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <button onClick={p.onScroll} className="inline-flex items-center gap-2 rounded-full bg-[var(--store-primary)] px-7 py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-white shadow-[0_12px_34px_-10px_var(--store-primary)] cursor-pointer">{c.cta}<ArrowRight className="h-4 w-4" /></button>
          </div>
          {c.stats && (
            <ul className="mt-10 flex flex-wrap items-stretch gap-x-0 gap-y-4">
              {STATS.map((s, i) => <li key={s.label} className={`pr-6 ${i ? "border-l border-[var(--store-line)] pl-6" : ""}`}><b className="dz-bl-serif block text-xl font-normal text-white">{s.value}</b><span className="text-[10px] uppercase tracking-[0.22em] text-white/50">{s.label}</span></li>)}
            </ul>
          )}
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[560px] md:max-w-none"><BlueFlower /></div>
      </section>

      <section ref={p.productsRef} className="mx-auto w-full max-w-7xl scroll-mt-4 px-4 pb-16 pt-4 sm:px-8">
        <nav aria-label="Categories" className="mb-8 flex gap-2 overflow-x-auto pb-1 md:hidden">
          {p.categoryIds.map((id) => { const I = catIcon(id); const on = id === p.active; return (
            <button key={id} onClick={() => p.onCategory(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-wider cursor-pointer ${on ? "border-transparent bg-[var(--store-primary)] text-white" : "border-[var(--store-line)] text-white/70"}`}><I className="h-3.5 w-3.5" />{catName(id)}</button>
          ); })}
        </nav>
        <ProductGrid p={p} cols={Math.min(p.columns, 3)} />
      </section>
    </Frame>
  );
}
