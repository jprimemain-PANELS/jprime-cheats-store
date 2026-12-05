"use client";

import AddDays from "@/components/admin/AddDays";
import { useCallback, useEffect, useState } from "react";
import PlanPricing from "@/components/admin/PlanPricing";
import { DESIGNS, OWNER_DESIGNS } from "@/lib/store-designs";
import { AlertTriangle, Check, Loader2, Plus, RefreshCw, X } from "lucide-react";

type Store = {
  id: string; slug: string; brandName: string; status: string; inventoryMode: string; sharedStockAllowed: boolean;
  telegram: string | null; createdAt: string; domains: { host: string; verified: boolean }[];
  customers: number; resellers: number; products: number; orders: number; walletTotal: number;
  lastPurchaseAt: string | null; paymentStatus: string; planExpiresAt?: string | null; payer?: string | null;
  banned?: boolean; resellerLaunch?: boolean; launchUntil?: string; launchEnded?: boolean; launchMode?: "main" | "own"; design?: string; subRoot?: string;
};
type App = {
  id: string; brandName: string; slug: string; telegram: string | null; inventoryMode: string;
  email: string | null; phone: string | null; coadminUsername: string; createdAt: string;
};

const badge: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  suspended: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
};
const modeLabel = (m: string) => (m === "shared_stock" ? "JPRIME shared stock" : "Own seller API / stock");
const field = "w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-indigo-500";

