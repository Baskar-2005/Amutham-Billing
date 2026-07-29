import { Router } from "express";
import { db, purchasesTable, suppliersTable, productsTable } from "@workspace/db";
import { eq, like, and, SQL, sql, desc, inArray } from "drizzle-orm";
import { CreatePurchaseBody, UpdatePurchaseBody } from "@workspace/api-zod";

const router = Router();
let counter = 100;

function toPurchase(p: typeof purchasesTable.$inferSelect) {
  return {
    id: p.id, purchaseNumber: p.purchaseNumber,
    supplierId: p.supplierId, supplierName: p.supplierName,
    items: (p.items as any[]) ?? [],
    subtotal: parseFloat(p.subtotal), taxAmount: parseFloat(p.taxAmount),
    grandTotal: parseFloat(p.grandTotal),
    paymentStatus: p.paymentStatus as any, deliveryStatus: p.deliveryStatus as any,
    notes: p.notes ?? null, createdAt: p.createdAt.toISOString(),
  };
}

router.get("/purchases", async (req, res): Promise<void> => {
  const { search, supplierId, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(purchasesTable.purchaseNumber, `%${search}%`));
  if (supplierId) conditions.push(eq(purchasesTable.supplierId, parseInt(supplierId, 10)));
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, parseInt(limit, 10));
  const offset = (pageNum - 1) * limitNum;
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const purchases = await db.select().from(purchasesTable).where(whereClause).orderBy(desc(purchasesTable.createdAt)).limit(limitNum).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(purchasesTable).where(whereClause);
  res.json({ purchases: purchases.map(toPurchase), total: count, page: pageNum, limit: limitNum });
});

router.post("/purchases", async (req, res): Promise<void> => {
  const parsed = CreatePurchaseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [supplier] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, d.supplierId));
  if (!supplier) { res.status(404).json({ error: "Supplier not found" }); return; }
  const purchaseNumber = `PO-${Date.now()}-${++counter}`;
  let subtotal = 0; let taxAmount = 0;
  const productIds = d.items.map(i => i.productId);
  const productRows = productIds.length > 0
    ? await db.select({ id: productsTable.id, name: productsTable.name })
        .from(productsTable).where(inArray(productsTable.id, productIds))
    : [];
  const nameMap = new Map(productRows.map(p => [p.id, p.name]));
  const items = d.items.map(item => {
    const amount = item.quantity * item.unitCost;
    const tax = amount * (item.gstPercent ?? 18) / 100;
    subtotal += amount; taxAmount += tax;
    return { productId: item.productId, productName: nameMap.get(item.productId) ?? `Product ${item.productId}`, quantity: item.quantity, unitCost: item.unitCost, gstPercent: item.gstPercent ?? 18, amount };
  });
  const grandTotal = subtotal + taxAmount;
  const [purchase] = await db.insert(purchasesTable).values({
    purchaseNumber, supplierId: d.supplierId, supplierName: supplier.name,
    items, subtotal: String(subtotal), taxAmount: String(taxAmount), grandTotal: String(grandTotal),
    notes: d.notes ?? undefined,
  }).returning();
  // Update stock for received items
  for (const item of d.items) {
    await db.execute(sql`UPDATE products SET stock = stock + ${item.quantity} WHERE id = ${item.productId}`);
  }
  res.status(201).json(toPurchase(purchase!));
});

router.get("/purchases/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [p] = await db.select().from(purchasesTable).where(eq(purchasesTable.id, id));
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toPurchase(p));
});

router.patch("/purchases/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const parsed = UpdatePurchaseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof purchasesTable.$inferInsert> = {};
  if (d.paymentStatus !== undefined) updates.paymentStatus = d.paymentStatus;
  if (d.deliveryStatus !== undefined) updates.deliveryStatus = d.deliveryStatus;
  if (d.notes !== undefined) updates.notes = d.notes;
  const [updated] = await db.update(purchasesTable).set(updates).where(eq(purchasesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toPurchase(updated));
});

export default router;
