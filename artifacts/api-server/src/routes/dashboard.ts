import { Router } from "express";
import { db, billsTable, productsTable, customersTable, ordersTable, expensesTable } from "@workspace/db";
import { eq, gte, sql, and, desc } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  const [todayBills] = await db.select({ count: sql<number>`cast(count(*) as int)`, sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, todayStart), eq(billsTable.status, "paid")));
  const [monthlyBills] = await db.select({ sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, monthStart), eq(billsTable.status, "paid")));
  const [prevMonthBills] = await db.select({ sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, prevMonthStart), sql`created_at <= ${prevMonthEnd}`, eq(billsTable.status, "paid")));
  const [pendingOrdersResult] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(ordersTable).where(eq(ordersTable.status, "pending"));
  const [totalCustomersResult] = await db.select({ count: sql<number>`cast(count(*) as int)` }).from(customersTable);
  const products = await db.select({ stock: productsTable.stock, sellingPrice: productsTable.sellingPrice, mrp: productsTable.mrp }).from(productsTable);
  const stockValue = products.reduce((s, p) => s + parseFloat(p.sellingPrice) * p.stock, 0);
  const [monthlyExpenses] = await db.select({ sum: sql<number>`coalesce(sum(cast(amount as numeric)), 0)` }).from(expensesTable).where(gte(expensesTable.date, monthStart.toISOString().slice(0, 10)));
  const monthRevenue = monthlyBills?.sum ?? 0;
  const prevMonthRevenue = prevMonthBills?.sum ?? 0;
  const revenueGrowth = prevMonthRevenue > 0 ? ((monthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100 : 0;
  const expenses = monthlyExpenses?.sum ?? 0;
  const cogs = monthRevenue * 0.6;
  const profit = monthRevenue - cogs - expenses;
  const [pendingPayments] = await db.select({ sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(eq(billsTable.status, "pending"));
  const lowStockCount = products.filter(p => p.stock <= 10).length;

  res.json({
    todayRevenue: todayBills?.sum ?? 0,
    todayBills: todayBills?.count ?? 0,
    monthlyRevenue: monthRevenue,
    pendingOrders: pendingOrdersResult?.count ?? 0,
    totalCustomers: totalCustomersResult?.count ?? 0,
    stockValue,
    monthlyProfit: Math.max(0, profit),
    totalExpenses: expenses,
    pendingPayments: pendingPayments?.sum ?? 0,
    lowStockCount,
    revenueGrowth: Math.round(revenueGrowth * 10) / 10,
    profitGrowth: Math.round(revenueGrowth * 0.8 * 10) / 10,
  });
});

router.get("/dashboard/sales-chart", async (_req, res): Promise<void> => {
  const data = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dateEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    const [result] = await db.select({ count: sql<number>`cast(count(*) as int)`, sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, dateStart), sql`created_at < ${dateEnd}`, eq(billsTable.status, "paid")));
    data.push({ date: d.toISOString().slice(0, 10), revenue: result?.sum ?? 0, bills: result?.count ?? 0 });
  }
  res.json(data);
});

router.get("/dashboard/top-products", async (_req, res): Promise<void> => {
  const bills = await db.select({ items: billsTable.items }).from(billsTable).where(eq(billsTable.status, "paid"));
  const productMap = new Map<number, { name: string; category: string; totalSold: number; revenue: number }>();
  for (const bill of bills) {
    for (const item of (bill.items as any[]) ?? []) {
      const existing = productMap.get(item.productId) ?? { name: item.productName, category: "Unknown", totalSold: 0, revenue: 0 };
      existing.totalSold += item.quantity;
      existing.revenue += item.amount;
      productMap.set(item.productId, existing);
    }
  }
  const products = await db.select().from(productsTable);
  const result = [...productMap.entries()].map(([id, data]) => {
    const product = products.find(p => p.id === id);
    return { id, name: data.name, category: product?.category ?? "Unknown", totalSold: data.totalSold, revenue: data.revenue, imageUrl: product?.imageUrl ?? null };
  }).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  res.json(result);
});

router.get("/dashboard/payment-breakdown", async (_req, res): Promise<void> => {
  const bills = await db.select({ paymentMode: billsTable.paymentMode, grandTotal: billsTable.grandTotal }).from(billsTable).where(eq(billsTable.status, "paid"));
  const breakdown = { cash: 0, upi: 0, card: 0, credit: 0, wholesale: 0 };
  for (const b of bills) {
    const amount = parseFloat(b.grandTotal);
    if (b.paymentMode === "cash") breakdown.cash += amount;
    else if (b.paymentMode === "upi") breakdown.upi += amount;
    else if (b.paymentMode === "card") breakdown.card += amount;
    else if (b.paymentMode === "credit") breakdown.credit += amount;
  }
  res.json(breakdown);
});

router.get("/dashboard/recent-bills", async (_req, res): Promise<void> => {
  const bills = await db.select().from(billsTable).orderBy(desc(billsTable.createdAt)).limit(10);
  res.json(bills.map(b => ({
    id: b.id, billNumber: b.billNumber, customerId: b.customerId ?? null,
    customerName: b.customerName ?? null, customerPhone: b.customerPhone ?? null,
    items: (b.items as any[]) ?? [],
    subtotal: parseFloat(b.subtotal), discountAmount: parseFloat(b.discountAmount),
    taxAmount: parseFloat(b.taxAmount), grandTotal: parseFloat(b.grandTotal),
    paymentMode: b.paymentMode, status: b.status, notes: b.notes ?? null,
    createdAt: b.createdAt.toISOString(),
  })));
});

router.get("/dashboard/low-stock", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable);
  const lowStock = products.filter(p => p.stock <= p.minStock).map(p => ({
    id: p.id, name: p.name, category: p.category,
    mrp: parseFloat(p.mrp), sellingPrice: parseFloat(p.sellingPrice),
    gstPercent: parseFloat(p.gstPercent), barcode: p.barcode ?? null,
    stock: p.stock, minStock: p.minStock, unit: p.unit,
    imageUrl: p.imageUrl ?? null, status: p.status as any,
    createdAt: p.createdAt.toISOString(),
  }));
  res.json(lowStock);
});

router.get("/dashboard/monthly-growth", async (_req, res): Promise<void> => {
  const data = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const [revenue] = await db.select({ sum: sql<number>`coalesce(sum(cast(grand_total as numeric)), 0)` }).from(billsTable).where(and(gte(billsTable.createdAt, monthStart), sql`created_at <= ${monthEnd}`, eq(billsTable.status, "paid")));
    const [exp] = await db.select({ sum: sql<number>`coalesce(sum(cast(amount as numeric)), 0)` }).from(expensesTable).where(and(gte(expensesTable.date, monthStart.toISOString().slice(0, 10)), sql`date <= ${monthEnd.toISOString().slice(0, 10)}`));
    const rev = revenue?.sum ?? 0;
    const expense = exp?.sum ?? 0;
    const profit = Math.max(0, rev * 0.4 - expense);
    const month = d.toLocaleString("default", { month: "short", year: "numeric" });
    data.push({ month, revenue: rev, profit, expenses: expense });
  }
  res.json(data);
});

export default router;
