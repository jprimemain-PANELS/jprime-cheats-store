import { NextRequest, NextResponse } from "next/server";
import { tdb } from "@/lib/tenant-db";
import { requireTenantAdmin } from "@/lib/auth";
import { loadVipRole, saveVipRole, round2 } from "@/lib/vip-role";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };
const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status, headers: NO_STORE });

async function resellerNames(tenantId: string): Promise<string[]> {
  const names: string[] = [];
  for (let page = 0; page < 10; page += 1) {
    const { data, error } = await tdb(tenantId).from("users").select("username").eq("role", "reseller").order("username", { ascending: true }).range(page * 1000, page * 1000 + 999);
    if (error) throw new Error("load");
    names.push(...(data || []).map((u: any) => String(u.username)));
    if ((data || []).length < 1000) break;
  }
  return names;
}

export async function GET(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  const v = await loadVipRole(auth.tenant.id);
  return NextResponse.json({ success: true, users: v.users, prices: v.prices }, { headers: NO_STORE });
}

/** { action: "add"|"remove", usernames: string[] | "ALL" }  or  { action: "prices", prices: { "product::duration": number|null } } */
export async function POST(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  const tenantId = auth.tenant.id;
  const b = await request.json().catch(() => ({}));
  const action = String(b?.action ?? "");
  const v = await loadVipRole(tenantId);

  try {
    if (action === "add" || action === "remove") {
      const all = await resellerNames(tenantId);
      const wanted: string[] = b?.usernames === "ALL" ? all : Array.isArray(b?.usernames) ? b.usernames.map((n: any) => String(n ?? "").trim()).filter(Boolean) : [];
      if (!wanted.length) return fail("Choose at least one reseller.");
      if (action === "add") {
        const ok = new Set(all);
        const bad = wanted.filter((n) => !ok.has(n));
        if (bad.length) return fail(`Not a reseller: ${bad.slice(0, 5).join(", ")}`);
        v.users = Array.from(new Set([...v.users, ...wanted]));
      } else {
        const gone = new Set(wanted);
        v.users = v.users.filter((u) => !gone.has(u));
      }
    } else if (action === "prices") {
      const input = b?.prices && typeof b.prices === "object" ? b.prices : null;
      if (!input) return fail("Nothing to save.");
      for (const [k, raw] of Object.entries(input)) {
        if (k.length > 300 || !k.includes("::")) return fail("Invalid price row.");
        if (raw === null || raw === "") { delete v.prices[k]; continue; }
        const n = Number(raw);
        if (!Number.isFinite(n) || n <= 0 || n > 10_000_000) return fail("Enter a valid price for every VIP price you set.");
        v.prices[k] = round2(n);
      }
    } else return fail("Unknown action.");
  } catch { return fail("Could not load resellers.", 500); }

  const saved = await saveVipRole(tenantId, v);
  if (saved.error) return fail("Could not save.", 500);
  return NextResponse.json({ success: true, users: v.users, prices: v.prices }, { headers: NO_STORE });
}
