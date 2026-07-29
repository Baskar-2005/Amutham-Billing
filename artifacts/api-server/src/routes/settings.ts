import { Router } from "express";
import { db, settingsTable } from "@workspace/db";
import { UpdateSettingsBody } from "@workspace/api-zod";

const router = Router();

async function getOrCreateSettings() {
  const [existing] = await db.select().from(settingsTable);
  if (existing) return existing;
  const [created] = await db.insert(settingsTable).values({
    businessName: "Amutham Crackers",
    businessAddress: "123 Main Street, Sivakasi, Tamil Nadu 626123",
    phone: "+91 98765 43210",
    gstNumber: "33AABCA1234A1ZB",
    currency: "INR",
    invoicePrefix: "INV",
    invoiceFooter: "Thank you for your business! Happy Diwali!",
  }).returning();
  return created!;
}

function toSettings(s: typeof settingsTable.$inferSelect) {
  return {
    id: s.id, businessName: s.businessName, businessAddress: s.businessAddress,
    phone: s.phone, email: s.email ?? null, gstNumber: s.gstNumber ?? null,
    logoUrl: s.logoUrl ?? null, currency: s.currency, invoicePrefix: s.invoicePrefix,
    invoiceFooter: s.invoiceFooter ?? null, thermalPrinterEnabled: s.thermalPrinterEnabled,
    barcodePrinterEnabled: s.barcodePrinterEnabled, lowStockThreshold: s.lowStockThreshold,
  };
}

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  res.json(toSettings(settings));
});

router.patch("/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const d = parsed.data;
  const current = await getOrCreateSettings();
  const updates: Partial<typeof settingsTable.$inferInsert> = {};
  if (d.businessName !== undefined) updates.businessName = d.businessName;
  if (d.businessAddress !== undefined) updates.businessAddress = d.businessAddress;
  if (d.phone !== undefined) updates.phone = d.phone;
  if (d.email !== undefined) updates.email = d.email;
  if (d.gstNumber !== undefined) updates.gstNumber = d.gstNumber;
  if (d.logoUrl !== undefined) updates.logoUrl = d.logoUrl;
  if (d.currency !== undefined) updates.currency = d.currency;
  if (d.invoicePrefix !== undefined) updates.invoicePrefix = d.invoicePrefix;
  if (d.invoiceFooter !== undefined) updates.invoiceFooter = d.invoiceFooter;
  if (d.thermalPrinterEnabled !== undefined) updates.thermalPrinterEnabled = d.thermalPrinterEnabled;
  if (d.barcodePrinterEnabled !== undefined) updates.barcodePrinterEnabled = d.barcodePrinterEnabled;
  if (d.lowStockThreshold !== undefined) updates.lowStockThreshold = d.lowStockThreshold;
  const { eq } = await import("drizzle-orm");
  const [updated] = await db.update(settingsTable).set(updates).where(eq(settingsTable.id, current.id)).returning();
  res.json(toSettings(updated ?? current));
});

export default router;