export default function CoAdminManager() {
  const [stores, setStores] = useState<Store[]>([]);
  const [apps, setApps] = useState<App[]>([]);
  const [rootDomain, setRootDomain] = useState<string | null>(null);
  const [dInfo, setDInfo] = useState<{ available: boolean; allowed: Record<string, boolean>; custom: Record<string, { host: string; live: boolean; dnsOk: boolean; note: string | null }>; vercelApi: boolean }>({ available: false, allowed: {}, custom: {}, vercelApi: false });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [launchFor, setLaunchFor] = useState<Store | null>(null);
  const [launchDays, setLaunchDays] = useState("");
  const [rootInput, setRootInput] = useState("");
  const [mainDesign, setMainDesign] = useState("classic");
  const [form, setForm] = useState({ brandName: "", slug: "", telegram: "", inventoryMode: "own_api", username: "", password: "", phone: "", email: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tenants", { cache: "no-store" });
      const j = await res.json();
      if (!res.ok || !j.success) throw new Error(j.error || "Failed");
      setStores(j.stores); setMainDesign(j.mainDesign || "classic"); setApps(j.applications); setRootDomain(j.rootDomain); if (j.domainInfo) setDInfo(j.domainInfo);
    } catch (e: any) {
      setMsg({ ok: false, text: e.message || "Could not load stores." });
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(body: Record<string, unknown>, label: string) {
    setBusy(label); setMsg(null);
    try {
      const res = await fetch("/api/admin/tenants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!res.ok || !j.success) setMsg({ ok: false, text: j.error || "Action failed." });
      else {
        const note = j.domainConfigured === false || (j.host === null && body.action !== "reactivate" && body.action !== "suspend")
          ? " Saved, but no domain was created because PLATFORM_ROOT_DOMAIN is not set." : j.host ? ` Live at ${j.host} once DNS is ready.` : "";
        setMsg({ ok: true, text: "Done." + (body.action === "approve" || body.action === "create" ? note : "") });
        await load();
        return true;
      }
    } catch { setMsg({ ok: false, text: "Network error." }); }
    finally { setBusy(null); }
    return false;
  }

  async function create() {
    const ok = await act({ action: "create", ...form }, "create");
    if (ok) { setShowCreate(false); setForm({ brandName: "", slug: "", telegram: "", inventoryMode: "own_api", username: "", password: "", phone: "", email: "" }); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Co-admin stores</h2>
          <p className="text-xs text-slate-400">Applications, store status and counts across every store. Only you can see this.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="p-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={() => setShowCreate((v) => !v)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"><Plus className="h-3.5 w-3.5" />New store</button>
        </div>
      </div>

      <PlanPricing title="Main website: subscription prices & free trial" help="This is what stores that pay on YOUR main website are charged, and how many days a new store gets free. Co-admins who use their own web set their own prices." />
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 flex flex-wrap items-center gap-3 text-sm text-slate-300">
        <span className="font-semibold text-white">Main website design</span>
        <select disabled={!!busy} value={mainDesign} onChange={(e) => act({ action: "set_design", id: "00000000-0000-0000-0000-000000000001", design: e.target.value }, "main-design")} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-sm text-white cursor-pointer">
          {OWNER_DESIGNS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <span className="text-xs text-slate-500">{OWNER_DESIGNS.find((d) => d.id === mainDesign)?.blurb} Customers see it after a minute.</span>
      </div>

      {!loading && !rootDomain && (
        <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>No free-subdomain domain is configured. Set the environment variable <code className="font-mono">PLATFORM_ROOT_DOMAIN</code> (a neutral domain you own, with wildcard DNS and the same wildcard added in Vercel). Until then, approved stores get no web address.</p>
        </div>
      )}
      {msg && <div className={`rounded-lg border px-3 py-2 text-xs ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-rose-500/30 bg-rose-500/10 text-rose-300"}`}>{msg.text}</div>}

      {showCreate && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 grid sm:grid-cols-2 gap-3">
          <input className={field} placeholder="Brand name" value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} />
          <input className={field} placeholder="Subdomain name (e.g. andrews)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} />
          <input className={field} placeholder="Telegram username" value={form.telegram} onChange={(e) => setForm({ ...form, telegram: e.target.value })} />
          <select className={field} value={form.inventoryMode} onChange={(e) => setForm({ ...form, inventoryMode: e.target.value })}>
            <option value="own_api">Own seller API / stock</option><option value="shared_stock">JPRIME shared stock</option>
          </select>
          <input className={field} placeholder="Co-admin username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <input className={field} type="password" placeholder="Co-admin password (min 8)" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <input className={field} placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className={field} placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <button onClick={create} disabled={busy === "create"} className="sm:col-span-2 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer">
            {busy === "create" && <Loader2 className="h-4 w-4 animate-spin" />}Create store
          </button>
        </div>
      )}

      {loading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div> : (
        <>
          <section>
            <h3 className="text-sm font-semibold text-slate-300 mb-2">Pending applications ({apps.length})</h3>
            {apps.length === 0 ? <p className="text-xs text-slate-500">No pending applications.</p> : (
              <div className="grid gap-3">
                {apps.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="text-xs text-slate-300 space-y-0.5">
                      <p className="text-sm font-bold text-white">{a.brandName} <span className="font-mono text-slate-400">/ {a.slug}{rootDomain ? `.${rootDomain}` : ""}</span></p>
                      <p>Admin login: <b>{a.coadminUsername}</b> · Telegram: @{a.telegram} · {modeLabel(a.inventoryMode)}</p>
                      <p className="text-slate-400">{a.phone}{a.email ? ` · ${a.email}` : ""} · applied {new Date(a.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-2">
                      <button disabled={!!busy} onClick={() => act({ action: "approve", id: a.id }, a.id)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer">
                        {busy === a.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Approve
                      </button>
                      <button disabled={!!busy} onClick={() => { const note = window.prompt("Reason for rejecting (shown to the applicant):") ; if (note !== null) act({ action: "reject", id: a.id, note }, a.id); }} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold disabled:opacity-50 cursor-pointer"><X className="h-3.5 w-3.5" />Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="text-sm font-semibold text-slate-300 mb-2">Stores ({stores.length})</h3>
            {stores.length === 0 ? <p className="text-xs text-slate-500">No co-admin stores yet.</p> : (
              <div className="grid gap-3">
                {stores.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-white">{s.brandName} <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full border ${badge[s.status] || badge.pending}`}>{s.status}</span>{s.banned && <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-300">BANNED</span>}</p>
                        <p className="text-xs text-slate-400 font-mono">
                          {s.domains.length ? s.domains.map((d) => `${d.host}${d.verified ? "" : " (unverified)"}`).join(", ") : "no domain"}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button disabled={!!busy} onClick={() => act({ action: "shared_stock", id: s.id, allowed: !s.sharedStockAllowed }, s.id)} className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs cursor-pointer disabled:opacity-50">
                          Shared stock: {s.sharedStockAllowed ? "allowed" : "off"}
                        </button>
                        {s.status === "active" ? (
                          <button disabled={!!busy} onClick={() => { const r = window.prompt("Reason for suspending (required):"); if (r && r.trim()) act({ action: "suspend", id: s.id, reason: r }, s.id); }} className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs cursor-pointer disabled:opacity-50">Suspend</button>
                        ) : s.status === "suspended" ? (
                          <button disabled={!!busy} onClick={() => { const r = window.prompt("Reason for reactivating (required):"); if (r && r.trim()) act({ action: "reactivate", id: s.id, reason: r }, s.id); }} className="px-3 py-1.5 rounded-lg border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 text-xs cursor-pointer disabled:opacity-50">Reactivate</button>
                        ) : null}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-200">Store design</span>
                        <select disabled={!!busy} value={s.design || "classic"} onChange={(e) => act({ action: "set_design", id: s.id, design: e.target.value }, s.id)} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white cursor-pointer">
                          {DESIGNS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                        <span className="text-slate-500">{DESIGNS.find((d) => d.id === (s.design || "classic"))?.blurb}</span>
                      </label>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <span>Wallet that pays for this store (plan + JPRIME API stock): <b className="font-mono">{s.payer || "not linked"}</b></span>
                      <button disabled={!!busy} onClick={() => {
                        const c = window.prompt(`DELETE the store "${s.brandName}"?\n\nIts website address stops working immediately. Customer and money history is kept.\n\nType the store name to confirm: ${s.slug}`);
                        if (c) act({ action: "delete_store", id: s.id, confirm: c }, s.id);
                      }} className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50">Delete store</button>
                      <button disabled={!!busy} onClick={async () => {
                        if (!window.confirm(`Create a NEW password for the admin of "${s.brandName}"? Their old password stops working.`)) return;
                        try {
                          const r = await fetch("/api/admin/tenants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset_store_admin", id: s.id }) });
                          const j = await r.json();
                          if (!r.ok || !j.success) setMsg({ ok: false, text: j.error || "Could not reset." });
                          else window.prompt(`New password for store admin @${j.username} (copy it now, shown only once):`, j.password);
                        } catch { setMsg({ ok: false, text: "Network error." }); }
                      }} className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 cursor-pointer disabled:opacity-50">Reset admin password</button>
                      <button disabled={!!busy} onClick={() => {
                        if (s.banned) { if (window.confirm(`Unban "${s.brandName}"? Its website works again.`)) act({ action: "unban", id: s.id }, s.id); }
                        else if (window.confirm(`BAN "${s.brandName}"? Visitors will only see "This website is banned by the admin". Data is kept.`)) act({ action: "ban", id: s.id }, s.id);
                      }} className={`px-3 py-1.5 rounded-lg border cursor-pointer disabled:opacity-50 ${s.banned ? "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10" : "border-rose-500/40 text-rose-300 hover:bg-rose-500/10"}`}>{s.banned ? "Unban" : "Ban"}</button>
                      <button disabled={!!busy} onClick={() => { setLaunchFor(s); setRootInput(s.subRoot || ""); setLaunchDays(""); }} className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 cursor-pointer disabled:opacity-50" title="Let this store's resellers see Launch your website">
                        Co-admin reseller can launch website: {s.resellerLaunch ? (s.launchMode === "own" ? "ON (their own web)" : "ON (main web)") : s.launchEnded ? "TIME ENDED" : "OFF"}{s.resellerLaunch && s.launchUntil ? ` until ${new Date(s.launchUntil).toLocaleDateString()}` : ""}
                      </button>
                      <button disabled={!!busy} onClick={() => { const u = window.prompt("Reseller username on the MAIN store whose wallet pays for this store:", s.payer || ""); if (u) act({ action: "set_payer", id: s.id, username: u }, s.id); }} className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 cursor-pointer disabled:opacity-50">Set wallet user</button>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
                      <AddDays label="Store plan days" expiresAt={s.planExpiresAt} onAdd={async (days) => { const ok = await act({ action: "add_days", id: s.id, days }, s.id); return ok ? null : "Failed (see message above)"; }} />
                    </div>
                    {dInfo.available && (
                      <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-300 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200">Own domain (big resellers)</span>
                          <button disabled={!!busy} onClick={() => act({ action: "custom_allowed", id: s.id, allowed: !dInfo.allowed[s.id] }, s.id)} className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 cursor-pointer disabled:opacity-50">
                            Custom domain: {dInfo.allowed[s.id] ? "allowed" : "off"}
                          </button>
                        </div>
                        {dInfo.custom[s.id] && (() => { const c = dInfo.custom[s.id]; return (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono">{c.host} · {c.live ? "LIVE" : c.dnsOk ? "DNS proven, waiting for you to activate" : "waiting for DNS"}</span>
                            <span className="flex gap-2">
                              {!c.live && c.dnsOk && (
                                <button disabled={!!busy} onClick={() => {
                                  if (dInfo.vercelApi || window.confirm(`Did you already add ${c.host} in Vercel (Project > Settings > Domains)?`))
                                    act({ action: "domain_activate", host: c.host, addedInVercel: true }, s.id);
                                }} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer disabled:opacity-50">Activate</button>
                              )}
                              <button disabled={!!busy} onClick={() => { if (window.confirm(`Remove ${c.host}?`)) act({ action: "domain_remove", host: c.host }, s.id); }} className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50">Remove</button>
                            </span>
                          </div>
                        ); })()}
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-center">
                      {[["Customers", s.customers], ["Resellers", s.resellers], ["Products", s.products], ["Orders", s.orders], ["Customer wallets", `₹${s.walletTotal.toLocaleString("en-IN")}`], ["Payment", s.paymentStatus === "not_configured" ? "Not set up" : s.paymentStatus]].map(([k, v]) => (
                        <div key={String(k)} className="rounded-lg bg-slate-950/60 border border-slate-800 px-2 py-2">
                          <p className="text-[10px] uppercase tracking-wide text-slate-500">{k}</p>
                          <p className="text-sm font-semibold text-white">{v}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">{modeLabel(s.inventoryMode)} · Telegram @{s.telegram || "—"} · created {new Date(s.createdAt).toLocaleDateString()}{s.planExpiresAt ? ` · plan until ${new Date(s.planExpiresAt).toLocaleDateString()}${new Date(s.planExpiresAt) < new Date() ? " (EXPIRED)" : ""}` : " · no expiry"}{s.payer ? ` · wallet: ${s.payer}` : ""}{s.lastPurchaseAt ? ` · last purchase ${new Date(s.lastPurchaseAt).toLocaleDateString()}` : ""}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {launchFor && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-md p-3" onClick={() => setLaunchFor(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-white">Resellers of "{launchFor.brandName}" can launch their own website</h3>
            <div className="rounded-xl border border-slate-700 p-3 space-y-2">
              <p className="text-sm font-semibold text-white">Access time</p>
              <p className="text-[11px] text-slate-400">{launchFor.resellerLaunch ? (launchFor.launchUntil ? `Access ends ${new Date(launchFor.launchUntil).toLocaleString()}.` : "No time limit.") : "Pick how long this store's resellers may launch websites, then choose option 1 or 2 below. Empty = no time limit."}</p>
              <div className="flex flex-wrap items-center gap-2">
                <input value={launchDays} onChange={(e) => setLaunchDays(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" placeholder="days (empty = unlimited)" className={field + " !w-48"} />
                {launchFor.resellerLaunch && <>
                  <button disabled={!!busy} onClick={async () => { if (await act({ action: "reseller_launch", addDays: 30, id: launchFor.id }, launchFor.id)) setLaunchFor(null); }} className="px-2.5 py-2 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer disabled:opacity-50">+30 days</button>
                  <button disabled={!!busy} onClick={async () => { if (await act({ action: "reseller_launch", allowed: true, mode: launchFor.launchMode === "own" ? "own" : "main", days: 0, id: launchFor.id }, launchFor.id)) setLaunchFor(null); }} className="px-2.5 py-2 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer disabled:opacity-50">No limit</button>
                </>}
              </div>
            </div>
            <p className="text-xs text-slate-400">Choose who collects the subscription money from those resellers:</p>
            <button disabled={!!busy} onClick={async () => { if (await act({ action: "reseller_launch", id: launchFor.id, allowed: true, mode: "main", days: launchDays ? Number(launchDays) : 0 }, launchFor.id)) setLaunchFor(null); }} className="w-full text-left rounded-xl border border-slate-700 hover:border-indigo-500 hover:bg-slate-800 p-3 cursor-pointer disabled:opacity-50">
              <p className="text-sm font-semibold text-white">1. Pay in my main website {launchFor.resellerLaunch && launchFor.launchMode !== "own" ? "(current)" : ""}</p>
              <p className="text-[11px] text-slate-400 mt-1">The reseller pays the subscription from their wallet on your main website, at the prices you set above. Nothing changes for the co-admin.</p>
            </button>
            <button disabled={!!busy} onClick={async () => { if (await act({ action: "reseller_launch", id: launchFor.id, allowed: true, mode: "own", days: launchDays ? Number(launchDays) : 0 }, launchFor.id)) setLaunchFor(null); }} className="w-full text-left rounded-xl border border-slate-700 hover:border-emerald-500 hover:bg-slate-800 p-3 cursor-pointer disabled:opacity-50">
              <p className="text-sm font-semibold text-white">2. The co-admin's own website {launchFor.resellerLaunch && launchFor.launchMode === "own" ? "(current)" : ""}</p>
              <p className="text-[11px] text-slate-400 mt-1">The reseller pays the co-admin from their wallet on the co-admin's website. The co-admin's admin page then shows a "Sub-stores" page to set their own prices and free trial and to see every sub-co-admin.</p>
            </button>
            <div className="rounded-xl border border-slate-700 p-3 space-y-2">
              <p className="text-sm font-semibold text-white">Domain for their resellers' websites (option 2 only)</p>
              <p className="text-[11px] text-slate-400">Type the co-admin's own domain, like <b>vipdealer.store</b>. New reseller websites then open as <b>name.vipdealer.store</b>. Leave empty to use {rootDomain || "the platform domain"}. Set up the domain's DNS and Vercel first (see the guide).</p>
              <div className="flex gap-2">
                <input value={rootInput} onChange={(e) => setRootInput(e.target.value)} placeholder="vipdealer.store" className={field} />
                <button disabled={!!busy} onClick={async () => { await act({ action: "sub_root", id: launchFor.id, domain: rootInput }, launchFor.id); }} className="shrink-0 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 text-xs font-semibold text-white cursor-pointer disabled:opacity-50">Save</button>
              </div>
            </div>
            {launchFor.resellerLaunch && (
              <button disabled={!!busy} onClick={async () => { if (await act({ action: "reseller_launch", id: launchFor.id, allowed: false }, launchFor.id)) setLaunchFor(null); }} className="w-full rounded-xl border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 p-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50">Turn OFF (resellers cannot launch)</button>
            )}
            <button onClick={() => setLaunchFor(null)} className="w-full text-xs text-slate-400 py-1.5 cursor-pointer">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
