import { useState } from 'react';
import { 
  useGetProducts, 
  useGetCustomers,
  useCreateBill,
  getGetRecentBillsQueryKey,
  getGetDashboardStatsQueryKey,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Plus, Trash2, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { BillItemInput } from '@workspace/api-client-react';

interface BillItem extends BillItemInput {
  productName: string;
  amount: number;
}

export default function Billing() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'card' | 'credit' | 'split'>('cash');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const { data: productsData } = useGetProducts({ search, limit: 20 });
  const { data: customersData } = useGetCustomers({ search: customerSearch, limit: 10 });

  const createBillMutation = useCreateBill({
    mutation: {
      onSuccess: (bill) => {
        toast({ 
          title: 'Bill created successfully', 
          description: `Bill ${bill.billNumber} - ₹${bill.grandTotal.toFixed(2)}` 
        });
        queryClient.invalidateQueries({ queryKey: getGetRecentBillsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setBillItems([]);
        setSelectedCustomer(null);
        setCustomerName('');
        setCustomerPhone('');
      },
    },
  });

  const addProductToBill = (product: any) => {
    const existing = billItems.find(item => item.productId === product.id);
    
    if (existing) {
      setBillItems(billItems.map(item => 
        item.productId === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      const newItem: BillItem = {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: product.sellingPrice,
        discount: 0,
        gstPercent: product.gstPercent,
        amount: product.sellingPrice,
      };
      setBillItems([...billItems, newItem]);
    }
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      setBillItems(billItems.filter(item => item.productId !== productId));
    } else {
      setBillItems(billItems.map(item => 
        item.productId === productId 
          ? { ...item, quantity, amount: (item.unitPrice - item.discount) * quantity }
          : item
      ));
    }
  };

  const updateDiscount = (productId: number, discount: number) => {
    setBillItems(billItems.map(item => 
      item.productId === productId 
        ? { ...item, discount, amount: (item.unitPrice - discount) * item.quantity }
        : item
    ));
  };

  const removeItem = (productId: number) => {
    setBillItems(billItems.filter(item => item.productId !== productId));
  };

  const subtotal = billItems.reduce((sum, item) => sum + item.amount, 0);
  const taxAmount = billItems.reduce((sum, item) => {
    const itemTotal = item.amount;
    return sum + (itemTotal * item.gstPercent / 100);
  }, 0);
  const grandTotal = subtotal + taxAmount;

  const handleSaveBill = () => {
    if (billItems.length === 0) {
      toast({ title: 'Add items to the bill', variant: 'destructive' });
      return;
    }

    createBillMutation.mutate({
      data: {
        customerId: selectedCustomer || undefined,
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        items: billItems,
        discountAmount: 0,
        paymentMode,
      },
    });
  };

  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-6">Smart Billing Terminal</h1>
      
      <div className="grid grid-cols-12 gap-6">
        {/* Product Search - Left Panel */}
        <div className="col-span-3 space-y-4">
          <Card className="p-4 rounded-2xl">
            <Label className="mb-2 block">Search Products</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="input-search-products"
              />
            </div>
          </Card>

          <Card className="p-4 rounded-2xl max-h-[calc(100vh-16rem)] overflow-y-auto">
            <div className="space-y-2">
              {productsData?.products.filter(p => p.status === 'active').map((product) => (
                <button
                  key={product.id}
                  onClick={() => addProductToBill(product)}
                  className="w-full p-3 rounded-lg bg-muted/30 hover:bg-primary/10 text-left transition-colors"
                  data-testid={`product-${product.id}`}
                >
                  <p className="font-semibold text-sm">{product.name}</p>
                  <p className="text-xs text-muted-foreground">{product.category}</p>
                  <p className="text-sm font-bold text-primary mt-1">₹{product.sellingPrice}</p>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Bill Items - Center Panel */}
        <div className="col-span-6 space-y-4">
          <Card className="p-6 rounded-2xl">
            <h2 className="text-xl font-bold mb-4">Bill Items</h2>
            
            {billItems.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No items added yet</p>
                <p className="text-sm mt-2">Select products from the left panel</p>
              </div>
            ) : (
              <div className="space-y-3">
                {billItems.map((item) => (
                  <div 
                    key={item.productId} 
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/30"
                    data-testid={`bill-item-${item.productId}`}
                  >
                    <div className="flex-1">
                      <p className="font-semibold">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        ₹{item.unitPrice} × {item.quantity} - ₹{item.discount} discount
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.productId, Number(e.target.value))}
                        className="w-20"
                        data-testid={`input-quantity-${item.productId}`}
                      />
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Disc"
                        value={item.discount}
                        onChange={(e) => updateDiscount(item.productId, Number(e.target.value))}
                        className="w-24"
                        data-testid={`input-discount-${item.productId}`}
                      />
                      <div className="w-24 text-right font-bold">
                        ₹{item.amount.toFixed(2)}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeItem(item.productId)}
                        data-testid={`button-remove-${item.productId}`}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Summary & Actions - Right Panel */}
        <div className="col-span-3 space-y-4">
          <Card className="p-6 rounded-2xl">
            <h2 className="text-lg font-bold mb-4">Customer</h2>
            <div className="space-y-3">
              <div>
                <Label className="text-xs">Search Customer</Label>
                <Input
                  placeholder="Search..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  data-testid="input-search-customer"
                />
                {customersData && customersData.customers.length > 0 && customerSearch && (
                  <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                    {customersData.customers.map((customer) => (
                      <button
                        key={customer.id}
                        onClick={() => {
                          setSelectedCustomer(customer.id);
                          setCustomerName(customer.name);
                          setCustomerPhone(customer.phone);
                          setCustomerSearch('');
                        }}
                        className="w-full p-2 rounded bg-muted/30 hover:bg-muted text-left text-sm"
                      >
                        <p className="font-semibold">{customer.name}</p>
                        <p className="text-xs text-muted-foreground">{customer.phone}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label className="text-xs">Name</Label>
                <Input
                  placeholder="Walk-in customer"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  data-testid="input-customer-name"
                />
              </div>
              <div>
                <Label className="text-xs">Phone</Label>
                <Input
                  placeholder="Optional"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  data-testid="input-customer-phone"
                />
              </div>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl">
            <h2 className="text-lg font-bold mb-4">Bill Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Tax (GST)</span>
                <span className="font-semibold">₹{taxAmount.toFixed(2)}</span>
              </div>
              <div className="border-t pt-3 flex justify-between">
                <span className="font-bold text-lg">Grand Total</span>
                <span className="font-bold text-2xl text-primary" data-testid="text-grand-total">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl">
            <h2 className="text-lg font-bold mb-4">Payment Mode</h2>
            <Tabs value={paymentMode} onValueChange={(v) => setPaymentMode(v as any)}>
              <TabsList className="grid grid-cols-3 gap-2">
                <TabsTrigger value="cash" className="text-xs" data-testid="tab-cash">Cash</TabsTrigger>
                <TabsTrigger value="upi" className="text-xs" data-testid="tab-upi">UPI</TabsTrigger>
                <TabsTrigger value="card" className="text-xs" data-testid="tab-card">Card</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPaymentMode('credit')}
                className={paymentMode === 'credit' ? 'bg-primary text-primary-foreground' : ''}
                data-testid="tab-credit"
              >
                Credit
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPaymentMode('split')}
                className={paymentMode === 'split' ? 'bg-primary text-primary-foreground' : ''}
                data-testid="tab-split"
              >
                Split
              </Button>
            </div>
          </Card>

          <div className="space-y-2">
            <Button 
              className="w-full h-12 text-base font-semibold"
              onClick={handleSaveBill}
              disabled={billItems.length === 0 || createBillMutation.isPending}
              data-testid="button-save-bill"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Bill
            </Button>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => setBillItems([])}
              data-testid="button-clear-bill"
            >
              Clear
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
