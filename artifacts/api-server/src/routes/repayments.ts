import { Router } from "express";
import { db, repaymentsTable, customersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

const VALID_MODES = ["cash", "upi", "card"] as const;

function toRepayment(r: typeof repaymentsTable.$inferSelect) {
  return {
    id: r.id,
    customerId: r.customerId,
    amount: parseFloat(r.amount),
    paymentMode: r.paymentMode,
    notes: r.notes ?? null,
    createdAt: r.createdAt.toISOString(),
  };
}

/** POST /customers/:id/repayments — record a credit repayment */
router.post("/customers/:id/repayments", async (req, res): Promise<void> => {
  const customerId = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);

  const [customer] = await db.select({ id: customersTable.id }).from(customersTable).where(eq(customersTable.id, customerId));
  if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }

  const { amount, paymentMode = "cash", notes } = req.body as { amount: unknown; paymentMode: unknown; notes: unknown };
  if (typeof amount !== "number" || amount <= 0) {
    res.status(400).json({ error: "amount must be a positive number" }); return;
  }
  if (!VALID_MODES.includes(paymentMode as typeof VALID_MODES[number])) {
    res.status(400).json({ error: "paymentMode must be cash, upi, or card" }); return;
  }

  const [repayment] = await db.insert(repaymentsTable).values({
    customerId,
    amount: String(amount),
    paymentMode: paymentMode as string,
    notes: typeof notes === "string" && notes.trim() ? notes.trim() : null,
  }).returning();

  res.status(201).json(toRepayment(repayment!));
});

/** GET /customers/:id/repayments — list repayments for a customer */
router.get("/customers/:id/repayments", async (req, res): Promise<void> => {
  const customerId = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const repayments = await db
    .select()
    .from(repaymentsTable)
    .where(eq(repaymentsTable.customerId, customerId))
    .orderBy(desc(repaymentsTable.createdAt));
  res.json(repayments.map(toRepayment));
});

export default router;
