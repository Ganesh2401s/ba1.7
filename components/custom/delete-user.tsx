'use client';

import { Trash2, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/components/ui/toast';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function DeleteUser({
  userId,
  userName = 'this user',
}: {
  userId: string;
  userName?: string;
}) {
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const queryClient = useQueryClient();

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${userName}? This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setIsDeleting(true);
      await authClient.admin.removeUser(
        { userId },
        {
          onSuccess: () => {
            setIsDeleting(false);
            toast.add({ title: 'User deleted successfully' });
            queryClient.invalidateQueries({ queryKey: ['users'] });
          },
          onError: (ctx) => {
            setIsDeleting(false);
            toast.add({
              title: 'Failed to delete user',
              description: ctx.error.message || 'An error occurred.',
            });
          },
        }
      );
    } catch (error) {
      setIsDeleting(false);
      console.error('Error deleting user:', error);
    }
  };

  return (
    <Button
      onClick={handleDelete}
      disabled={isDeleting}
      variant="ghost"
      size="icon-sm"
      aria-label="Delete user"
      className={cn(
        'text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors',
        isDeleting ? 'opacity-50 pointer-events-none' : ''
      )}
    >
      {isDeleting ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <Trash2 className="size-3.5" />
      )}
    </Button>
  );
}
