import { Router } from "express";
import { db, billsTable, productsTable, customersTable } from "@workspace/db";
import { eq, like, and, SQL, sql, desc, gte, lte, or, inArray } from "drizzle-orm";
import { CreateBillBody, UpdateBillBody } from "@workspace/api-zod";

const router = Router();

let billCounter = 1000;

function toBill(b: typeof billsTable.$inferSelect) {
  return {
    id: b.id, billNumber: b.billNumber, customerId: b.customerId ?? null,
    customerName: b.customerName ?? null, customerPhone: b.customerPhone ?? null,
    items: (b.items as any[]) ?? [],
    subtotal: parseFloat(b.subtotal), discountAmount: parseFloat(b.discountAmount),
    taxAmount: parseFloat(b.taxAmount), grandTotal: parseFloat(b.grandTotal),
    paymentMode: b.paymentMode as any, status: b.status as any,
    notes: b.notes ?? null, createdAt: b.createdAt.toISOString(),
  };
}

router.get("/bills/stats", async (_req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [todayBills] = await db.select({ count: sql<number>`cast(count(*) as int)`, sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, todayStart), eq(billsTable.status, "paid")));
  const [weekBills] = await db.select({ sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, weekStart), eq(billsTable.status, "paid")));
  const [monthBills] = await db.select({ sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, monthStart), eq(billsTable.status, "paid")));
  const [pendingBills] = await db.select({ count: sql<number>`cast(count(*) as int)`, sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(eq(billsTable.status, "pending"));
  res.json({
    todayCount: todayBills?.count ?? 0, todayRevenue: todayBills?.sum ?? 0,
    weekRevenue: weekBills?.sum ?? 0, monthRevenue: monthBills?.sum ?? 0,
    pendingCount: pendingBills?.count ?? 0, pendingAmount: pendingBills?.sum ?? 0,
  });
});

router.get("/bills", async (req, res): Promise<void> => {
  const { search, status, customerId, dateFrom, dateTo, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(billsTable.billNumber, `%${search}%`));
  if (status) conditions.push(eq(billsTable.status, status));
  if (customerId) conditions.push(eq(billsTable.customerId, parseInt(customerId, 10)));
  if (dateFrom) conditions.push(gte(billsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(billsTable.createdAt, new Date(dateTo)));
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, parseInt(limit, 10));
  const offset = (pageNum - 1) * limitNum;
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const bills = await db.select().from(billsTable).where(whereClause).orderBy(desc(billsTable.createdAt)).limit(limitNum).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(billsTable).where(whereClause);
  res.json({ bills: bills.map(toBill), total: count, page: pageNum, limit: limitNum });
});

router.post("/bills", async (req, res): Promise<void> => {
  const parsed = CreateBillBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const billNumber = `INV-${Date.now()}-${++billCounter}`;
  let subtotal = 0;
  let taxAmount = 0;
  // Fetch real product names in one query
  const productIds = d.items.map(i => i.productId);
  const productRows = await db.select({ id: productsTable.id, name: productsTable.name })
    .from(productsTable)
    .where(inArray(productsTable.id, productIds));
  const productNameMap = new Map(productRows.map(p => [p.id, p.name]));

  const items = d.items.map(item => {
    const amount = item.quantity * item.unitPrice * (1 - (item.discount ?? 0) / 100);
    const tax = amount * (item.gstPercent ?? 18) / 100;
    subtotal += amount;
    taxAmount += tax;
    return {
      productId: item.productId,
      productName: productNameMap.get(item.productId) ?? `Product ${item.productId}`,
      quantity: item.quantity, unitPrice: item.unitPrice,
      discount: item.discount ?? 0, gstPercent: item.gstPercent ?? 18, amount,
    };
  });
  const discountAmount = d.discountAmount ?? 0;
  const grandTotal = subtotal + taxAmount - discountAmount;
  // Auto-create or link a customer record when a phone is given without an existing customerId
  let resolvedCustomerId = d.customerId ?? undefined;
  if (!resolvedCustomerId && d.customerPhone) {
    const [existing] = await db.select({ id: customersTable.id })
      .from(customersTable)
      .where(or(
        eq(customersTable.phone, d.customerPhone),
        ...(d.customerName ? [eq(customersTable.name, d.customerName)] : []),
      ));
    if (existing) {
      resolvedCustomerId = existing.id;
    } else if (d.customerName && d.customerName !== "Walk-in Customer") {
      const [created] = await db.insert(customersTable)
        .values({ name: d.customerName, phone: d.customerPhone })
        .returning({ id: customersTable.id });
      resolvedCustomerId = created?.id;
    }
  }

  const [bill] = await db.insert(billsTable).values({
    billNumber, customerId: resolvedCustomerId,
    customerName: d.customerName ?? undefined,
    customerPhone: d.customerPhone ?? undefined,
    items, subtotal: String(subtotal), discountAmount: String(discountAmount),
    taxAmount: String(taxAmount), grandTotal: String(grandTotal),
    paymentMode: d.paymentMode, status: "paid", notes: d.notes ?? undefined,
  }).returning();
  // Update stock for each item
  for (const item of d.items) {
    await db.execute(sql`UPDATE products SET stock = stock - ${item.quantity} WHERE id = ${item.productId}`);
  }
  res.status(201).json(toBill(bill!));
});

router.get("/bills/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [b] = await db.select().from(billsTable).where(eq(billsTable.id, id));
  if (!b) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toBill(b));
});

router.patch("/bills/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const parsed = UpdateBillBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof billsTable.$inferInsert> = {};
  if (d.status !== undefined) updates.status = d.status;
  if (d.paymentMode !== undefined) updates.paymentMode = d.paymentMode;
  if (d.notes !== undefined) updates.notes = d.notes;
  const [updated] = await db.update(billsTable).set(updates).where(eq(billsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toBill(updated));
});

router.delete("/bills/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  await db.delete(billsTable).where(eq(billsTable.id, id));
  res.json({ message: "Deleted" });
});

export default router;
