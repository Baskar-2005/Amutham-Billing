import { Router } from "express";
import { db, customersTable, billsTable, repaymentsTable } from "@workspace/db";
import { eq, like, and, or, SQL, sql, desc } from "drizzle-orm";
import { CreateCustomerBody, UpdateCustomerBody } from "@workspace/api-zod";

const router = Router();

/** 1 loyalty point per ₹100 spent (rounded down) */
function calcLoyaltyPoints(totalSpent: number): number {
  return Math.floor(totalSpent / 100);
}

/** Live stats for one customer from bills minus repayments */
async function getCustomerStats(customerId: number) {
  const [[billRow], [repayRow]] = await Promise.all([
    db.select({
      totalPurchases: sql<string>`coalesce(sum(${billsTable.grandTotal}), 0)`,
      totalBills: sql<string>`cast(count(*) as int)`,
      creditTotal: sql<string>`coalesce(sum(case when ${billsTable.paymentMode} = 'credit' and ${billsTable.status} != 'cancelled' then ${billsTable.grandTotal} else 0 end), 0)`,
    }).from(billsTable).where(eq(billsTable.customerId, customerId)),
    db.select({
      totalRepaid: sql<string>`coalesce(sum(${repaymentsTable.amount}), 0)`,
    }).from(repaymentsTable).where(eq(repaymentsTable.customerId, customerId)),
  ]);
  const totalPurchases = parseFloat(billRow?.totalPurchases ?? "0");
  const outstanding = Math.max(0, parseFloat(billRow?.creditTotal ?? "0") - parseFloat(repayRow?.totalRepaid ?? "0"));
  return {
    totalPurchases,
    totalBills: Number(billRow?.totalBills ?? 0),
    outstandingAmount: outstanding,
    loyaltyPoints: calcLoyaltyPoints(totalPurchases),
  };
}

/** Batch stats for all customers in two queries */
async function getAllCustomerStats(): Promise<Map<number, { totalPurchases: number; totalBills: number; outstandingAmount: number; loyaltyPoints: number }>> {
  const [billRows, repayRows] = await Promise.all([
    db.select({
      customerId: billsTable.customerId,
      totalPurchases: sql<string>`coalesce(sum(${billsTable.grandTotal}), 0)`,
      totalBills: sql<string>`cast(count(*) as int)`,
      creditTotal: sql<string>`coalesce(sum(case when ${billsTable.paymentMode} = 'credit' and ${billsTable.status} != 'cancelled' then ${billsTable.grandTotal} else 0 end), 0)`,
    }).from(billsTable).where(sql`${billsTable.customerId} is not null`).groupBy(billsTable.customerId),
    db.select({
      customerId: repaymentsTable.customerId,
      totalRepaid: sql<string>`coalesce(sum(${repaymentsTable.amount}), 0)`,
    }).from(repaymentsTable).groupBy(repaymentsTable.customerId),
  ]);
  const repayMap = new Map<number, number>();
  for (const r of repayRows) repayMap.set(r.customerId, parseFloat(r.totalRepaid));

  const map = new Map<number, { totalPurchases: number; totalBills: number; outstandingAmount: number; loyaltyPoints: number }>();
  for (const r of billRows) {
    if (r.customerId === null) continue;
    const totalPurchases = parseFloat(r.totalPurchases);
    const outstanding = Math.max(0, parseFloat(r.creditTotal) - (repayMap.get(r.customerId) ?? 0));
    map.set(r.customerId, {
      totalPurchases,
      totalBills: Number(r.totalBills),
      outstandingAmount: outstanding,
      loyaltyPoints: calcLoyaltyPoints(totalPurchases),
    });
  }
  return map;
}

function toCustomer(
  c: typeof customersTable.$inferSelect,
  stats: { totalPurchases: number; totalBills: number; outstandingAmount: number; loyaltyPoints: number },
) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email ?? null,
    gstNumber: c.gstNumber ?? null,
    address: c.address ?? null,
    outstandingAmount: stats.outstandingAmount,
    loyaltyPoints: stats.loyaltyPoints,
    totalPurchases: stats.totalPurchases,
    totalBills: stats.totalBills,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/customers", async (req, res): Promise<void> => {
  const { search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(or(like(customersTable.name, `%${search}%`), like(customersTable.phone, `%${search}%`))!);
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, parseInt(limit, 10));
  const offset = (pageNum - 1) * limitNum;
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [customers, [{ count }], statsMap] = await Promise.all([
    db.select().from(customersTable).where(whereClause).limit(limitNum).offset(offset),
    db.select({ count: sql<number>`cast(count(*) as int)` }).from(customersTable).where(whereClause),
    getAllCustomerStats(),
  ]);
  res.json({
    customers: customers.map((c) =>
      toCustomer(c, statsMap.get(c.id) ?? { totalPurchases: 0, totalBills: 0, outstandingAmount: 0, loyaltyPoints: 0 }),
    ),
    total: count,
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/customers", async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [customer] = await db.insert(customersTable).values({
    name: d.name,
    phone: d.phone,
    email: d.email ?? undefined,
    gstNumber: d.gstNumber ?? undefined,
    address: d.address ?? undefined,
  }).returning();
  res.status(201).json(toCustomer(customer!, { totalPurchases: 0, totalBills: 0, outstandingAmount: 0, loyaltyPoints: 0 }));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [[c], stats] = await Promise.all([
    db.select().from(customersTable).where(eq(customersTable.id, id)),
    getCustomerStats(id),
  ]);
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toCustomer(c, stats));
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof customersTable.$inferInsert> = {};
  if (d.name !== undefined) updates.name = d.name;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.email !== undefined) updates.email = d.email;
  if (d.gstNumber !== undefined) updates.gstNumber = d.gstNumber;
  if (d.address !== undefined) updates.address = d.address;
  const [[updated], stats] = await Promise.all([
    db.update(customersTable).set(updates).where(eq(customersTable.id, id)).returning(),
    getCustomerStats(id),
  ]);
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toCustomer(updated, stats));
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  await db.delete(customersTable).where(eq(customersTable.id, id));
  res.json({ message: "Deleted" });
});

router.get("/customers/:id/bills", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const bills = await db.select().from(billsTable).where(eq(billsTable.customerId, id)).orderBy(desc(billsTable.createdAt));
  res.json(bills.map(b => ({
    id: b.id, billNumber: b.billNumber, customerId: b.customerId ?? null,
    customerName: b.customerName ?? null, customerPhone: b.customerPhone ?? null,
    items: b.items ?? [], subtotal: parseFloat(b.subtotal), discountAmount: parseFloat(b.discountAmount),
    taxAmount: parseFloat(b.taxAmount), grandTotal: parseFloat(b.grandTotal),
    paymentMode: b.paymentMode, status: b.status, notes: b.notes ?? null,
    createdAt: b.createdAt.toISOString(),
  })));
});

export default router;
