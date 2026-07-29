import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, like, and, SQL } from "drizzle-orm";
import { AdjustStockBody } from "@workspace/api-zod";

const router = Router();

function toInventoryItem(p: typeof productsTable.$inferSelect) {
  const stockValue = parseFloat(p.sellingPrice) * p.stock;
  let status: "normal" | "low" | "critical" | "out_of_stock" = "normal";
  if (p.stock === 0) status = "out_of_stock";
  else if (p.stock <= p.minStock * 0.5) status = "critical";
  else if (p.stock <= p.minStock) status = "low";
  return {
    id: p.id, productId: p.id, productName: p.name, category: p.category,
    stock: p.stock, minStock: p.minStock, unit: p.unit,
    stockValue, status, lastUpdated: p.updatedAt.toISOString(),
  };
}

router.get("/inventory/stats", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable);
  const totalStockValue = products.reduce((s, p) => s + parseFloat(p.sellingPrice) * p.stock, 0);
  const lowStockCount = products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  const outOfStockCount = products.filter(p => p.stock === 0).length;
  res.json({
    totalProducts: products.length,
    totalStockValue,
    lowStockCount,
    outOfStockCount,
    fastMovingCount: Math.floor(products.length * 0.3),
    deadStockCount: Math.floor(products.length * 0.1),
  });
});

router.get("/inventory", async (req, res): Promise<void> => {
  const { search, category } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(productsTable.name, `%${search}%`));
  if (category) conditions.push(eq(productsTable.category, category));
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const products = await db.select().from(productsTable).where(whereClause);
  res.json(products.map(toInventoryItem));
});

router.post("/inventory/adjust", async (req, res): Promise<void> => {
  const parsed = AdjustStockBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { productId, adjustment } = parsed.data;
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  const newStock = Math.max(0, product.stock + adjustment);
  const [updated] = await db.update(productsTable).set({ stock: newStock }).where(eq(productsTable.id, productId)).returning();
  res.json(toInventoryItem(updated!));
});

export default router;
