import { Router } from "express";
import { db, suppliersTable, purchasesTable } from "@workspace/db";
import { eq, like, and, SQL, sql } from "drizzle-orm";
import { CreateSupplierBody, UpdateSupplierBody } from "@workspace/api-zod";

const router = Router();

/** Compute live totals for a single supplier from the purchases table */
async function getSupplierStats(supplierId: number) {
  const [row] = await db
    .select({
      totalPurchases: sql<string>`coalesce(sum(${purchasesTable.grandTotal}), 0)`,
      outstandingPayment: sql<string>`coalesce(sum(case when ${purchasesTable.paymentStatus} != 'paid' then ${purchasesTable.grandTotal} else 0 end), 0)`,
    })
    .from(purchasesTable)
    .where(eq(purchasesTable.supplierId, supplierId));
  return {
    totalPurchases: parseFloat(row?.totalPurchases ?? "0"),
    outstandingPayment: parseFloat(row?.outstandingPayment ?? "0"),
  };
}

/** Batch-compute stats for all suppliers in one query */
async function getAllSupplierStats(): Promise<Map<number, { totalPurchases: number; outstandingPayment: number }>> {
  const rows = await db
    .select({
      supplierId: purchasesTable.supplierId,
      totalPurchases: sql<string>`coalesce(sum(${purchasesTable.grandTotal}), 0)`,
      outstandingPayment: sql<string>`coalesce(sum(case when ${purchasesTable.paymentStatus} != 'paid' then ${purchasesTable.grandTotal} else 0 end), 0)`,
    })
    .from(purchasesTable)
    .groupBy(purchasesTable.supplierId);
  const map = new Map<number, { totalPurchases: number; outstandingPayment: number }>();
  for (const r of rows) {
    map.set(r.supplierId, {
      totalPurchases: parseFloat(r.totalPurchases),
      outstandingPayment: parseFloat(r.outstandingPayment),
    });
  }
  return map;
}

function toSupplier(
  s: typeof suppliersTable.$inferSelect,
  stats: { totalPurchases: number; outstandingPayment: number },
) {
  return {
    id: s.id,
    name: s.name,
    contactPerson: s.contactPerson ?? null,
    phone: s.phone,
    email: s.email ?? null,
    gstNumber: s.gstNumber ?? null,
    address: s.address ?? null,
    outstandingPayment: stats.outstandingPayment,
    totalPurchases: stats.totalPurchases,
    rating: parseFloat(s.rating),
    createdAt: s.createdAt.toISOString(),
  };
}

router.get("/suppliers", async (req, res): Promise<void> => {
  const { search } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (search) conditions.push(like(suppliersTable.name, `%${search}%`));
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [suppliers, statsMap] = await Promise.all([
    db.select().from(suppliersTable).where(whereClause),
    getAllSupplierStats(),
  ]);
  res.json(
    suppliers.map((s) =>
      toSupplier(s, statsMap.get(s.id) ?? { totalPurchases: 0, outstandingPayment: 0 }),
    ),
  );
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
  res.status(201).json(toSupplier(supplier!, { totalPurchases: 0, outstandingPayment: 0 }));
});

router.get("/suppliers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [[s], stats] = await Promise.all([
    db.select().from(suppliersTable).where(eq(suppliersTable.id, id)),
    getSupplierStats(id),
  ]);
  if (!s) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toSupplier(s, stats));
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
  if (d.rating !== undefined) updates.rating = String(d.rating);
  const [[updated], stats] = await Promise.all([
    db.update(suppliersTable).set(updates).where(eq(suppliersTable.id, id)).returning(),
    getSupplierStats(id),
  ]);
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toSupplier(updated, stats));
});

router.delete("/suppliers/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  await db.delete(suppliersTable).where(eq(suppliersTable.id, id));
  res.json({ message: "Deleted" });
});

export default router;
