'use client';

import { useState } from 'react';
import { toast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Edit2, Shield, User, Check, Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

const availableRoles = [
  { label: 'Admin', value: 'admin', description: 'Full system & user access' },
  { label: 'User', value: 'user', description: 'Standard user access' },
  { label: 'Doctor', value: 'doctor', description: 'Healthcare provider access' },
  { label: 'Patient', value: 'patient', description: 'Patient access' },
];

export default function UserRoleEdit({
  userID,
  currentRole = 'user',
  className,
}: {
  userID: string;
  currentRole?: string;
  className?: string;
}) {
  const [isUpdating, setIsUpdating] = useState(false);
  const queryClient = useQueryClient();

  const handleRoleChange = async (newRole: string) => {
    if (newRole === currentRole) return;

    try {
      setIsUpdating(true);
      await authClient.admin.setRole(
        {
          userId: userID,
          role: newRole as any,
        },
        {
          onSuccess: () => {
            toast.add({ title: `Role updated to ${newRole}` });
            queryClient.invalidateQueries({ queryKey: ['users'] });
            setIsUpdating(false);
          },
          onError: (ctx) => {
            setIsUpdating(false);
            toast.add({
              title: 'Role update failed',
              description: ctx.error.message || 'Could not change user role.',
            });
          },
        }
      );
    } catch (error) {
      setIsUpdating(false);
      console.error('Error changing user role:', error);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex size-7 cursor-pointer items-center justify-center rounded-lg border border-border/50 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30',
          className
        )}
        aria-label="Change user role"
        disabled={isUpdating}
      >
        {isUpdating ? (
          <Loader2 className="size-3.5 animate-spin text-primary" />
        ) : (
          <Edit2 className="size-3.5" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48 p-1.5 shadow-lg">
        <DropdownMenuLabel className="px-2 py-1 text-xs font-semibold text-muted-foreground">
          Change Role
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availableRoles.map((role) => (
          <DropdownMenuItem
            key={role.value}
            className="flex cursor-pointer items-center justify-between px-2 py-1.5 text-xs"
            onClick={() => handleRoleChange(role.value)}
          >
            <div className="flex items-center gap-2">
              {role.value === 'admin' ? (
                <Shield className="size-3.5 text-primary" />
              ) : (
                <User className="size-3.5 text-muted-foreground" />
              )}
              <span className="font-medium">{role.label}</span>
            </div>
            {currentRole === role.value && (
              <Check className="size-3.5 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
