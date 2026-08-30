'use client';

import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { authClient } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LogOutIcon } from 'lucide-react';
import { toast } from '@/components/ui/toast';
import { useAuthInfo } from './auth-query-provider';
import { cn } from '@/lib/utils';

const MotionButton = motion.create(Button);

interface SignOutBtnProps {
  className?: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive';
  size?: 'default' | 'xs' | 'sm' | 'lg' | 'icon';
  showIcon?: boolean;
  label?: string;
}

export default function SignOutBtn({
  className,
  variant = 'destructive',
  size = 'default',
  showIcon = true,
  label = 'Sign Out',
}: SignOutBtnProps) {
  const router = useRouter();
  const auth = useAuthInfo();
  const queryClient = useQueryClient();

  const signOut = async () => {
    await authClient.signOut();
  };

  const sessionExists = auth?.data?.session;

  const signOutMutation = useMutation({
    mutationFn: signOut,
    onError: (error) => {
      toast.add({
        title: 'Sign Out failed',
        description: (error.message as string) || 'An error occurred during sign out.',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['betterAuth'] });
      router.push('/sign-in');
    },
  });

  if (!sessionExists) return null;

  return (
    <MotionButton
      variant={variant}
      size={size}
      className={cn('cursor-pointer', className)}
      onClick={() => signOutMutation.mutate()}
      whileTap={{ scale: 0.96 }}
      whileHover={{ scale: 1.02 }}
      disabled={signOutMutation.isPending}
    >
      {signOutMutation.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        showIcon && <LogOutIcon data-icon="inline-start" />
      )}
      <span>{signOutMutation.isPending ? 'Signing out...' : label}</span>
    </MotionButton>
  );
}
