import { NextRequest, NextResponse } from "next/server";
import { requireTenantAdmin } from "@/lib/auth";
import { getStoreOptions } from "@/lib/store-options";
import { listSubStores } from "@/lib/subscription";
import { addPlanDays } from "@/lib/plan-days";
import { rateLimit } from "@/lib/auth";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

/** A co-admin whose owner chose "their own web": the sub-stores their resellers launched. Own children only. */
export async function GET(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  if (auth.tenant.kind !== "coadmin") return NextResponse.json({ success: true, enabled: false, stores: [] }, { headers: NO_STORE });
  const o = await getStoreOptions(auth.tenant.id);
  const enabled = o.resellerLaunch === true && o.launchMode === "own";
  return NextResponse.json({ success: true, enabled, stores: enabled ? await listSubStores(auth.tenant.id) : [] }, { headers: NO_STORE });
}

/** A co-admin adds (or removes) days on a sub-store THEY launched. Only own children; free of charge. */
export async function POST(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status, headers: NO_STORE });
  if (auth.tenant.kind !== "coadmin") return fail("Not available.", 403);
  if (!rateLimit(`sub-days:${auth.user.username}:${auth.tenant.id}`, 30, 60_000)) return fail("Too many requests.", 429);
  const o = await getStoreOptions(auth.tenant.id);
  if (!(o.resellerLaunch === true && o.launchMode === "own")) return fail("Not available.", 403);
  const b = await request.json().catch(() => ({}));
  if (b?.action !== "add_days") return fail("Unknown action.");
  const r = await addPlanDays(String(b?.id ?? ""), Number(b?.days), { id: auth.user.id, username: auth.user.username }, auth.tenant.id);
  return r.ok ? NextResponse.json({ success: true, expiresAt: r.expiresAt }, { headers: NO_STORE }) : fail(r.reason);
}
