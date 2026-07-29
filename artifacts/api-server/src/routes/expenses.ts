import { Router } from "express";
import { db, expensesTable } from "@workspace/db";
import { eq, and, SQL, gte, lte } from "drizzle-orm";
import { CreateExpenseBody } from "@workspace/api-zod";

const router = Router();

function toExpense(e: typeof expensesTable.$inferSelect) {
  return {
    id: e.id, category: e.category, description: e.description,
    amount: parseFloat(e.amount), date: e.date, createdAt: e.createdAt.toISOString(),
  };
}

router.get("/expenses", async (req, res): Promise<void> => {
  const { category, dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions: SQL[] = [];
  if (category) conditions.push(eq(expensesTable.category, category));
  if (dateFrom) conditions.push(gte(expensesTable.date, dateFrom));
  if (dateTo) conditions.push(lte(expensesTable.date, dateTo));
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const expenses = await db.select().from(expensesTable).where(whereClause);
  res.json(expenses.map(toExpense));
});

router.post("/expenses", async (req, res): Promise<void> => {
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [expense] = await db.insert(expensesTable).values({
    category: d.category, description: d.description,
    amount: String(d.amount), date: d.date,
  }).returning();
  res.status(201).json(toExpense(expense!));
});

router.delete("/expenses/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  await db.delete(expensesTable).where(eq(expensesTable.id, id));
  res.json({ message: "Deleted" });
});

export default router;
