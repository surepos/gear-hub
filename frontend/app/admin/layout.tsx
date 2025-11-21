'use client';
import { SidebarDashboard } from '@/components/UI/Dashboard';
import { getUser } from '@/actions/auth';
import { isAdmin } from '@/utils/admin';
import { redirect } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AdminDashboard } from '@/components/UI/AdminDashboard';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAdmin = async () => {
      const { user } = await getUser();

      if (!user?.email || !isAdmin(user.email)) {
        redirect('/unauthor');
      }

      setIsLoading(false);
    };

    checkAdmin();
  }, []);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return <AdminDashboard>{children}</AdminDashboard>;
}
