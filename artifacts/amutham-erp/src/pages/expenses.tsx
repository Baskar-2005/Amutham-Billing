import { useState, useMemo } from 'react';
import { useGetExpenses, useCreateExpense, useDeleteExpense, getGetExpensesQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { StatCard } from '@/components/ui/stat-card';
import { Plus, Trash2, Search, Receipt, TrendingDown, Calendar, Tag } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Expense } from '@workspace/api-client-react';

const CATEGORIES = ['Rent', 'Electricity', 'Salaries', 'Transport', 'Maintenance', 'Marketing', 'Stationery', 'Miscellaneous'];

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Rent:          { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200' },
  Electricity:   { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
  Salaries:      { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200' },
  Transport:     { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  Maintenance:   { bg: 'bg-red-100',    text: 'text-red-700',    border: 'border-red-200' },
  Marketing:     { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  Stationery:    { bg: 'bg-pink-100',   text: 'text-pink-700',   border: 'border-pink-200' },
  Miscellaneous: { bg: 'bg-gray-100',   text: 'text-gray-700',   border: 'border-gray-200' },
};

function CategoryBadge({ category }: { category: string }) {
  const c = CATEGORY_COLORS[category] ?? { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${c.bg} ${c.text} ${c.border}`}>
      <Tag className="w-3 h-3" />
      {category}
    </span>
  );
}

export default function Expenses() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [customCategory, setCustomCategory] = useState('');

  const { data: expenses = [], isLoading } = useGetExpenses({});

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetExpensesQueryKey() });

  const createMutation = useCreateExpense({
    mutation: {
      onSuccess: () => { toast({ title: 'Expense added' }); invalidate(); setIsFormOpen(false); },
      onError:   () => toast({ title: 'Failed to add expense', variant: 'destructive' }),
    },
  });

  const deleteMutation = useDeleteExpense({
    mutation: {
      onSuccess: () => { toast({ title: 'Expense deleted' }); invalidate(); setDeletingExpense(null); },
      onError:   () => toast({ title: 'Failed to delete expense', variant: 'destructive' }),
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const category = (fd.get('category') as string) === '__custom'
      ? customCategory.trim()
      : (fd.get('category') as string);
    createMutation.mutate({
      data: {
        category,
        description: fd.get('description') as string,
        amount: Number(fd.get('amount')),
        date: fd.get('date') as string,
      },
    });
  };

  const filtered = useMemo(() => {
    return expenses.filter(e => {
      const matchSearch = !search || e.description.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase());
      const matchCat    = !categoryFilter || e.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [expenses, search, categoryFilter]);

  const allCategories = useMemo(() => [...new Set(expenses.map(e => e.category))].sort(), [expenses]);

  const thisMonth = useMemo(() => {
    const now = new Date();
    return expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, e) => s + e.amount, 0);
  }, [expenses]);

  const totalAmount  = expenses.reduce((s, e) => s + e.amount, 0);
  const filteredTotal = filtered.reduce((s, e) => s + e.amount, 0);

  const topCategory = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach(e => { map[e.category] = (map[e.category] ?? 0) + e.amount; });
    return Object.entries(map).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';
  }, [expenses]);

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Expense Tracker</h1>
          <p className="text-muted-foreground mt-1">Track business expenses and costs</p>
        </div>
        <Button className="gap-2" onClick={() => setIsFormOpen(true)}>
          <Plus className="w-4 h-4" />
          Add Expense
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Expenses"  value={totalAmount}  icon={TrendingDown} iconBg="bg-red-50"    iconColor="text-red-600"    format="currency" />
        <StatCard title="This Month"      value={thisMonth}    icon={Calendar}     iconBg="bg-blue-50"   iconColor="text-blue-600"   format="currency" />
        <StatCard title="Total Records"   value={expenses.length} icon={Receipt}  iconBg="bg-green-50"  iconColor="text-green-600"  format="number" />
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Top Category</p>
            <p className="font-bold text-sm truncate">{topCategory}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search expenses…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Categories</SelectItem>
            {allCategories.map(cat => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted/50 rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-border text-center">
          <Receipt className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-semibold text-muted-foreground">No expenses found</p>
          <p className="text-sm text-muted-foreground/60 mt-1">Try adjusting filters or add your first expense.</p>
          <Button className="mt-4 gap-2" onClick={() => setIsFormOpen(true)}>
            <Plus className="w-4 h-4" /> Add Expense
          </Button>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Category</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Amount</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(expense => (
                  <tr key={expense.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-5 py-4"><CategoryBadge category={expense.category} /></td>
                    <td className="px-5 py-4 text-sm">{expense.description}</td>
                    <td className="px-5 py-4 text-sm text-muted-foreground">
                      {new Date(expense.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-sm">
                      ₹{expense.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => setDeletingExpense(expense)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-muted/30 border-t border-border flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {filtered.length} record{filtered.length !== 1 ? 's' : ''}
              {categoryFilter && ` · ${categoryFilter}`}
            </span>
            <span className="font-bold text-foreground">
              Total: ₹{filteredTotal.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      )}

      {/* Add Expense Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select name="category" required defaultValue="">
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  <SelectItem value="__custom">Other (custom)…</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="customCat">Custom Category</Label>
              <Input
                id="customCat"
                placeholder="Enter custom category name"
                value={customCategory}
                onChange={e => setCustomCategory(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Input id="description" name="description" required placeholder="e.g. Monthly shop rent" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₹) *</Label>
                <Input id="amount" name="amount" type="number" step="0.01" min="0" required placeholder="Enter amount" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input id="date" name="date" type="date" required defaultValue={today} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Add Expense</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deletingExpense} onOpenChange={open => { if (!open) setDeletingExpense(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the expense{' '}
              <strong>"{deletingExpense?.description}"</strong> (₹{deletingExpense?.amount.toLocaleString('en-IN')}).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => deletingExpense && deleteMutation.mutate({ id: deletingExpense.id })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
