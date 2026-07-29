import { Router } from "express";
import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { LoginBody } from "@workspace/api-zod";
import { createHash } from "crypto";

const router = Router();

function hashPassword(password: string): string {
  return createHash("sha256").update(password + "amutham_salt").digest("hex");
}

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { username, password } = parsed.data;
  const [employee] = await db.select().from(employeesTable).where(eq(employeesTable.username, username));
  if (!employee || employee.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  if (employee.status !== "active") {
    res.status(401).json({ error: "Account inactive" });
    return;
  }
  const token = `${employee.id}:${hashPassword(employee.id + employee.username)}`;
  res.json({
    user: {
      id: employee.id,
      name: employee.name,
      username: employee.username,
      role: employee.role,
      phone: employee.phone ?? null,
      email: employee.email ?? null,
      status: employee.status,
      createdAt: employee.createdAt.toISOString(),
    },
    token,
  });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  res.json({ message: "Logged out" });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  const [idStr] = token.split(":");
  const id = parseInt(idStr, 10);
  if (isNaN(id)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const [employee] = await db.select().from(employeesTable).where(eq(employeesTable.id, id));
  if (!employee) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({
    id: employee.id,
    name: employee.name,
    username: employee.username,
    role: employee.role,
    phone: employee.phone ?? null,
    email: employee.email ?? null,
    status: employee.status,
    createdAt: employee.createdAt.toISOString(),
  });
});

export default router;
