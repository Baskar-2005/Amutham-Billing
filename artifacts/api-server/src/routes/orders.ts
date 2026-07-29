import { Router } from "express";
import { db, ordersTable } from "@workspace/db";
import { eq, like, and, SQL, sql, desc } from "drizzle-orm";
import { CreateOrderBody, UpdateOrderBody } from "@workspace/api-zod";

const router = Router();
let counter = 200;

function toOrder(o: typeof ordersTable.$inferSelect) {
  return {
    id: o.id, orderNumber: o.orderNumber, customerId: o.customerId ?? null,
    customerName: o.customerName, customerPhone: o.customerPhone,
    type: o.type as any, items: (o.items as any[]) ?? [],
    grandTotal: parseFloat(o.grandTotal), status: o.status as any,
    notes: o.notes ?? null, createdAt: o.createdAt.toISOString(),
  };
}

router.get("/orders", async (req, res): Promise<void> => {
  const { search, status, type, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(ordersTable.orderNumber, `%${search}%`));
  if (status) conditions.push(eq(ordersTable.status, status));
  if (type) conditions.push(eq(ordersTable.type, type));
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, parseInt(limit, 10));
  const offset = (pageNum - 1) * limitNum;
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const orders = await db.select().from(ordersTable).where(whereClause).orderBy(desc(ordersTable.createdAt)).limit(limitNum).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(ordersTable).where(whereClause);
  res.json({ orders: orders.map(toOrder), total: count, page: pageNum, limit: limitNum });
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const orderNumber = `ORD-${Date.now()}-${++counter}`;
  const items = d.items.map(item => ({
    productId: item.productId, productName: `Product ${item.productId}`,
    quantity: item.quantity, unitPrice: item.unitPrice, amount: item.quantity * item.unitPrice,
  }));
  const grandTotal = items.reduce((s, i) => s + i.amount, 0);
  const [order] = await db.insert(ordersTable).values({
    orderNumber, customerId: d.customerId ?? undefined,
    customerName: d.customerName, customerPhone: d.customerPhone,
    type: d.type, items, grandTotal: String(grandTotal),
    notes: d.notes ?? undefined,
  }).returning();
  res.status(201).json(toOrder(order!));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [o] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!o) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toOrder(o));
});

router.patch("/orders/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const parsed = UpdateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof ordersTable.$inferInsert> = {};
  if (d.status !== undefined) updates.status = d.status;
  if (d.notes !== undefined) updates.notes = d.notes;
  const [updated] = await db.update(ordersTable).set(updates).where(eq(ordersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toOrder(updated));
});

export default router;
