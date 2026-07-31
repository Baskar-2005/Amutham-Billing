import { useState } from 'react';
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import {
  Building2, Phone, Mail, MapPin, Receipt, Package,
  Printer, Tag, Globe, Save, AlertCircle, CheckCircle2,
  BadgePercent, Barcode,
} from 'lucide-react';

const CURRENCIES = [
  { value: 'INR', label: '₹ Indian Rupee (INR)' },
  { value: 'USD', label: '$ US Dollar (USD)' },
  { value: 'EUR', label: '€ Euro (EUR)' },
];

interface SectionProps {
  icon: React.ElementType;
  title: string;
  description: string;
  iconColor?: string;
  iconBg?: string;
  children: React.ReactNode;
}

function Section({ icon: Icon, title, description, iconColor = 'text-blue-600', iconBg = 'bg-blue-50', children }: SectionProps) {
  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="flex items-center gap-4 px-6 py-5 border-b border-border">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <div>
          <h2 className="font-bold text-base">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function ToggleRow({ label, description, checked, onCheckedChange }: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();

  const [thermal, setThermal]   = useState<boolean | null>(null);
  const [barcode, setBarcode]   = useState<boolean | null>(null);
  const [currency, setCurrency] = useState<string | null>(null);
  const [isDirty, setIsDirty]   = useState(false);

  const thermalEnabled  = thermal  ?? settings?.thermalPrinterEnabled  ?? false;
  const barcodeEnabled  = barcode  ?? settings?.barcodePrinterEnabled  ?? false;
  const activeCurrency  = currency ?? settings?.currency               ?? 'INR';

  const updateMutation = useUpdateSettings({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Settings saved', description: 'Your business settings have been updated.' });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        setIsDirty(false);
      },
      onError: () => toast({ title: 'Failed to save settings', variant: 'destructive' }),
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    updateMutation.mutate({
      data: {
        businessName:          (fd.get('businessName') as string)    || undefined,
        businessAddress:       (fd.get('businessAddress') as string) || undefined,
        phone:                 (fd.get('phone') as string)           || undefined,
        email:                 (fd.get('email') as string)           || undefined,
        gstNumber:             (fd.get('gstNumber') as string)       || undefined,
        currency:              activeCurrency,
        invoicePrefix:         (fd.get('invoicePrefix') as string)   || undefined,
        invoiceFooter:         (fd.get('invoiceFooter') as string)   || undefined,
        lowStockThreshold:     Number(fd.get('lowStockThreshold'))   || undefined,
        thermalPrinterEnabled: thermalEnabled,
        barcodePrinterEnabled: barcodeEnabled,
      },
    });
  };

  const markDirty = () => setIsDirty(true);

  if (isLoading) {
    return (
      <div className="p-8 space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-40 bg-muted/50 rounded-2xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Business Settings</h1>
          <p className="text-muted-foreground mt-1">Configure your business preferences</p>
        </div>
        {isDirty && (
          <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <AlertCircle className="w-4 h-4" />
            Unsaved changes
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Business Information */}
        <Section icon={Building2} title="Business Information" description="Your company details shown on invoices and receipts" iconBg="bg-blue-50" iconColor="text-blue-600">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="businessName" className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-muted-foreground" /> Business Name
              </Label>
              <Input
                id="businessName" name="businessName"
                defaultValue={settings?.businessName}
                placeholder="Amuthan Crackers"
                onChange={markDirty}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-muted-foreground" /> Phone
              </Label>
              <Input
                id="phone" name="phone"
                defaultValue={settings?.phone}
                placeholder="9843099000"
                onChange={markDirty}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-muted-foreground" /> Email
              </Label>
              <Input
                id="email" name="email" type="email"
                defaultValue={settings?.email || ''}
                placeholder="info@amuthancrackers.com"
                onChange={markDirty}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="businessAddress" className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground" /> Address
              </Label>
              <Textarea
                id="businessAddress" name="businessAddress"
                defaultValue={settings?.businessAddress}
                placeholder="14, Bazaar Street, Sivakasi - 626 123, Tamil Nadu"
                rows={2}
                onChange={markDirty}
                className="resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gstNumber" className="flex items-center gap-1.5">
                <BadgePercent className="w-3.5 h-3.5 text-muted-foreground" /> GST Number
              </Label>
              <Input
                id="gstNumber" name="gstNumber"
                defaultValue={settings?.gstNumber || ''}
                placeholder="TN33ZZ0001Z1Z1"
                className="font-mono"
                onChange={markDirty}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-muted-foreground" /> Currency
              </Label>
              <Select
                value={activeCurrency}
                onValueChange={v => { setCurrency(v); markDirty(); }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Section>

        {/* Invoice Settings */}
        <Section icon={Receipt} title="Invoice Settings" description="Customize how invoices and bills appear" iconBg="bg-violet-50" iconColor="text-violet-600">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="invoicePrefix" className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" /> Invoice Prefix
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="invoicePrefix" name="invoicePrefix"
                  defaultValue={settings?.invoicePrefix}
                  placeholder="INV"
                  className="max-w-32 font-mono uppercase"
                  onChange={markDirty}
                />
                <span className="text-sm text-muted-foreground">e.g. {settings?.invoicePrefix ?? 'INV'}-0001</span>
              </div>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="invoiceFooter" className="flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-muted-foreground" /> Invoice Footer Message
              </Label>
              <Textarea
                id="invoiceFooter" name="invoiceFooter"
                defaultValue={settings?.invoiceFooter || ''}
                placeholder="Thank you for shopping at Amuthan Crackers!"
                rows={2}
                onChange={markDirty}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">Printed at the bottom of every invoice and bill.</p>
            </div>
          </div>
        </Section>

        {/* Printer Settings */}
        <Section icon={Printer} title="Printer Settings" description="Configure receipt and label printers" iconBg="bg-green-50" iconColor="text-green-600">
          <div className="divide-y divide-border">
            <ToggleRow
              label="Thermal Printer"
              description="Enable thermal printer for receipts and bills (58mm / 80mm)"
              checked={thermalEnabled}
              onCheckedChange={v => { setThermal(v); markDirty(); }}
            />
            <ToggleRow
              label="Barcode / Label Printer"
              description="Enable barcode printer for product labels and shelf tags"
              checked={barcodeEnabled}
              onCheckedChange={v => { setBarcode(v); markDirty(); }}
            />
          </div>
          {thermalEnabled && (
            <div className="mt-4 p-3 rounded-xl bg-green-50 border border-green-200 flex items-center gap-2 text-sm text-green-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Thermal printer is active — receipts will be auto-printed after each bill.
            </div>
          )}
        </Section>

        {/* Inventory Settings */}
        <Section icon={Package} title="Inventory Settings" description="Stock alert thresholds and warnings" iconBg="bg-amber-50" iconColor="text-amber-600">
          <div className="space-y-4">
            <div className="space-y-2 max-w-xs">
              <Label htmlFor="lowStockThreshold" className="flex items-center gap-1.5">
                <Barcode className="w-3.5 h-3.5 text-muted-foreground" /> Low Stock Threshold
              </Label>
              <Input
                id="lowStockThreshold" name="lowStockThreshold" type="number" min="0"
                defaultValue={settings?.lowStockThreshold}
                placeholder="10"
                onChange={markDirty}
              />
              <p className="text-xs text-muted-foreground">
                Products with stock at or below this number will trigger a low-stock alert on the dashboard.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-700">
              Current threshold: <strong>{settings?.lowStockThreshold ?? 10} units</strong>. Products below this show a warning badge.
            </div>
          </div>
        </Section>

        {/* Save */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="submit"
            disabled={updateMutation.isPending}
            className="gap-2 min-w-36"
          >
            <Save className="w-4 h-4" />
            {updateMutation.isPending ? 'Saving…' : 'Save Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
