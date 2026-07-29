import { Router } from "express";
import { db, customersTable, billsTable } from "@workspace/db";
import { eq, like, and, or, SQL, sql, desc } from "drizzle-orm";
import { CreateCustomerBody, UpdateCustomerBody } from "@workspace/api-zod";

const router = Router();

function toCustomer(c: typeof customersTable.$inferSelect, totalPurchases = 0, totalBills = 0) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email ?? null,
    gstNumber: c.gstNumber ?? null,
    address: c.address ?? null,
    outstandingAmount: parseFloat(c.outstandingAmount),
    loyaltyPoints: c.loyaltyPoints,
    totalPurchases,
    totalBills,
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
  const customers = await db.select().from(customersTable).where(whereClause).limit(limitNum).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(customersTable).where(whereClause);
  const result = await Promise.all(customers.map(async (c) => {
    const bills = await db.select({ grandTotal: billsTable.grandTotal }).from(billsTable).where(eq(billsTable.customerId, c.id));
    return toCustomer(c, bills.reduce((s, b) => s + parseFloat(b.grandTotal), 0), bills.length);
  }));
  res.json({ customers: result, total: count, page: pageNum, limit: limitNum });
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
  res.status(201).json(toCustomer(customer!));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [c] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!c) { res.status(404).json({ error: "Not found" }); return; }
  const bills = await db.select({ grandTotal: billsTable.grandTotal }).from(billsTable).where(eq(billsTable.customerId, id));
  res.json(toCustomer(c, bills.reduce((s, b) => s + parseFloat(b.grandTotal), 0), bills.length));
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
  if (d.outstandingAmount !== undefined) updates.outstandingAmount = String(d.outstandingAmount);
  if (d.loyaltyPoints !== undefined) updates.loyaltyPoints = d.loyaltyPoints;
  const [updated] = await db.update(customersTable).set(updates).where(eq(customersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toCustomer(updated));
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
