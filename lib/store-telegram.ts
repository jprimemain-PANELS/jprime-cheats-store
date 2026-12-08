import { readSetting, writeSetting } from "@/lib/tenant-db";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { buildPurchaseMessage, buyMarkup, detectTelegramChats, type KeyMode, type PurchaseNotice } from "@/lib/telegram";
import { randomUUID } from "crypto";

/**
 * Per-store Telegram alerts for CO-ADMIN stores. The owner's own destinations (lib/telegram.ts) are untouched.
 * One bot token + one chat id per store, stored under that store's own prefixed settings key.
 * The token is never returned to the browser (only a masked hint) and is never logged.
 *
 * The alert looks exactly like the owner's: same card, link + "Buy Access Now" button pointing to THIS store's
 * own domain (custom domain first, otherwise its subdomain). A full-key (personal) bot also shows the real price
 * and the buyer's wallet balance, like the owner's private bot.
 */

const KEY = "store_telegram";
export type StoreKeyMode = "hidden" | "masked" | "full";
type Stored = { bot_token?: string; chat_id?: string; enabled?: boolean; key_mode?: StoreKeyMode };

const modes: StoreKeyMode[] = ["hidden", "masked", "full"];

async function load(tenantId: string): Promise<Stored> {
  const { data, error } = await readSetting(tenantId, KEY);
  if (error || !data?.value || typeof data.value !== "object") return {};
  return data.value as Stored;
}

async function tg(token: string, method: string, payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    const j: any = await res.json().catch(() => null);
    return j?.ok ? { ok: true } : { ok: false, error: String(j?.description || `Telegram HTTP ${res.status}`).slice(0, 160) };
  } catch {
    return { ok: false, error: "Could not reach Telegram." }; // never log the URL (it has the token)
  }
}

export async function getStoreTelegramView(tenantId: string) {
  const c = await load(tenantId);
  const t = String(c.bot_token ?? "");
  return { enabled: c.enabled === true, chatId: String(c.chat_id ?? ""), hasToken: !!t, tokenHint: t ? `••••${t.slice(-4)}` : "", keyMode: modes.includes(c.key_mode as any) ? (c.key_mode as StoreKeyMode) : "hidden" };
}

export async function saveStoreTelegram(tenantId: string, input: any): Promise<{ ok: true } | { ok: false; error: string }> {
  const cur = await load(tenantId);
  const next: Stored = { ...cur };
  if (typeof input?.botToken === "string" && input.botToken.trim()) {
    const t = input.botToken.trim();
    if (!/^\d{5,15}:[A-Za-z0-9_-]{30,60}$/.test(t)) return { ok: false, error: "That bot token does not look right. Copy it from @BotFather." };
    next.bot_token = t;
  }
  if (input?.clearToken === true) delete next.bot_token;
  if (typeof input?.chatId === "string") {
    const c = input.chatId.trim();
    if (c && !/^(-?\d{5,20}|@[A-Za-z0-9_]{4,32})$/.test(c)) return { ok: false, error: "Chat ID should be a number like -1001234567890 or @yourchannel." };
    next.chat_id = c;
  }
  if (typeof input?.enabled === "boolean") next.enabled = input.enabled;
  if (modes.includes(input?.keyMode)) next.key_mode = input.keyMode;
  const { error } = await writeSetting(tenantId, KEY, next);
  return error ? { ok: false, error: "Could not save." } : { ok: true };
}

export async function testStoreTelegram(tenantId: string): Promise<{ ok: boolean; message: string }> {
  const c = await load(tenantId);
  if (!c.bot_token || !c.chat_id) return { ok: false, message: "Save the bot token and chat ID first." };
  const r = await tg(c.bot_token, "sendMessage", { chat_id: c.chat_id, text: "✅ Test message. Your store alerts are working." });
  return r.ok ? { ok: true, message: "Test message sent. Check Telegram." } : { ok: false, message: r.error || "Failed." };
}

export type StoreNotice = { username: string; product: string; duration: string; amount: number; method?: string; key?: string; reseller?: boolean; balance?: number | null; vip?: boolean };

