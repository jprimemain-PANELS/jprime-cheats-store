import { OWNER_TENANT_ID } from "@/lib/tenant";
import { readSetting, writeSetting } from "@/lib/tenant-db";

/**
 * TEST SALES (owner only). A fake sale is sent to Telegram and shown in "Recent activity" for a while.
 * It is kept in ONE separate setting. It never touches stock, keys, purchase history, wallets,
 * reports or the real notifications.
 */
const KEY = "demo_activity";
const MAX = 10;
const KEEP_MS = 48 * 3600 * 1000;

export type DemoSale = { user: string; product: string; duration: string; at: string };

export async function loadDemoSales(): Promise<DemoSale[]> {
  const { data } = await readSetting(OWNER_TENANT_ID, KEY);
  const list = Array.isArray(data) ? data : Array.isArray(data?.list) ? data.list : [];
  const now = Date.now();
  return list
    .filter((x: any) => x && typeof x.user === "string" && typeof x.product === "string" && Number.isFinite(Date.parse(x.at)) && now - Date.parse(x.at) < KEEP_MS)
    .slice(0, MAX);
}

export async function addDemoSale(sale: Omit<DemoSale, "at">): Promise<void> {
  const list = await loadDemoSales();
  const next = [{ ...sale, at: new Date().toISOString() }, ...list].slice(0, MAX);
  await writeSetting(OWNER_TENANT_ID, KEY, { list: next });
}
