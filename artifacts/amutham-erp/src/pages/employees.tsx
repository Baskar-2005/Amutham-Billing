import { useState } from 'react';
import {
  useGetEmployees,
  useCreateEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  getGetEmployeesQueryKey,
} from '@workspace/api-client-react';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  Search, Plus, Users, ShieldCheck, UserCheck, MoreVertical,
  Phone, Mail, Edit, Trash2, UserX, UserCog,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Employee, EmployeeInput, EmployeeUpdate } from '@workspace/api-client-react';

const ROLES = ['ADMIN', 'MANAGER', 'CASHIER'] as const; // must match API enum: admin | manager | cashier

const ROLE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  ADMIN:   { bg: 'bg-red-100',    text: 'text-red-700',    border: 'border-red-200' },
  MANAGER: { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200' },
  CASHIER: { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200' },
  STAFF:   { bg: 'bg-gray-100',   text: 'text-gray-700',   border: 'border-gray-200' },
};

function RoleBadge({ role }: { role: string }) {
  const s = ROLE_STYLES[role.toUpperCase()] ?? ROLE_STYLES.STAFF;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${s.bg} ${s.text} ${s.border}`}>
      {role.toUpperCase()}
    </span>
  );
}

function EmployeeAvatar({ name, role }: { name: string; role: string }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const colors: Record<string, string> = {
    ADMIN:   'bg-red-500',
    MANAGER: 'bg-blue-500',
    CASHIER: 'bg-green-500',
    STAFF:   'bg-gray-500',
  };
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 ${colors[role.toUpperCase()] ?? 'bg-gray-500'}`}>
      {initials}
    </div>
  );
}

