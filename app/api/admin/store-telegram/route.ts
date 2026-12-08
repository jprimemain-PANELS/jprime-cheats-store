import { NextRequest, NextResponse } from "next/server";
import { requireTenantAdmin } from "@/lib/auth";
import { detectStoreChats, getStoreTelegramAdminView, saveStoreDestinations, testStoreDestination } from "@/lib/store-telegram";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status, headers: NO_STORE });

/** Store admin: this store's own Telegram destinations (same screen as the owner's). Tokens are never returned. */
export async function GET(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  const view = await getStoreTelegramAdminView(auth.tenant.id);
  return NextResponse.json({ success: true, ...view }, { headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  const tenantId = auth.tenant.id;
  const body: any = await request.json().catch(() => ({}));
  const action = String(body?.action || "");
  if (action === "save") {
    const r = await saveStoreDestinations(tenantId, body?.destinations);
    return r.ok ? NextResponse.json({ success: true }, { headers: NO_STORE }) : fail(r.error);
  }
  if (action === "test") {
    const r = await testStoreDestination(tenantId, String(body?.id || ""), typeof body?.text === "string" ? body.text : "");
    return NextResponse.json({ success: true, ok: r.ok, message: r.message }, { headers: NO_STORE });
  }
  if (action === "detect") {
    const r = await detectStoreChats(tenantId, { id: typeof body?.id === "string" ? body.id : undefined, bot_token: typeof body?.bot_token === "string" ? body.bot_token : undefined });
    return NextResponse.json({ success: true, ...r }, { headers: NO_STORE });
  }
  return fail("Unknown action.");
}
