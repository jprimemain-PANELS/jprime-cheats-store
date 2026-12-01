import { NextRequest, NextResponse } from "next/server";
import { tdb } from "@/lib/tenant-db";
import { getSessionUser, normalizeRole } from "@/lib/auth";
import { isVipUser, loadVipRole } from "@/lib/vip-role";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Returns the logged-in reseller's OWN custom (VIP) prices.
 * Identity comes from the session cookie; any username in the body is ignored.
 * Anyone who is not a reseller gets an empty list.
 */
async function handle() {
  try {
    const user = await getSessionUser();

    if (!user || normalizeRole(user.role) !== "reseller") {
      return NextResponse.json({ prices: [] }, { headers: NO_STORE });
    }

    const username = String(user.username).trim();

    const { data, error } = await tdb(user.tenantId)
      .from("reseller_price_overrides")
      .select("product_name, duration, reseller_price")
      .eq("username", username);

    if (error) {
      console.error("MY RESELLER PRICES ERROR:", error.message);
      return NextResponse.json({ prices: [] }, { headers: NO_STORE });
    }

    const own = (data || []).map((r: any) => ({
      product_name: String(r.product_name ?? "").trim(),
      duration: String(r.duration ?? "").trim(),
      reseller_price: Number(r.reseller_price),
    }));
    // VIP role prices first, the reseller's individual prices after (the storefront lets the later row win).
    const vipRole = await loadVipRole(user.tenantId);
    const vip = isVipUser(vipRole, username)
      ? Object.entries(vipRole.prices).map(([k, price]) => { const i = k.lastIndexOf("::"); return { product_name: k.slice(0, i), duration: k.slice(i + 2), reseller_price: price }; })
      : [];
    return NextResponse.json({ prices: [...vip, ...own] }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ prices: [] }, { headers: NO_STORE });
  }
}

export const GET = handle;
export const POST = handle;