export default function Employees() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);

  const { data: employees = [], isLoading } = useGetEmployees();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetEmployeesQueryKey() });

  const createMutation = useCreateEmployee({
    mutation: {
      onSuccess: () => { toast({ title: 'Employee added' }); invalidate(); setIsFormOpen(false); },
      onError:   () => toast({ title: 'Failed to add employee', variant: 'destructive' }),
    },
  });

  const updateMutation = useUpdateEmployee({
    mutation: {
      onSuccess: () => { toast({ title: 'Employee updated' }); invalidate(); setIsFormOpen(false); setEditingEmployee(null); },
      onError:   () => toast({ title: 'Failed to update employee', variant: 'destructive' }),
    },
  });

  const deleteMutation = useDeleteEmployee({
    mutation: {
      onSuccess: () => { toast({ title: 'Employee removed' }); invalidate(); setDeletingEmployee(null); },
      onError:   () => toast({ title: 'Failed to delete employee', variant: 'destructive' }),
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    if (editingEmployee) {
      // Update: API only accepts name, role, phone, email, status — no username/password
      const updateData: EmployeeUpdate = {
        name:  (fd.get('name') as string)  || undefined,
        role:  (fd.get('role') as EmployeeUpdate['role']) || undefined,
        phone: (fd.get('phone') as string) || undefined,
        email: (fd.get('email') as string) || undefined,
      };
      updateMutation.mutate({ id: editingEmployee.id, data: updateData });
    } else {
      const createData: EmployeeInput = {
        name:     fd.get('name') as string,
        username: fd.get('username') as string,
        password: fd.get('password') as string,
        role:     fd.get('role') as EmployeeInput['role'],
        phone:    (fd.get('phone') as string) || undefined,
        email:    (fd.get('email') as string) || undefined,
      };
      createMutation.mutate({ data: createData });
    }
  };

  const toggleStatus = (emp: Employee) => {
    const newStatus = emp.status === 'active' ? 'inactive' : 'active';
    updateMutation.mutate({ id: emp.id, data: { status: newStatus as any } });
  };

  const filtered = employees.filter(e => {
    const matchSearch = !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.username.toLowerCase().includes(search.toLowerCase());
    const matchRole = !roleFilter || e.role.toUpperCase() === roleFilter;
    return matchSearch && matchRole;
  });

  const active   = employees.filter(e => e.status === 'active').length;
  const managers = employees.filter(e => e.role.toUpperCase() === 'MANAGER').length;
  const cashiers = employees.filter(e => e.role.toUpperCase() === 'CASHIER').length;

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Employee Management</h1>
          <p className="text-muted-foreground mt-1">Manage your staff and access control</p>
        </div>
        <Button className="gap-2" onClick={() => { setEditingEmployee(null); setIsFormOpen(true); }}>
          <Plus className="w-4 h-4" />
          Add Employee
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Staff"  value={employees.length} icon={Users}      iconBg="bg-blue-50"   iconColor="text-blue-600"   format="number" />
        <StatCard title="Active"       value={active}           icon={UserCheck}  iconBg="bg-green-50"  iconColor="text-green-600"  format="number" />
        <StatCard title="Managers"     value={managers}         icon={UserCog}    iconBg="bg-purple-50" iconColor="text-purple-600" format="number" />
        <StatCard title="Cashiers"     value={cashiers}         icon={ShieldCheck} iconBg="bg-amber-50" iconColor="text-amber-600"  format="number" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or username…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Roles</SelectItem>
            {ROLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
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
          <Users className="w-12 h-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-semibold text-muted-foreground">No employees found</p>
          <p className="text-sm text-muted-foreground/60 mt-1">Add your first team member to get started.</p>
          <Button className="mt-4 gap-2" onClick={() => setIsFormOpen(true)}>
            <Plus className="w-4 h-4" /> Add Employee
          </Button>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Employee</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Username</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contact</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(emp => (
                  <tr key={emp.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar name={emp.name} role={emp.role} />
                        <div>
                          <p className="font-semibold text-sm">{emp.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Joined {new Date(emp.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-sm bg-muted px-2 py-0.5 rounded">@{emp.username}</span>
                    </td>
                    <td className="px-5 py-4"><RoleBadge role={emp.role} /></td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        {emp.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="w-3 h-3" />{emp.phone}
                          </div>
                        )}
                        {emp.email && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Mail className="w-3 h-3" />{emp.email}
                          </div>
                        )}
                        {!emp.phone && !emp.email && <span className="text-xs text-muted-foreground/50">—</span>}
                      </div>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={emp.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setEditingEmployee(emp); setIsFormOpen(true); }}>
                            <Edit className="w-4 h-4 mr-2" /> Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toggleStatus(emp)}>
                            <UserX className="w-4 h-4 mr-2" />
                            {emp.status === 'active' ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => setDeletingEmployee(emp)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Remove Employee
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-muted/30 border-t border-border text-sm text-muted-foreground">
            {filtered.length} employee{filtered.length !== 1 ? 's' : ''} · {active} active
          </div>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={open => { setIsFormOpen(open); if (!open) setEditingEmployee(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input id="name" name="name" required defaultValue={editingEmployee?.name} placeholder="Ravi Kumar" />
              </div>
              {/* Username & Password — only for new employees */}
              {!editingEmployee && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="username">Username *</Label>
                    <Input id="username" name="username" required placeholder="ravi" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <Input id="password" name="password" type="password" required placeholder="••••••••" />
                  </div>
                </>
              )}
              {editingEmployee && (
                <div className="col-span-2 p-3 rounded-xl bg-muted/50 border border-border text-sm text-muted-foreground">
                  Username <span className="font-mono font-semibold text-foreground">@{editingEmployee.username}</span> cannot be changed. Password changes are handled separately.
                </div>
              )}
              <div className="space-y-2 col-span-2">
                <Label htmlFor="role">Role *</Label>
                <Select name="role" required defaultValue={editingEmployee?.role?.toLowerCase() ?? ''}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map(r => <SelectItem key={r} value={r.toLowerCase()}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={editingEmployee?.phone || ''} placeholder="9876543210" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" defaultValue={editingEmployee?.email || ''} placeholder="ravi@amutham.com" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => { setIsFormOpen(false); setEditingEmployee(null); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingEmployee ? 'Update Employee' : 'Add Employee'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deletingEmployee} onOpenChange={open => { if (!open) setDeletingEmployee(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Employee?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deletingEmployee?.name}</strong> (@{deletingEmployee?.username}) from the system. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => deletingEmployee && deleteMutation.mutate({ id: deletingEmployee.id })}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
