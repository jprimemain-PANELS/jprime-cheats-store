import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, rateLimit, isOwnerAdmin } from "@/lib/auth";
import { tdb } from "@/lib/tenant-db";
import { addDemoSale } from "@/lib/demo-sales";
import { getTrustedQuote } from "@/lib/pricing";
import { getBalance } from "@/lib/wallet";
import { isVipUser, loadVipRole } from "@/lib/vip-role";
import {
  detectTelegramChats,
  getTelegramAdminView,
  importEnvDestination,
  saveTelegramDestinations,
  sendDemoSale,
  testTelegramDestination,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status, headers: NO_STORE });
}

/**
 * GET  /api/admin/telegram -> destinations (bot tokens are NEVER returned, only a masked hint)
 * POST /api/admin/telegram -> { action: "save" | "test" | "detect" | "import_env", ... }
 * Admin session required on every call.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const view = await getTelegramAdminView();
    return NextResponse.json({ success: true, ...view }, { headers: NO_STORE });
  } catch (e) {
    console.error("ADMIN TELEGRAM READ ERROR:", e instanceof Error ? e.message : "unknown");
    return fail("Could not load Telegram settings.", 500);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  if (!rateLimit(`admin-telegram:${auth.user.username}`, 40, 60_000)) {
    return fail("Too many requests. Please wait a moment.", 429);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || "");

    if (action === "save") {
      const result = await saveTelegramDestinations(body?.destinations);
      if (!result.ok) return fail(result.error, result.error.startsWith("Settings table") ? 500 : 400);
      console.warn(`ADMIN ${auth.user.username} updated the Telegram notification settings`);
      return NextResponse.json({ success: true }, { headers: NO_STORE });
    }

    if (action === "import_env") {
      const result = await importEnvDestination();
      if (!result.ok) return fail(result.error);
      return NextResponse.json({ success: true }, { headers: NO_STORE });
    }

    if (action === "test") {
      const result = await testTelegramDestination(String(body?.id || ""), typeof body?.text === "string" ? body.text : undefined);
      return NextResponse.json({ success: true, ok: result.ok, message: result.message }, { headers: NO_STORE });
    }

    if (action === "demo_sale") {
      // Main (owner) admin only. A pretend sale: Telegram message + a line in Recent activity. Touches nothing else.
      if (!isOwnerAdmin(auth.user, auth.tenant)) return fail("Only the main admin can send test sales.", 403);
      if (!rateLimit(`demo-sale:${auth.user.username}`, 12, 60_000)) return fail("Too many test sales. Wait a minute.", 429);
      const product = String(body?.product || "").trim().slice(0, 120);
      const duration = String(body?.duration || "").trim().slice(0, 60);
      const username = String(body?.username || "").trim().slice(0, 40);
      const fakeKey = String(body?.key || "").trim().slice(0, 120);
      const reseller = body?.who === "reseller";
      if (!product) return fail("Choose a product.");
      if (!/^[A-Za-z0-9_. -]{2,40}$/.test(username)) return fail("Enter a username (2-40 letters or numbers).");
      if (!duration) return fail("Choose a duration.");
      if (!fakeKey) return fail("Enter a fake key.");
      // Price = what a real customer would pay NOW (Pricing tab, reseller / VIP / private price). Read-only.
      let amount = 0;
      const quote = await getTrustedQuote({ tenantId: auth.tenant.id, username, role: reseller ? "reseller" : "user", productName: product, duration });
      if (quote.ok) amount = quote.price;
      else {
        const row = await tdb(auth.tenant.id).from("products_catalog").select("data").eq("name", product).maybeSingle();
        const tier = ((row.data as any)?.data?.prices || []).find((t: any) => String(t?.duration) === duration);
        if (tier) amount = Number(tier.priceINR) || 0;
      }
      // Balance line (private destinations): the real wallet if this username exists, else a sample.
      let balance: number | null = null;
      try { balance = (await getBalance(auth.tenant.id, username)) ?? 250; } catch { balance = 250; }
      let vip = false;
      if (reseller) { try { vip = isVipUser(await loadVipRole(auth.tenant.id), username); } catch {} }
      const result = await sendDemoSale(String(body?.id || ""), { username, product, duration, amount, method: "Wallet", reseller, vip, balance, key: fakeKey, tenantId: auth.tenant.id });
      if (result.ok) await addDemoSale({ user: username, product, duration });
      return NextResponse.json({ success: true, ok: result.ok, message: result.message }, { headers: NO_STORE });
    }

    if (action === "detect") {
      const result = await detectTelegramChats({
        id: typeof body?.id === "string" ? body.id : undefined,
        bot_token: typeof body?.bot_token === "string" ? body.bot_token : undefined,
      });
      return NextResponse.json({ success: true, ...result }, { headers: NO_STORE });
    }

    return fail("Unknown action.");
  } catch (e) {
    console.error("ADMIN TELEGRAM ACTION ERROR:", e instanceof Error ? e.message : "unknown");
    return fail("Telegram action failed.", 500);
  }
}