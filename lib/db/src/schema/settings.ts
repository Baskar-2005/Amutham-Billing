import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull().default("Amutham Crackers"),
  businessAddress: text("business_address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email"),
  gstNumber: text("gst_number"),
  logoUrl: text("logo_url"),
  currency: text("currency").notNull().default("INR"),
  invoicePrefix: text("invoice_prefix").notNull().default("INV"),
  invoiceFooter: text("invoice_footer"),
  thermalPrinterEnabled: boolean("thermal_printer_enabled").notNull().default(false),
  barcodePrinterEnabled: boolean("barcode_printer_enabled").notNull().default(false),
  lowStockThreshold: integer("low_stock_threshold").notNull().default(10),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