/** This store's own public link: a verified custom domain first, otherwise its subdomain. Null when none. */
async function storeSite(tenantId: string): Promise<{ url: string; label: string } | null> {
  try {
    const { data } = await supabaseAdmin.from("tenant_domains").select("host, verified").eq("tenant_id", tenantId);
    const hosts = ((data as any[]) ?? []).filter((r) => r?.verified === true && r?.host).map((r) => String(r.host).toLowerCase());
    if (!hosts.length) return null;
    // Platform-owned bases: a host under one of these is only the store's free subdomain. A co-admin's OWN domain wins.
    const bases = ["jprimecheats.store", "adminshop.store", "adminshops.store", ...String(process.env.PLATFORM_BASE_DOMAINS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean)];
    const isPlatform = (h: string) => bases.some((b) => h === b || h === "www." + b || h.endsWith("." + b));
    const own = hosts.filter((h) => h !== "jprimecheats.store" && h !== "www.jprimecheats.store");
    const custom = own.filter((h) => !isPlatform(h)).sort((x, y) => Number(x.startsWith("www.")) - Number(y.startsWith("www.")));
    const host = (custom[0] || own[0] || "").trim();
    if (!host) return null;
    return { url: `https://${host}/`, label: host.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

/* ---------- several destinations per store (same screen as the owner's) ---------- */

const DKEY = "store_telegram_destinations";
const TOKEN_RE = /^\d{5,15}:[A-Za-z0-9_-]{30,60}$/;
const CHAT_RE = /^(-?\d{5,20}|@[A-Za-z][A-Za-z0-9_]{3,31})$/;
const KMODES: KeyMode[] = ["full", "masked", "hidden"];
type Dest = { id: string; name: string; chat_id: string; key_mode: KeyMode; enabled: boolean; show_balance?: boolean; bot_token?: string; token_from?: string };
const cl = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function normDest(r: any): Dest | null {
  const id = cl(r?.id), chat_id = cl(r?.chat_id);
  if (!id || !chat_id) return null;
  const d: Dest = { id, name: cl(r?.name).slice(0, 40) || "Destination", chat_id, key_mode: KMODES.includes(r?.key_mode) ? r.key_mode : "masked", enabled: r?.enabled !== false, show_balance: r?.show_balance === true };
  if (cl(r?.bot_token)) d.bot_token = cl(r.bot_token); else if (cl(r?.token_from)) d.token_from = cl(r.token_from);
  return d;
}

/** Saved list; if the store never used the new screen, its old single bot is shown as one destination (nothing is lost). */
async function loadDests(tenantId: string): Promise<Dest[]> {
  const { data, error } = await readSetting(tenantId, DKEY);
  const list = (data as any)?.value?.destinations;
  if (!error && Array.isArray(list)) return list.map(normDest).filter(Boolean) as Dest[];
  const old = await load(tenantId);
  if (old.bot_token && old.chat_id) {
    const mode: KeyMode = modes.includes(old.key_mode as any) ? (old.key_mode as KeyMode) : "hidden";
    return [{ id: "personal", name: "Personal bot", chat_id: old.chat_id, key_mode: mode, enabled: old.enabled !== false, show_balance: mode === "full", bot_token: old.bot_token }];
  }
  return [];
}

const tokenOf = (d: Dest, all: Dest[]) => d.bot_token || all.find((x) => x.id === d.token_from)?.bot_token || "";

export async function getStoreTelegramAdminView(tenantId: string) {
  const list = await loadDests(tenantId);
  return {
    storageReady: true, source: "admin" as const, envAvailable: false,
    destinations: list.map((d) => {
      const t = tokenOf(d, list);
      return { id: d.id, name: d.name, chat_id: d.chat_id, key_mode: d.key_mode, enabled: d.enabled, show_balance: d.show_balance === true, hasToken: !!t, tokenHint: t ? `••••${t.slice(-4)}` : "", token_from: d.token_from || "", readOnly: false };
    }),
  };
}

export async function saveStoreDestinations(tenantId: string, input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Array.isArray(input)) return { ok: false, error: "Invalid data." };
  if (input.length > 10) return { ok: false, error: "At most 10 destinations." };
  const prev = new Map((await loadDests(tenantId)).map((d) => [d.id, d]));
  const out: Dest[] = []; const seen = new Set<string>();
  for (const raw of input as any[]) {
    const rid = cl(raw?.id);
    const id = /^[A-Za-z0-9_-]{1,64}$/.test(rid) ? rid : randomUUID();
    if (seen.has(id)) return { ok: false, error: "Duplicate destination." };
    seen.add(id);
    const name = cl(raw?.name).slice(0, 40) || "Destination";
    const chat_id = cl(raw?.chat_id);
    if (!CHAT_RE.test(chat_id)) return { ok: false, error: `"${name}": the chat / channel ID looks wrong. Use a number like -1001234567890, or @channelname for a public channel.` };
    const d: Dest = { id, name, chat_id, key_mode: KMODES.includes(raw?.key_mode) ? raw.key_mode : "masked", enabled: raw?.enabled !== false, show_balance: raw?.show_balance === true };
    const nt = cl(raw?.bot_token), from = cl(raw?.token_from);
    if (nt) { if (!TOKEN_RE.test(nt)) return { ok: false, error: `"${name}": that bot token doesn't look right. Copy it again from @BotFather.` }; d.bot_token = nt; }
    else if (from) d.token_from = from;
    else if (prev.get(id)?.bot_token) d.bot_token = prev.get(id)!.bot_token;
    out.push(d);
  }
  for (const d of out) {
    if (d.token_from) { const src = out.find((x) => x.id === d.token_from); if (!src || !src.bot_token || src.id === d.id) return { ok: false, error: `"${d.name}": the bot it should share is missing or has no token.` }; }
    else if (!d.bot_token) return { ok: false, error: `"${d.name}" needs a bot token.` };
  }
  const { error } = await writeSetting(tenantId, DKEY, { destinations: out });
  return error ? { ok: false, error: "Could not save." } : { ok: true };
}

/** A plain "alerts are working" message (or the owner's own text). Never a fake sale. */
export async function testStoreDestination(tenantId: string, id: string, text?: string): Promise<{ ok: boolean; message: string }> {
  const list = await loadDests(tenantId);
  const d = list.find((x) => x.id === id);
  if (!d) return { ok: false, message: "Destination not found. Save your changes first." };
  const token = tokenOf(d, list);
  if (!token) return { ok: false, message: "This destination has no bot token." };
  const custom = cl(text).slice(0, 1000);
  const r = await tg(token, "sendMessage", { chat_id: d.chat_id, text: custom || "✅ Test message. Your store alerts are working." });
  return r.ok ? { ok: true, message: `Sent to "${d.name}". Check Telegram.` } : { ok: false, message: r.error || "Telegram rejected the message." };
}

export async function detectStoreChats(tenantId: string, input: { id?: string; bot_token?: string }) {
  let token = cl(input.bot_token);
  if (!token && input.id) { const list = await loadDests(tenantId); const d = list.find((x) => x.id === input.id); if (d) token = tokenOf(d, list); }
  if (!token) return { ok: false, message: "Enter the bot token first.", chats: [] as { id: string; title: string; type: string }[] };
  return detectTelegramChats({ bot_token: token });
}

/** Best effort, never throws: a Telegram problem must never lose a customer's key. */
export async function sendStorePurchase(tenantId: string, n: StoreNotice, _storeName = "Store") {
  try {
    const list = (await loadDests(tenantId)).filter((d) => d.enabled);
    if (!list.length) return;
    const all = await loadDests(tenantId);
    let full: PurchaseNotice = { ...n };
    if (list.some((d) => d.show_balance)) {
      try {
        const [{ getBalance }, { loadVipRole, isVipUser }] = await Promise.all([import("@/lib/wallet"), import("@/lib/vip-role")]);
        const balance = n.balance ?? (await getBalance(tenantId, n.username));
        const vip = n.reseller ? isVipUser(await loadVipRole(tenantId), n.username) : false;
        full = { ...full, balance, vip };
      } catch {}
    }
    const site = await storeSite(tenantId);
    await Promise.allSettled(list.map(async (d) => {
      const token = tokenOf(d, all);
      if (!token) return;
      const text = buildPurchaseMessage(d.show_balance ? full : { ...n }, d.key_mode, d.show_balance === true, site);
      const r = await tg(token, "sendMessage", { chat_id: d.chat_id, text, parse_mode: "HTML", disable_web_page_preview: true, ...(site ? { reply_markup: buyMarkup(site.url) } : {}) });
      if (!r.ok) console.error("STORE TELEGRAM FAILED:", r.error);
    }));
  } catch {
    console.error("STORE TELEGRAM ERROR");
  }
}
