import { Router } from "express";
import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateEmployeeBody, UpdateEmployeeBody } from "@workspace/api-zod";
import { createHash } from "crypto";

const router = Router();

function hashPassword(p: string) {
  return createHash("sha256").update(p + "amutham_salt").digest("hex");
}

function toEmployee(e: typeof employeesTable.$inferSelect) {
  return {
    id: e.id, name: e.name, username: e.username,
    role: e.role as any, phone: e.phone ?? null, email: e.email ?? null,
    status: e.status as any, createdAt: e.createdAt.toISOString(),
  };
}

router.get("/employees", async (_req, res): Promise<void> => {
  const employees = await db.select().from(employeesTable);
  res.json(employees.map(toEmployee));
});

router.post("/employees", async (req, res): Promise<void> => {
  const parsed = CreateEmployeeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const [employee] = await db.insert(employeesTable).values({
    name: d.name, username: d.username,
    passwordHash: hashPassword(d.password),
    role: d.role, phone: d.phone ?? undefined, email: d.email ?? undefined,
  }).returning();
  res.status(201).json(toEmployee(employee!));
});

router.get("/employees/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const [e] = await db.select().from(employeesTable).where(eq(employeesTable.id, id));
  if (!e) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toEmployee(e));
});

router.patch("/employees/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  const parsed = UpdateEmployeeBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const updates: Partial<typeof employeesTable.$inferInsert> = {};
  if (d.name !== undefined) updates.name = d.name;
  if (d.role !== undefined) updates.role = d.role;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.email !== undefined) updates.email = d.email;
  if (d.status !== undefined) updates.status = d.status;
  const [updated] = await db.update(employeesTable).set(updates).where(eq(employeesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toEmployee(updated));
});

router.delete("/employees/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!, 10);
  await db.delete(employeesTable).where(eq(employeesTable.id, id));
  res.json({ message: "Deleted" });
});

export default router;
