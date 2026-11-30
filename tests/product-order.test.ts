import { describe, expect, it } from "vitest";
import { sortRows } from "@/lib/product-order";

describe("product order", () => {
  it("arranged products first, the rest keep their old order", () => {
    const rows = [{ data: { id: "a" } }, { data: { id: "b", sortOrder: 1 } }, { data: { id: "c", sortOrder: 0 } }, { data: { id: "d" } }];
    expect(sortRows(rows).map((r) => r.data.id)).toEqual(["c", "b", "a", "d"]);
  });
  it("no sortOrder anywhere = unchanged", () => {
    const rows = [{ data: { id: "x" } }, { data: { id: "y" } }];
    expect(sortRows(rows).map((r) => r.data.id)).toEqual(["x", "y"]);
  });
});
