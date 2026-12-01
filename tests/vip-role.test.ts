import { describe, expect, it } from "vitest";
import { isVipUser, round2, vipKey } from "@/lib/vip-role";

describe("vip role", () => {
  it("members and keys", () => {
    expect(isVipUser({ users: ["ali"], prices: {} }, " ali ")).toBe(true);
    expect(isVipUser({ users: ["ali"], prices: {} }, "bob")).toBe(false);
    expect(vipKey(" A ", " 1 day ")).toBe("A::1 day");
  });
  it("keeps 2 decimals", () => { expect(round2(5.5)).toBe(5.5); expect(round2(8.904)).toBe(8.9); expect(round2(65.5)).toBe(65.5); });
});
