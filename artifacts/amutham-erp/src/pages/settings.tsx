import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { Switch } from '@/components/ui/switch';

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();

  const updateMutation = useUpdateSettings({
    mutation: {
      onSuccess: () => {
        toast({ title: 'Settings updated successfully' });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    updateMutation.mutate({
      data: {
        businessName: formData.get('businessName') as string,
        businessAddress: formData.get('businessAddress') as string,
        phone: formData.get('phone') as string,
        email: formData.get('email') as string || undefined,
        gstNumber: formData.get('gstNumber') as string || undefined,
        invoicePrefix: formData.get('invoicePrefix') as string,
        invoiceFooter: formData.get('invoiceFooter') as string || undefined,
        lowStockThreshold: Number(formData.get('lowStockThreshold')),
      },
    });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="h-96 bg-muted/50 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Business Settings</h1>
        <p className="text-muted-foreground">Configure your business preferences</p>
      </div>

      <Card className="p-8 rounded-2xl max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Business Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Business Name</Label>
                <Input id="businessName" name="businessName" required defaultValue={settings?.businessName} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" required defaultValue={settings?.phone} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="businessAddress">Address</Label>
                <Input id="businessAddress" name="businessAddress" required defaultValue={settings?.businessAddress} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" defaultValue={settings?.email || ''} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstNumber">GST Number</Label>
                <Input id="gstNumber" name="gstNumber" defaultValue={settings?.gstNumber || ''} />
              </div>
            </div>
          </div>

          <div className="border-t pt-6 space-y-4">
            <h2 className="text-xl font-bold">Invoice Settings</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="invoicePrefix">Invoice Prefix</Label>
                <Input id="invoicePrefix" name="invoicePrefix" required defaultValue={settings?.invoicePrefix} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="invoiceFooter">Invoice Footer</Label>
                <Input id="invoiceFooter" name="invoiceFooter" defaultValue={settings?.invoiceFooter || ''} />
              </div>
            </div>
          </div>

          <div className="border-t pt-6 space-y-4">
            <h2 className="text-xl font-bold">Inventory Settings</h2>
            <div className="space-y-2">
              <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
              <Input 
                id="lowStockThreshold" 
                name="lowStockThreshold" 
                type="number" 
                required 
                defaultValue={settings?.lowStockThreshold} 
              />
            </div>
          </div>

          <div className="border-t pt-6">
            <Button type="submit" className="w-full">
              Save Settings
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
