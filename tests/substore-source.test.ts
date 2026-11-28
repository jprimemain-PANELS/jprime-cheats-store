import { beforeEach, describe, expect, it, vi } from "vitest";
import { ctx } from "./helpers/env";

vi.mock("next/headers", async () => (await import("./helpers/env")).nextHeadersMock());
vi.mock("@/lib/supabase-admin", async () => await import("./helpers/fake-supabase"));
vi.mock("@/lib/telegram", () => ({ sendTelegramPurchase: async () => {} }));

import { tables, seed } from "./helpers/fake-supabase";
import { buildWorld, TENANT_B, TENANT_C } from "./helpers/world";
import { OWNER_TENANT_ID } from "@/lib/tenant";
import { jprimeCatalog, guardStoreTiers, stockSourceOf } from "@/lib/api-system";
import { releaseProduct } from "@/lib/release-product";

let calls: { url: string; headers: any; body: string }[] = [];
const wallet = (u: string, t: string) => Number((tables.wallets.find((w) => w.username === u && w.tenant_id === t) as any)?.balance ?? 0);

beforeEach(() => {
  buildWorld();
  vi.unstubAllEnvs();
  vi.stubEnv("RESELLER_API_KEY", "OWNER-S1-KEY"); vi.stubEnv("RESELLER_MASTER_KEY", "OWNER-MASTER");
  calls = [];
  vi.stubGlobal("fetch", async (url: any, init: any) => {
    calls.push({ url: String(url), headers: init?.headers ?? {}, body: String(init?.body ?? "") });
    return new Response(JSON.stringify({ status: "success", data: { key: "S1-KEY" } }), { status: 200 });
  });
  // TENANT_C = a reseller's website launched from co-admin TENANT_B
  const c = tables.tenants.find((x) => x.id === TENANT_C) as any;
  c.status = "active"; c.parent_tenant_id = TENANT_B; c.payer_username = "subpayer";
  tables.products_catalog = [];
  seed("products_catalog", [
    { tenant_id: OWNER_TENANT_ID, product_id: "owner-p", name: "Owner Product", data: { id: "owner-p", name: "Owner Product", status: "ONLINE", prices: [{ duration: "1 day", priceINR: "40", resellerPrice: "28", supplier: "SELLER1", seller1Pid: "P1", seller1Duration: "1" }] } },
    { tenant_id: TENANT_B, product_id: "coadmin-p", name: "Coadmin Product", data: { id: "coadmin-p", name: "Coadmin Product", status: "ONLINE", prices: [{ duration: "1 day", priceINR: "60", resellerPrice: "45", supplier: "SELLER1", seller1Pid: "P1", seller1Duration: "1" }] } },
    { tenant_id: TENANT_C, product_id: "coadmin-p", name: "Sub Item", data: { id: "coadmin-p", name: "Sub Item", prices: [{ duration: "1 Day", priceINR: "99", supplier: "JPRIME", jprimeProductId: "coadmin-p", jprimeDuration: "1 day" }] } },
  ]);
  tables.wallets = [];
  seed("wallets", [{ tenant_id: TENANT_B, username: "subpayer", balance: 100 }, { tenant_id: OWNER_TENANT_ID, username: "subpayer", balance: 500 }]);
  tables.users = tables.users.filter((u: any) => u.username !== "subpayer");
  seed("users", [{ id: "u-sub-b", tenant_id: TENANT_B, username: "subpayer", role: "reseller", password: "x" }]);
  tables.reseller_price_overrides = [];
  tables.tenant_api_connections = [{ tenant_id: TENANT_B, status: "approved", assigned_seller: "SELLER1", api_key: "COADMIN-KEY", master_key: null }];
});

describe("a reseller's website sells only its co-admin's stock", () => {
  it("the supplying store is the parent, never the owner", async () => {
    expect(await stockSourceOf(TENANT_C)).toBe(TENANT_B);
    expect(await stockSourceOf(TENANT_B)).toBe(OWNER_TENANT_ID);
  });

  it("the catalogue it can pick from is the co-admin's, not the owner's", async () => {
    const names = (await jprimeCatalog("subpayer", TENANT_B)).map((p: any) => p.name);
    expect(names).toEqual(["Coadmin Product"]);
  });

  it("a sale takes the wallet on the CO-ADMIN store and uses the CO-ADMIN's key, never the owner's", async () => {
    const r: any = await releaseProduct({ tenantId: TENANT_C, username: "cust", product_name: "Sub Item", duration: "1 Day" });
    expect(r).toMatchObject({ success: true });
    expect(wallet("subpayer", TENANT_B)).toBe(55);            // 100 - 45 (co-admin's reseller price)
    expect(wallet("subpayer", OWNER_TENANT_ID)).toBe(500);    // owner wallet untouched
    const all = JSON.stringify(calls);
    expect(all).toContain("COADMIN-KEY");
    expect(all).not.toContain("OWNER-S1-KEY");
  });

  it("without an approved key on the co-admin store nothing is bought and the credit comes back", async () => {
    tables.tenant_api_connections = [];
    const r: any = await releaseProduct({ tenantId: TENANT_C, username: "cust", product_name: "Sub Item", duration: "1 Day" });
    expect(r.success).toBe(false);
    expect(wallet("subpayer", TENANT_B)).toBe(100);
    expect(calls.length).toBe(0);
  });

  it("it cannot pick its own seller", async () => {
    const g = await guardStoreTiers(TENANT_C, { id: "x", prices: [{ duration: "1 day", supplier: "SELLER1", seller1Pid: "P1", seller1Duration: "1" }] });
    expect(g.ok).toBe(false);
  });
});
