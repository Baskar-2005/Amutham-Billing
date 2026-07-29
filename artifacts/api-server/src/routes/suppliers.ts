import { Router } from "express";
import { db, suppliersTable } from "@workspace/db";
import { eq, like, and, SQL, sql } from "drizzle-orm";
import { CreateSupplierBody, UpdateSupplierBody } from "@workspace/api-zod";

const router = Router();

function toSupplier(s: typeof suppliersTable.$inferSelect) {
  return {
    id: s.id, name: s.name, contactPerson: s.contactPerson ?? null,
    phone: s.phone, email: s.email ?? null, gstNumber: s.gstNumber ?? null,
    address: s.address ?? null, outstandingPayment: parseFloat(s.outstandingPayment),
    totalPurchases: parseFloat(s.totalPurchases), rating: parseFloat(s.rating),
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/suppliers", async (req, res): Promise<void> => {
  const { search } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(suppliersTable.name, `%${search}%`));
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const suppliers = await db.select().from(suppliersTable).where(whereClause);
  res.json(suppliers.map(toSupplier));
});

router.post("/suppliers", async (req, res): Promise<void> => {
  const parsed = CreateSupplierBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [supplier] = await db.insert(suppliersTable).values({
    name: d.name, contactPerson: d.contactPerson ?? undefined,
    phone: d.phone, email: d.email ?? undefined,
    gstNumber: d.gstNumber ?? undefined, address: d.address ?? undefined,
  }).returning();
  res.status(201).json(toSupplier(supplier!));
});

router.get("/suppliers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [s] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, id));
  if (!s) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toSupplier(s));
});

router.patch("/suppliers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const parsed = UpdateSupplierBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof suppliersTable.$inferInsert> = {};
  if (d.name !== undefined) updates.name = d.name;
  if (d.contactPerson !== undefined) updates.contactPerson = d.contactPerson;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.email !== undefined) updates.email = d.email;
  if (d.gstNumber !== undefined) updates.gstNumber = d.gstNumber;
  if (d.address !== undefined) updates.address = d.address;
  if (d.outstandingPayment !== undefined) updates.outstandingPayment = String(d.outstandingPayment);
  if (d.rating !== undefined) updates.rating = String(d.rating);
  const [updated] = await db.update(suppliersTable).set(updates).where(eq(suppliersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toSupplier(updated));
});

router.delete("/suppliers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  await db.delete(suppliersTable).where(eq(suppliersTable.id, id));
  res.json({ message: "Deleted" });
});

export default router;
