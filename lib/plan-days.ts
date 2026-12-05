import { supabaseAdmin } from "@/lib/supabase-admin";
import { clearTenantCache, OWNER_TENANT_ID } from "@/lib/tenant";
import { isUuid } from "@/lib/tenant-db";

/**
 * Add (or remove) days on a store's plan. Free of charge: only the platform owner (any store) or a co-admin
 * (only the sub-stores it launched) may call it. `parentId` set = the store must be that parent's child.
 * Adds to the later of "now" and the current end date. No SQL needed.
 */
export async function addPlanDays(storeId: string, days: number, actor: { id: unknown; username: string }, parentId?: string) {
  const d = Math.trunc(Number(days));
  if (!isUuid(storeId) || storeId === OWNER_TENANT_ID) return { ok: false as const, reason: "Invalid store." };
  if (!Number.isFinite(d) || d === 0 || Math.abs(d) > 3650) return { ok: false as const, reason: "Enter days between 1 and 3650 (use a minus to remove)." };
  let q = supabaseAdmin.from("tenants").select("id, plan_expires_at, kind, parent_tenant_id").eq("id", storeId).eq("kind", "coadmin");
  if (parentId) q = q.eq("parent_tenant_id", parentId);
  const r = await q.maybeSingle();
  const row: any = r.data;
  if (r.error || !row) return { ok: false as const, reason: "Store not found." };
  const cur = row.plan_expires_at ? new Date(row.plan_expires_at).getTime() : Date.now();
  const base = d > 0 ? Math.max(cur, Date.now()) : cur;
  const next = new Date(base + d * 86_400_000).toISOString();
  const u = await supabaseAdmin.from("tenants").update({ plan_expires_at: next, updated_at: new Date().toISOString() }).eq("id", storeId);
  if (u.error) return { ok: false as const, reason: "Could not save." };
  await supabaseAdmin.from("audit_log").insert({ tenant_id: storeId, actor_user_id: String(actor.id ?? ""), actor_username: actor.username, action: "sub.add_days", target: `${d > 0 ? "+" : ""}${d}d -> ${next}` });
  clearTenantCache();
  return { ok: true as const, expiresAt: next };
}
