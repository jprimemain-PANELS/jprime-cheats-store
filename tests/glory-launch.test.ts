import { describe, expect, it } from "vitest";
import { bindLaunches, isGuildNo, type LaunchRec } from "@/lib/glory-launch";

describe("glory launch", () => {
  it("validates guild ids", () => { expect(isGuildNo("123456789")).toBe(true); expect(isGuildNo("12a")).toBe(false); });
  it("pairs saved launches to seller launches by guild id, newest first, once", () => {
    const recs: LaunchRec[] = [
      { id: null, idem: "a", guild: "111111", region: "India", price: 5, at: "2026-12-01T10:00:00Z" },
      { id: null, idem: "b", guild: "111111", region: "India", price: 5, at: "2026-12-01T09:00:00Z" },
    ];
    const seller = [{ id: "12", state: "running", guild_id: "111111", refunded: false, detail: "" }, { id: "9", state: "done", guild_id: "111111", refunded: false, detail: "" }];
    expect(bindLaunches(recs, seller)).toBe(true);
    expect(recs.map((r) => r.id)).toEqual(["12", "9"]);
    expect(bindLaunches(recs, seller)).toBe(false);
  });
});
