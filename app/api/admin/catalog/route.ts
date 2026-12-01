import { NextRequest, NextResponse } from "next/server";
import { guardStoreTiers } from "@/lib/api-system";
import { tdb } from "@/lib/tenant-db";
import { requireTenantAdmin } from "@/lib/auth";
import { cleanProductId, cleanProductText } from "@/lib/text-clean";
import { jprimeAccess, stockSourceOf } from "@/lib/api-system";
import { OWNER_TENANT_ID } from "@/lib/tenant";
import { sortRows } from "@/lib/product-order";

export const dynamic = "force-dynamic";


/**
 * GET /api/admin/catalog
 * Admin-only raw catalog access.
 * Supplier fields are allowed here because this endpoint is admin-only.
 */
export async function GET(request: NextRequest) {
  const auth = await requireTenantAdmin(request);

  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { data, error } = await tdb(auth.tenant.id)
      .from("products_catalog")
      .select("id, product_id, name, data, created_at, updated_at")
      .order("id", { ascending: true });

    if (error) {
      console.error("ADMIN CATALOG GET ERROR:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      products: sortRows((data || []) as any[]),
    });
  } catch (error: any) {
    console.error("ADMIN CATALOG GET EXCEPTION:", error);

    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to load catalog",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/catalog
 * Creates or updates one catalog product.
 */
export async function POST(request: NextRequest) {
  const auth = await requireTenantAdmin(request);

  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const product = body?.product;

    if (!product || typeof product !== "object") {
      return NextResponse.json(
        {
          success: false,
          error: "Missing product",
        },
        { status: 400 }
      );
    }

    // A co-admin store may sell: its own LOCAL stock, JPRIME API stock (if the owner enabled it), or a seller
    // it was APPROVED for on the API SYSTEM page. Never trust the browser: enforce it here as well as in the form.
    if (auth.tenant.kind !== "owner") {
      const guard = await guardStoreTiers(auth.tenant.id, product as any);
      if (!guard.ok) return NextResponse.json({ success: false, error: guard.error }, { status: 400 });
    }

    let productId = String(product.id || "").trim();
    let productName = String(product.name || "").trim();

    // Product id / name / duration are matching KEYS (prices, stock, orders). Fancy-font text breaks them, so
    // NEW products (and everything in a co-admin store) are cleaned to plain text. An EXISTING product of the
    // owner store is saved exactly as before, so nothing already working can change.
    const existing = productId
      ? await tdb(auth.tenant.id).from("products_catalog").select("id, data").eq("product_id", productId).maybeSingle()
      : { data: null as any };
    if (auth.tenant.kind !== "owner" || !existing.data) {
      productId = cleanProductId(productId);
      productName = cleanProductText(productName);
      if (!productId) return NextResponse.json({ success: false, error: "Product ID must use plain letters, numbers and hyphens." }, { status: 400 });
      (product as any).id = productId;
      (product as any).name = productName;
      if (Array.isArray((product as any).prices)) {
        for (const t of (product as any).prices) if (t && typeof t.duration === "string") t.duration = cleanProductText(t.duration);
      }
    }

    // Keep the arranged position: the editor form does not carry it.
    const keptOrder = Number((existing.data as any)?.data?.sortOrder);
    if (Number.isFinite(keptOrder)) (product as any).sortOrder = keptOrder;
    else delete (product as any).sortOrder;
    // ...and the Hide switch (it is changed only from the list button)
    if ((existing.data as any)?.data?.hidden === true) (product as any).hidden = true;
    else delete (product as any).hidden;

    // The Guild Glory service: the owner store, or a co-admin store allowed to use JPRIME API stock (it runs on the owner's seller account).
    // Guild Glory LAUNCH (Admin Shops seller): main (owner) store only.
    if ((product as any).kind === "glory") { if (auth.tenant.kind !== "owner") delete (product as any).kind; }
    else if ((product as any).kind !== "guild") delete (product as any).kind;
    else if ((product as any).kind === "guild" && auth.tenant.kind !== "owner" && (!(await jprimeAccess(auth.tenant.id)).allowed || (await stockSourceOf(auth.tenant.id)) !== OWNER_TENANT_ID)) delete (product as any).kind;

    if (!productId || !productName) {
      return NextResponse.json(
        {
          success: false,
          error: "Product id and name are required",
        },
        { status: 400 }
      );
    }

    const { data, error } = await tdb(auth.tenant.id)
      .from("products_catalog")
      .upsert(
        {
          product_id: productId,
          name: productName,
          data: product,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "tenant_id,product_id",
        }
      )
      .select("id, product_id, name, data, created_at, updated_at")
      .single();

    if (error) {
      console.error("ADMIN CATALOG SAVE ERROR:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      product: data,
    });
  } catch (error: any) {
    console.error("ADMIN CATALOG SAVE EXCEPTION:", error);

    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to save product",
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/catalog
 */
export async function DELETE(request: NextRequest) {
  const auth = await requireTenantAdmin(request);

  if (!auth.ok) {
    return auth.response;
  }

  try {
    const body = await request.json();
    const productId = String(body?.product_id || "").trim();

    if (!productId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing product_id",
        },
        { status: 400 }
      );
    }

    const { error } = await tdb(auth.tenant.id)
      .from("products_catalog")
      .delete()
      .eq("product_id", productId);

    if (error) {
      console.error("ADMIN CATALOG DELETE ERROR:", error);

      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error: any) {
    console.error("ADMIN CATALOG DELETE EXCEPTION:", error);

    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to delete product",
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/catalog  { order: ["product-id", ...] }
 * Saves the arranged product order (one query). Customers and every admin list follow it.
 */
export async function PUT(request: NextRequest) {
  const auth = await requireTenantAdmin(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json().catch(() => ({}));
    // Hide / show one product on the store home page
    if (typeof body?.hide?.id === "string") {
      const db1 = tdb(auth.tenant.id);
      const one = await db1.from("products_catalog").select("product_id, name, data").eq("product_id", body.hide.id).maybeSingle();
      if (!one.data) return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 });
      const row: any = one.data;
      const data = { ...(row.data || {}) };
      if (body.hide.hidden === true) data.hidden = true; else delete data.hidden;
      const w = await db1.from("products_catalog").upsert({ product_id: row.product_id, name: row.name, data }, { onConflict: "tenant_id,product_id" });
      if (w.error) return NextResponse.json({ success: false, error: w.error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }
    const order: string[] = Array.isArray(body?.order) ? body.order.map((x: unknown) => String(x)).slice(0, 2000) : [];
    if (!order.length) return NextResponse.json({ success: false, error: "Missing order" }, { status: 400 });
    const db = tdb(auth.tenant.id);
    const { data, error } = await db.from("products_catalog").select("product_id, name, data");
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    const pos = new Map(order.map((id, i) => [id, i]));
    let next = order.length;
    const rows = ((data || []) as any[]).map((r) => ({
      product_id: r.product_id,
      name: r.name,
      data: { ...(r.data || {}), sortOrder: pos.has(String(r.product_id)) ? pos.get(String(r.product_id)) : next++ },
    }));
    const up = await db.from("products_catalog").upsert(rows, { onConflict: "tenant_id,product_id" });
    if (up.error) return NextResponse.json({ success: false, error: up.error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("ADMIN CATALOG ORDER EXCEPTION:", error);
    return NextResponse.json({ success: false, error: "Could not save the order" }, { status: 500 });
  }
}
