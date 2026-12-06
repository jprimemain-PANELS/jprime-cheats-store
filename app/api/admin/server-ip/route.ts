import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** OWNER ONLY. Shows the public address(es) this server uses when it calls other websites, so it can be allowed on a seller's IP list. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const get = async (url: string) => {
    try { const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) }); return (await r.text()).trim().slice(0, 80); } catch { return "not available"; }
  };
  const [v4, any] = await Promise.all([get("https://api.ipify.org"), get("https://api64.ipify.org")]);
  return NextResponse.json({ ipv4: v4, any, note: "Allow these on the seller's Allowed IPs page. Open this page a few times: the address can change." }, { headers: { "Cache-Control": "no-store" } });
}
