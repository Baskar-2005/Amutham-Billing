import { useState } from 'react';
import { 
  useGetSalesReport, 
  useGetGstReport, 
  useGetProfitLossReport,
  useGetCategoryPerformance,
} from '@workspace/api-client-react';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function Reports() {
  const [salesPeriod, setSalesPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const { data: salesReport, isLoading: salesLoading } = useGetSalesReport({ period: salesPeriod });
  const { data: gstReport, isLoading: gstLoading } = useGetGstReport({});
  const { data: profitLoss, isLoading: plLoading } = useGetProfitLossReport({});
  const { data: categoryPerf, isLoading: catLoading } = useGetCategoryPerformance();

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Business Reports</h1>
        <p className="text-muted-foreground">Analytics and financial insights</p>
      </div>

      <Tabs defaultValue="sales" className="space-y-6">
        <TabsList>
          <TabsTrigger value="sales">Sales Report</TabsTrigger>
          <TabsTrigger value="gst">GST Report</TabsTrigger>
          <TabsTrigger value="pl">Profit & Loss</TabsTrigger>
          <TabsTrigger value="category">Category Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-6">
          <Card className="p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-4">Sales Report</h2>
            {salesLoading ? (
              <div className="h-80 bg-muted/50 rounded-lg animate-pulse" />
            ) : salesReport && (
              <div>
                <div className="grid grid-cols-3 gap-6 mb-6">
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-sm text-muted-foreground">Total Revenue</p>
                    <p className="text-2xl font-bold">₹{salesReport.totalRevenue.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-sm text-muted-foreground">Total Bills</p>
                    <p className="text-2xl font-bold">{salesReport.totalBills}</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-sm text-muted-foreground">Average Bill Value</p>
                    <p className="text-2xl font-bold">₹{salesReport.averageBillValue.toLocaleString('en-IN')}</p>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={salesReport.data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="revenue" fill="#2563EB" name="Revenue" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="gst">
          <Card className="p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-4">GST Report</h2>
            {gstLoading ? (
              <div className="h-80 bg-muted/50 rounded-lg animate-pulse" />
            ) : gstReport && (
              <div>
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-sm text-muted-foreground">Total Taxable Amount</p>
                    <p className="text-2xl font-bold">₹{gstReport.totalTaxable.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <p className="text-sm text-muted-foreground">Total GST</p>
                    <p className="text-2xl font-bold">₹{gstReport.totalGst.toLocaleString('en-IN')}</p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Category</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">GST %</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Taxable</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">CGST</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">SGST</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold">Total GST</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {gstReport.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-3">{item.category}</td>
                          <td className="px-4 py-3">{item.gstPercent}%</td>
                          <td className="px-4 py-3">₹{item.taxableAmount.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3">₹{item.cgst.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3">₹{item.sgst.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 font-bold">₹{item.totalGst.toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="pl">
          <Card className="p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-4">Profit & Loss Statement</h2>
            {plLoading ? (
              <div className="h-80 bg-muted/50 rounded-lg animate-pulse" />
            ) : profitLoss && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-muted-foreground">Total Revenue</p>
                    <p className="text-2xl font-bold text-green-700">₹{profitLoss.totalRevenue.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                    <p className="text-sm text-muted-foreground">Cost of Goods Sold</p>
                    <p className="text-2xl font-bold text-red-700">₹{profitLoss.totalCogs.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-muted-foreground">Gross Profit</p>
                    <p className="text-2xl font-bold text-blue-700">₹{profitLoss.grossProfit.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-sm text-muted-foreground">Total Expenses</p>
                    <p className="text-2xl font-bold text-amber-700">₹{profitLoss.totalExpenses.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-4 bg-primary/10 rounded-lg border border-primary col-span-2">
                    <p className="text-sm text-muted-foreground">Net Profit</p>
                    <p className="text-3xl font-bold text-primary">₹{profitLoss.netProfit.toLocaleString('en-IN')}</p>
                    <p className="text-sm text-muted-foreground mt-1">Profit Margin: {profitLoss.profitMargin.toFixed(2)}%</p>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="category">
          <Card className="p-6 rounded-2xl">
            <h2 className="text-2xl font-bold mb-4">Category Performance</h2>
            {catLoading ? (
              <div className="h-80 bg-muted/50 rounded-lg animate-pulse" />
            ) : categoryPerf && (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={categoryPerf}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="revenue" fill="#2563EB" name="Revenue" />
                  <Bar dataKey="unitsSold" fill="#10B981" name="Units Sold" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
