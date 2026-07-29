import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, like, and, SQL, sql } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
} from "@workspace/api-zod";

const router = Router();

function toProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    mrp: parseFloat(p.mrp),
    sellingPrice: parseFloat(p.sellingPrice),
    gstPercent: parseFloat(p.gstPercent),
    barcode: p.barcode ?? null,
    stock: p.stock,
    minStock: p.minStock,
    unit: p.unit,
    imageUrl: p.imageUrl ?? null,
    status: p.status as "active" | "inactive" | "out_of_stock",
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/products/categories", async (_req, res): Promise<void> => {
  const rows = await db.selectDistinct({ category: productsTable.category }).from(productsTable);
  res.json(rows.map((r) => r.category));
});

router.get("/products", async (req, res): Promise<void> => {
  const { search, category, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(productsTable.name, `%${search}%`));
  if (category) conditions.push(eq(productsTable.category, category));
  if (status) conditions.push(eq(productsTable.status, status));

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const offset = (pageNum - 1) * limitNum;

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const products = await db.select().from(productsTable).where(whereClause).limit(limitNum).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(productsTable).where(whereClause);

  res.json({ products: products.map(toProduct), total: count, page: pageNum, limit: limitNum });
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const d = parsed.data;
  const [product] = await db.insert(productsTable).values({
    name: d.name,
    category: d.category,
    mrp: String(d.mrp),
    sellingPrice: String(d.sellingPrice),
    gstPercent: String(d.gstPercent),
    barcode: d.barcode ?? undefined,
    stock: d.stock ?? 0,
    minStock: d.minStock ?? 10,
    unit: d.unit ?? "box",
    imageUrl: d.imageUrl ?? undefined,
    status: d.status ?? "active",
  }).returning();
  res.status(201).json(toProduct(product!));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId!, 10);
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toProduct(product));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId!, 10);
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof productsTable.$inferInsert> = {};
  if (d.name !== undefined) updates.name = d.name;
  if (d.category !== undefined) updates.category = d.category;
  if (d.mrp !== undefined) updates.mrp = String(d.mrp);
  if (d.sellingPrice !== undefined) updates.sellingPrice = String(d.sellingPrice);
  if (d.gstPercent !== undefined) updates.gstPercent = String(d.gstPercent);
  if (d.barcode !== undefined) updates.barcode = d.barcode;
  if (d.stock !== undefined) updates.stock = d.stock;
  if (d.minStock !== undefined) updates.minStock = d.minStock;
  if (d.unit !== undefined) updates.unit = d.unit;
  if (d.imageUrl !== undefined) updates.imageUrl = d.imageUrl;
  if (d.status !== undefined) updates.status = d.status;
  const [updated] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toProduct(updated));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId!, 10);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.json({ message: "Deleted" });
});

export default router;
