import { NextRequest, NextResponse } from "next/server";
import { requireTenantAdmin } from "@/lib/auth";
import { tdb } from "@/lib/tenant-db";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/** Store admin: credited wallet top-ups (newest first) with each user's current wallet balance. Own store only. */
export async function GET(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  const db = tdb(auth.tenant.id);
  const r = await db.from("deposit_history").select("*").eq("status", "success").order("id", { ascending: false }).limit(3000);
  if (r.error) return NextResponse.json({ success: false, error: "Could not load deposits." }, { status: 500, headers: NO_STORE });
  const t = (d: any) => Date.parse(String(d?.updated_at || d?.created_at || "")) || 0;
  let rows = ((r.data as any[]) ?? []);
  // Newest first by id (creation order); only if ids are not numbers, fall back to the saved time.
  if (!rows.every((d) => Number.isFinite(Number(d.id)))) rows = rows.sort((a, b) => t(b) - t(a));
  rows = rows.slice(0, 600);
  const names = Array.from(new Set(rows.map((d) => String(d.username))));
  const bal: Record<string, number> = {};
  if (names.length) {
    const w = await db.from("wallets").select("username, balance").in("username", names.slice(0, 600));
    for (const x of ((w.data as any[]) ?? [])) bal[String(x.username)] = Number(x.balance) || 0;
  }
  const deposits = rows.map((d) => ({
    id: String(d.id ?? d.gateway_order_id ?? ""), username: String(d.username), amount: Number(String(d.amount).replace(/[^0-9.]/g, "")) || 0,
    at: t(d) ? new Date(t(d)).toISOString() : null, balance: bal[String(d.username)] ?? null, gateway: d.gateway ? String(d.gateway) : null,
  }));
  return NextResponse.json({ success: true, deposits }, { headers: NO_STORE });
}
