"use client";

import { ArrowRight, Wallet } from "lucide-react";
import { AuthButtons } from "@/components/auth-buttons";
import { Brand, Frame } from "./parts";
import { type DesignProps, ProductGrid, STATS, catIcon, catName, useCopy, useWallet } from "./shared";

/** A hand-drawn glowing blue orchid: broad side petals, long sepals, a curled lip, a bright centre and floating light dots. */
function BlueFlower() {
  const sepal = "M0 0C-34 -28 -40 -112 0 -138C40 -112 34 -28 0 0Z";
  const wide = "M0 0C-70 -22 -96 -104 -20 -132C52 -150 96 -70 0 0Z";
  const lip = "M0 0C-30 10 -40 56 -14 74C-6 80 6 80 14 74C40 56 30 10 0 0Z";
  const dots = [[40, 60, 2.2, 0], [330, 40, 1.6, .6], [80, 340, 1.8, 1.1], [350, 300, 2.4, 1.7], [190, 14, 1.5, .3], [20, 190, 1.4, 2.1], [372, 180, 1.7, 2.6], [250, 380, 1.4, .9]];
  const vein = (d: string, o = 0.35) => <path d={d} stroke="#cfe3ff" strokeOpacity={o} strokeWidth="1" fill="none" />;
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full overflow-visible" role="img" aria-label="Glowing blue orchid">
      <defs>
        <radialGradient id="bl-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#3b82f6" stopOpacity=".5" /><stop offset=".55" stopColor="#1558C9" stopOpacity=".16" /><stop offset="1" stopColor="#1558C9" stopOpacity="0" /></radialGradient>
        <linearGradient id="bl-sep" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#071a52" /><stop offset=".6" stopColor="#0f3a9e" /><stop offset="1" stopColor="#3a7cf0" /></linearGradient>
        <linearGradient id="bl-wide" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#0a2a78" /><stop offset=".5" stopColor="#1558C9" /><stop offset="1" stopColor="#8cc0ff" /></linearGradient>
        <linearGradient id="bl-lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dbeaff" /><stop offset=".6" stopColor="#6aa8ff" /><stop offset="1" stopColor="#1558C9" /></linearGradient>
        <radialGradient id="bl-core" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fff" /><stop offset=".4" stopColor="#bfe0ff" /><stop offset="1" stopColor="#3b82f6" stopOpacity="0" /></radialGradient>
        <filter id="bl-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      <circle cx="200" cy="210" r="198" fill="url(#bl-halo)" />
      <g className="dz-bl-sway">
        <g transform="translate(200 210) scale(1.18)">
          {/* glow under the flower */}
          <g filter="url(#bl-soft)" opacity=".6">
            <path d={sepal} fill="#2f6df0" /><path d={sepal} fill="#2f6df0" transform="rotate(142)" /><path d={sepal} fill="#2f6df0" transform="rotate(-142)" />
            <path d={wide} fill="#2f6df0" transform="rotate(62) scale(.92)" /><path d={wide} fill="#2f6df0" transform="scale(-1 1) rotate(62) scale(.92)" />
          </g>
          {/* three long sepals */}
          {[0, 142, -142].map((r) => (
            <g key={r} transform={`rotate(${r})`}><path d={sepal} fill="url(#bl-sep)" stroke="#7db4ff" strokeOpacity=".45" />{vein("M0 -8C-8 -50 -6 -100 0 -128")}{vein("M0 -6C10 -44 12 -90 4 -122", 0.2)}</g>
          ))}
          {/* two broad side petals */}
          {[1, -1].map((m) => (
            <g key={m} transform={`scale(${m} 1) rotate(62) scale(.92)`}><path d={wide} fill="url(#bl-wide)" stroke="#9cc8ff" strokeOpacity=".5" />{vein("M0 -4C-20 -34 -30 -84 -16 -122")}{vein("M4 -4C30 -30 62 -74 44 -120", 0.22)}{vein("M0 -2C20 -16 56 -22 86 -58", 0.18)}</g>
          ))}
          {/* the curled lip */}
          <g transform="translate(0 6) scale(.9)"><path d={lip} fill="url(#bl-lip)" stroke="#e6f0ff" strokeOpacity=".5" />{vein("M0 6C-6 28 -4 52 0 68", 0.4)}</g>
          {/* centre column */}
          <circle r="20" fill="url(#bl-core)" />
          <ellipse rx="7" ry="9" fill="#fff" />
          {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 13} cy={Math.sin(a) * 13} r="1.4" fill="#fff" opacity=".85" />; })}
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
