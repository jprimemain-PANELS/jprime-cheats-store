import { describe, it, expect } from "vitest";
import { cleanRoot } from "@/lib/store-options";
describe("co-admin own domain for reseller websites", () => {
  it("accepts a plain domain only", () => {
    expect(cleanRoot("VipDealer.store")).toBe("vipdealer.store");
    expect(cleanRoot("*.vipdealer.store")).toBe("vipdealer.store");
    expect(cleanRoot("https://vipdealer.store")).toBe("");
    expect(cleanRoot("vipdealer.store/x")).toBe("");
    expect(cleanRoot("")).toBe("");
    expect(cleanRoot("nodot")).toBe("");
  });
});
