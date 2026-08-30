import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import UsersTanstackTable from '@/components/custom/users-table';
import { ShieldAlert } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Admin Management',
  description: 'Manage users, roles, and administrative settings.',
};

export default async function AdminPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/sign-in');
  }

  if (session.user.role !== 'admin') {
    redirect('/dashboard');
  }

  return (
    <div className="container mx-auto space-y-6 px-4 py-8 max-w-7xl">
      <div className="flex items-center justify-between border-b pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <ShieldAlert className="h-8 w-8 text-primary" />
            Admin Control Center
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage registered users, modify permissions, and monitor user statuses.
          </p>
        </div>
      </div>

      <UsersTanstackTable />
    </div>
  );
}


