import { describe, it, expect } from "vitest";
import { buildUserLedger } from "@/lib/user-ledger";

const tx = (id: number, type: string, amount: number, after: number, desc: string, created_at?: string) =>
  ({ id, type, amount, balance_after: after, description: desc, created_at });

describe("undated wallet rows are placed between the purchases they belong to", () => {
  it("puts a top-up with no time between the two dated purchases it bridges", () => {
    const transactions = [
      tx(1, "purchase", 98, 505, "Purchase: X REG (12 hours)", "2026-11-04T06:00:00Z"),
      tx(2, "deposit", 100, 603, "Top-up"), // no time, 505 -> 603? no: it is BEFORE the 98 purchase
      tx(3, "credit", 200, 705, "Admin credit"), // no time: 505 -> 705
      tx(4, "purchase", 18, 687, "Purchase: PHANTOM (1 Hour)", "2026-11-18T06:00:00Z"),
    ];
    const { entries } = buildUserLedger(transactions as any, [] as any);
    const order = entries.map((e) => e.id);
    // newest first: purchase 4, admin credit 3, purchase 1, top-up 2 (before the first dated row)
    expect(order.indexOf("t3")).toBeLessThan(order.indexOf("t1"));
    expect(order.indexOf("t3")).toBeGreaterThan(order.indexOf("t4"));
    expect(order.indexOf("t2")).toBeGreaterThan(order.indexOf("t1"));
    expect(entries.find((e) => e.id === "t3")!.estAt).toBeTruthy();
  });

  it("leaves a row at the bottom when it cannot be placed", () => {
    const transactions = [
      tx(1, "purchase", 10, 90, "Purchase: A (1 Hour)", "2026-11-04T06:00:00Z"),
      tx(2, "deposit", 5, 999, "Top-up"),
    ];
    const { entries } = buildUserLedger(transactions as any, [] as any);
    expect(entries[entries.length - 1].id).toBe("t2");
    expect(entries.find((e) => e.id === "t2")!.estAt).toBeUndefined();
  });
});
