'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/ui/toast';
import { UserCheck, Loader2 } from 'lucide-react';

interface ImpersonateUserProps {
  userId: string;
  userName?: string;
}

export default function ImpersonateUser({ userId, userName }: ImpersonateUserProps) {
  const [isImpersonating, setIsImpersonating] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  const handleImpersonateUser = async () => {
    try {
      setIsImpersonating(true);
      await authClient.admin.impersonateUser(
        { userId },
        {
          onSuccess: () => {
            toast.add({
              title: 'Impersonation started',
              description: `Now acting as ${userName || 'user'}`,
            });
            queryClient.invalidateQueries({ queryKey: ['betterAuth'] });
            router.push('/dashboard');
          },
          onError: (context) => {
            setIsImpersonating(false);
            toast.add({
              title: 'Impersonation failed',
              description: context.error.message || 'Unable to impersonate user.',
            });
          },
        }
      );
    } catch (error) {
      setIsImpersonating(false);
      console.error('Failed to impersonate user:', error);
    }
  };

  return (
    <Button
      onClick={handleImpersonateUser}
      disabled={isImpersonating}
      variant="ghost"
      size="icon-sm"
      aria-label="Impersonate user"
      className="text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
    >
      {isImpersonating ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <UserCheck className="size-3.5" />
      )}
    </Button>
  );
}
