import { useState } from 'react';
import {
  useGetProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useGetProductCategories,
  getGetProductsQueryKey,
} from '@workspace/api-client-react';
import {
  Plus, Search, Edit2, Trash2, Package, Tag, TrendingUp,
  AlertTriangle, BarChart3, X, Check, ChevronDown, Layers,
  Hash, Percent,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Product, ProductInput } from '@workspace/api-client-react';

// ── helpers ────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function stockStatus(stock: number, min: number) {
  if (stock === 0)   return { label: 'Out of Stock', cls: 'bg-red-500/15 text-red-400 border border-red-500/30',    bar: 'bg-red-500',   pct: 0 };
  if (stock <= min)  return { label: 'Low Stock',    cls: 'bg-amber-500/15 text-amber-400 border border-amber-500/30', bar: 'bg-amber-400', pct: Math.min((stock / (min * 2)) * 100, 50) };
  return               { label: 'In Stock',     cls: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30', bar: 'bg-emerald-400', pct: Math.min((stock / (min * 3)) * 100, 100) };
}

const CATEGORY_COLORS: Record<string, string> = {
  'Ground Chakkar': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'Aerial':         'bg-violet-500/15 text-violet-300 border-violet-500/30',
  'Sparklers':      'bg-pink-500/15 text-pink-300 border-pink-500/30',
  'Rockets':        'bg-blue-500/15 text-blue-300 border-blue-500/30',
};
function catColor(cat: string) {
  return CATEGORY_COLORS[cat] ?? 'bg-zinc-700/50 text-foreground/80 border-border';
}

// ── Product Card ───────────────────────────────────────────────────────────

