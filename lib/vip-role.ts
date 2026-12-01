import { readSetting, writeSetting } from "@/lib/tenant-db";

/**
 * VIP role (per store). Members stay normal resellers (role "reseller", so nothing else changes);
 * the list + the common VIP prices live in one setting: { users: [username], prices: { "product::duration": price } }.
 * Price order for a reseller: reseller price -> VIP role price (if a member) -> that reseller's individual price.
 */
export type VipRole = { users: string[]; prices: Record<string, number> };
const KEY = "vip_role";
export const vipKey = (product: string, duration: string) => `${String(product).trim()}::${String(duration).trim()}`;
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export async function loadVipRole(tenantId: string): Promise<VipRole> {
  try {
    const r = await readSetting(tenantId, KEY);
    const v = r.data?.value;
    const users = Array.isArray(v?.users) ? v.users.map((u: any) => String(u)).filter(Boolean) : [];
    const prices: Record<string, number> = {};
    if (v?.prices && typeof v.prices === "object") for (const [k, p] of Object.entries(v.prices)) { const n = Number(p); if (Number.isFinite(n) && n > 0) prices[k] = round2(n); }
    return { users, prices };
  } catch { return { users: [], prices: {} }; }
}
export async function saveVipRole(tenantId: string, v: VipRole) {
  return writeSetting(tenantId, KEY, { users: Array.from(new Set(v.users)).slice(0, 5000), prices: v.prices });
}
export const isVipUser = (v: VipRole, username: string) => v.users.includes(String(username).trim());
