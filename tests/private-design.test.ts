import { describe, it, expect } from "vitest";
import { DESIGNS, OWNER_DESIGNS, isPrivateDesign } from "@/lib/store-designs";
import { setStoreDesign } from "@/lib/store-options";
import { designCss } from "@/components/designs/design-css";

describe("private design stays on the owner's main website", () => {
  it("is not in the list a store can pick", () => {
    expect(DESIGNS.some((d) => (d.id as string) === "bloom")).toBe(false);
    expect(OWNER_DESIGNS.some((d) => d.id === "bloom")).toBe(true);
    expect(isPrivateDesign("bloom")).toBe(true);
    expect(isPrivateDesign("midnight")).toBe(false);
  });
  it("cannot be saved for another store (also blocks copying it to a sub-store)", async () => {
    expect((await setStoreDesign("11111111-1111-4111-8111-111111111111", "bloom")).ok).toBe(false);
  });
  it("has its own site-wide css", () => {
    expect(designCss("bloom", null)).toContain('html[data-design="bloom"]');
  });
});