function ProductCard({
  product,
  onEdit,
  onDelete,
}: {
  product: Product;
  onEdit: (p: Product) => void;
  onDelete: (id: number) => void;
}) {
  const ss = stockStatus(product.stock, product.minStock);
  const discount = product.mrp > product.sellingPrice
    ? Math.round(((product.mrp - product.sellingPrice) / product.mrp) * 100)
    : 0;

  return (
    <div className="group relative bg-card border border-border rounded-2xl p-5 hover:border-border hover:shadow-xl hover:shadow-black/40 transition-all duration-200">
      {/* Status pill */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5">
        {product.status !== 'active' && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border">
            Inactive
          </span>
        )}
      </div>

      {/* Icon + name */}
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center flex-shrink-0">
          <Package className="w-5 h-5 text-amber-400" />
        </div>
        <div className="min-w-0 flex-1 pr-12">
          <h3 className="font-semibold text-foreground text-sm leading-tight truncate">{product.name}</h3>
          {product.barcode && (
            <p className="text-xs text-muted-foreground/60 font-mono mt-0.5 flex items-center gap-1">
              <Hash className="w-2.5 h-2.5" />{product.barcode}
            </p>
          )}
          <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full border mt-1.5 font-medium ${catColor(product.category)}`}>
            {product.category}
          </span>
        </div>
      </div>

      {/* Price row */}
      <div className="flex items-end justify-between mb-3">
        <div>
          <p className="text-2xl font-bold text-foreground">₹{fmt(product.sellingPrice)}</p>
          <p className="text-xs text-muted-foreground/60 mt-0.5">MRP ₹{fmt(product.mrp)}
            {discount > 0 && (
              <span className="ml-1.5 text-emerald-400 font-medium">{discount}% off</span>
            )}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
            <Percent className="w-3 h-3" /> GST
          </p>
          <p className="text-lg font-bold text-foreground/80">{product.gstPercent}%</p>
        </div>
      </div>

      {/* Stock bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${ss.cls}`}>
            {ss.label}
          </span>
          <span className="text-xs text-muted-foreground">
            <span className={ss.pct < 50 ? 'text-amber-400 font-semibold' : 'text-foreground/80 font-semibold'}>{product.stock}</span>
            <span className="text-muted-foreground/60"> / min {product.minStock} {product.unit}</span>
          </span>
        </div>
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${ss.bar}`}
            style={{ width: `${Math.max(ss.pct, 4)}%` }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-3 border-t border-border">
        <button
          onClick={() => onEdit(product)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-secondary hover:bg-secondary/70 text-foreground/80 hover:text-foreground text-xs font-medium transition-colors"
        >
          <Edit2 className="w-3.5 h-3.5" /> Edit
        </button>
        <button
          onClick={() => onDelete(product.id)}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-secondary hover:bg-red-500/20 text-muted-foreground hover:text-red-400 text-xs font-medium transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ── Form Modal ─────────────────────────────────────────────────────────────

function ProductModal({
  open,
  editing,
  onClose,
  onSubmit,
  loading,
}: {
  open: boolean;
  editing: Product | null;
  onClose: () => void;
  onSubmit: (data: ProductInput) => void;
  loading: boolean;
}) {
  if (!open) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSubmit({
      name: f.get('name') as string,
      category: f.get('category') as string,
      mrp: Number(f.get('mrp')),
      sellingPrice: Number(f.get('sellingPrice')),
      gstPercent: Number(f.get('gstPercent')),
      stock: Number(f.get('stock')),
      minStock: Number(f.get('minStock')),
      unit: f.get('unit') as string,
      barcode: (f.get('barcode') as string) || undefined,
      status: (f.get('status') as 'active' | 'inactive') || 'active',
    });
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/70 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Package className="w-4 h-4 text-amber-400" />
              </div>
              <h2 className="font-bold text-foreground">{editing ? 'Edit Product' : 'New Product'}</h2>
            </div>
            <button onClick={onClose} className="w-7 h-7 rounded-lg bg-secondary hover:bg-secondary/70 flex items-center justify-center transition-colors">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
              {/* Name + Category */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Product Name</label>
                  <input name="name" required defaultValue={editing?.name}
                    className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Category</label>
                  <input name="category" required defaultValue={editing?.category}
                    className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
                    placeholder="e.g. Ground Chakkar" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Barcode (optional)</label>
                  <input name="barcode" defaultValue={editing?.barcode || ''}
                    className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all font-mono"
                    placeholder="BAR001" />
                </div>
              </div>

              {/* Pricing */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" /> Pricing
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">MRP (₹)</label>
                    <input name="mrp" type="number" step="0.01" required defaultValue={editing?.mrp}
                      className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Selling Price (₹)</label>
                    <input name="sellingPrice" type="number" step="0.01" required defaultValue={editing?.sellingPrice}
                      className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">GST (%)</label>
                    <input name="gstPercent" type="number" step="0.01" required defaultValue={editing?.gstPercent}
                      className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                  </div>
                </div>
              </div>

              {/* Stock */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <BarChart3 className="w-3 h-3" /> Stock
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Stock Qty</label>
                    <input name="stock" type="number" required defaultValue={editing?.stock}
                      className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Min Stock</label>
                    <input name="minStock" type="number" required defaultValue={editing?.minStock}
                      className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Unit</label>
                    <input name="unit" required defaultValue={editing?.unit} placeholder="box / pcs"
                      className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all" />
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</p>
                <div className="flex gap-3">
                  {['active', 'inactive'].map(s => (
                    <label key={s} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="status" value={s} defaultChecked={(editing?.status ?? 'active') === s} className="hidden peer" />
                      <span className="peer-checked:bg-amber-500 peer-checked:border-amber-500 peer-checked:text-black border border-border text-muted-foreground text-xs font-medium px-3 py-1.5 rounded-lg transition-all capitalize">
                        {s}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-border flex-shrink-0">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:border-border text-sm font-medium transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold transition-colors disabled:opacity-50">
                {loading ? <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                {editing ? 'Update' : 'Create'} Product
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function Products() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showStatusDrop, setShowStatusDrop] = useState(false);

  const { data: productsData, isLoading } = useGetProducts({
    search,
    category: categoryFilter || undefined,
    status: statusFilter || undefined,
  });
  const { data: categories } = useGetProductCategories();

  const createMutation = useCreateProduct({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Product created' });
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
        setIsDialogOpen(false);
      },
    },
  });
  const updateMutation = useUpdateProduct({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Product updated' });
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
        setIsDialogOpen(false);
        setEditingProduct(null);
      },
    },
  });
  const deleteMutation = useDeleteProduct({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Product deleted' });
        queryClient.invalidateQueries({ queryKey: getGetProductsQueryKey() });
      },
    },
  });

  const handleEdit   = (p: Product) => { setEditingProduct(p); setIsDialogOpen(true); };
  const handleDelete = (id: number) => { if (confirm('Delete this product?')) deleteMutation.mutate({ id }); };
  const handleSubmit = (data: ProductInput) => {
    if (editingProduct) updateMutation.mutate({ id: editingProduct.id, data });
    else createMutation.mutate({ data });
  };

  const products = productsData?.products ?? [];
  const totalActive  = products.filter(p => p.status === 'active').length;
  const lowStock     = products.filter(p => p.stock <= p.minStock && p.stock > 0).length;
  const outOfStock   = products.filter(p => p.stock === 0).length;

  const STATUS_OPTIONS = [
    { value: '',             label: 'All Status' },
    { value: 'active',       label: 'Active' },
    { value: 'inactive',     label: 'Inactive' },
    { value: 'out_of_stock', label: 'Out of Stock' },
  ];
  const selectedStatusLabel = STATUS_OPTIONS.find(o => o.value === statusFilter)?.label ?? 'All Status';

  return (
    <div className="min-h-screen bg-background text-foreground p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Products Catalog</h1>
          <p className="text-muted-foreground text-sm mt-1">{products.length} products · manage pricing, stock & categories</p>
        </div>
        <button
          onClick={() => { setEditingProduct(null); setIsDialogOpen(true); }}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm px-4 py-2.5 rounded-xl transition-colors shadow-lg shadow-amber-500/20"
          data-testid="button-add-product"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Products', val: products.length,  icon: Layers,        cls: 'text-foreground',    bg: 'bg-secondary' },
          { label: 'Active',         val: totalActive,       icon: Check,         cls: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Low Stock',      val: lowStock,          icon: AlertTriangle, cls: 'text-amber-400',   bg: 'bg-amber-500/10' },
          { label: 'Out of Stock',   val: outOfStock,        icon: Package,       cls: 'text-red-400',     bg: 'bg-red-500/10' },
        ].map(s => (
          <div key={s.label} className="bg-card border border-border rounded-2xl px-4 py-3 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center flex-shrink-0`}>
              <s.icon className={`w-4 h-4 ${s.cls}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={`text-xl font-bold ${s.cls}`}>{s.val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            placeholder="Search products…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-foreground placeholder-muted-foreground/50 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
            data-testid="input-search-products"
          />
        </div>

        {/* Category chips */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {['', ...(categories ?? [])].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`flex-shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                categoryFilter === cat
                  ? 'bg-amber-500 border-amber-500 text-black'
                  : 'bg-card border-border text-muted-foreground hover:border-border'
              }`}
            >
              {cat || 'All'}
            </button>
          ))}
        </div>

        {/* Status dropdown */}
        <div className="relative flex-shrink-0">
          <button
            onClick={() => setShowStatusDrop(v => !v)}
            className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground/80 hover:border-border transition-all"
          >
            {selectedStatusLabel} <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
          {showStatusDrop && (
            <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-2xl z-20 overflow-hidden min-w-36">
              {STATUS_OPTIONS.map(o => (
                <button
                  key={o.value}
                  onClick={() => { setStatusFilter(o.value); setShowStatusDrop(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-secondary ${statusFilter === o.value ? 'text-amber-400' : 'text-foreground/80'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="h-56 bg-card rounded-2xl animate-pulse" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
            <Package className="w-7 h-7 text-muted-foreground/60" />
          </div>
          <p className="text-muted-foreground font-medium">No products found</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Try changing your filters or add a new product</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map(p => (
            <ProductCard key={p.id} product={p} onEdit={handleEdit} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {/* Modal */}
      <ProductModal
        open={isDialogOpen}
        editing={editingProduct}
        onClose={() => { setIsDialogOpen(false); setEditingProduct(null); }}
        onSubmit={handleSubmit}
        loading={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
}
