'use client';
import React, { useState } from 'react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/UI/Sidebar';
import {
  IconCalendarCheck,
  IconFileReport,
  IconLayoutDashboardFilled,
  IconLogout,
  IconTools,
  IconUserFilled,
  IconUsers,
} from '@tabler/icons-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { images } from '@/constants';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from '@/actions/auth';
import Link from 'next/link';
import AdminNavbar from '@/components/UI/AdminNavbar';

export function AdminDashboard({ children }: { children: React.ReactNode }) {
  const links = [
    {
      label: 'Dashboard',
      href: '/admin',
      icon: (
        <IconLayoutDashboardFilled className="h-8 w-8 pl-3 shrink-0 text-neutral-200" />
      ),
    },
    {
      label: 'Equipment',
      href: '/admin/equipment',
      icon: <IconTools className="h-8 w-8 pl-3  shrink-0 text-neutral-200" />,
    },
    {
      label: 'Reservations',
      href: '/admin/reservation',
      icon: (
        <IconCalendarCheck className="h-8 w-8 pl-3 shrink-0 text-neutral-200" />
      ),
    },
    {
      label: 'History',
      href: '/admin/history',
      icon: (
        <IconFileReport className="h-8 w-8 pl-3  shrink-0 text-neutral-200" />
      ),
    },
    {
      label: 'Users',
      href: '/admin/users',
      icon: (
        <IconUserFilled className="h-8 w-8 pl-3  shrink-0 text-neutral-200" />
      ),
    },
  ];

  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const getActiveLinkIndex = () => {
    return links.findIndex((link) => {
      if (link.href === '/admin') {
        return pathname === '/admin';
      }
      return pathname.startsWith(link.href);
    });
  };

  const activeLink = getActiveLinkIndex();
  console.log(activeLink);
  return (
    <div className={cn('grid grid-cols-[auto_1fr] h-[97.5vh] m-2')}>
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="justify-between gap-10">
          <div className="flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
            {open ? <Logo /> : <LogoIcon />}
            <div className="mt-8 flex flex-col gap-2">
              {links.map((link, idx) => (
                <SidebarLink
                  key={idx}
                  link={link}
                  active={idx === activeLink}
                />
              ))}
            </div>
          </div>
          <div>
            <SidebarLink
              link={{
                label: 'Logout',
                active: false,
                icon: (
                  <IconLogout className="h-8 w-8 pl-3 shrink-0 text-white" />
                ),
                onClick: () => {
                  signOut();
                },
              }}
            />
          </div>
        </SidebarBody>
      </Sidebar>
      <Dashboard>{children}</Dashboard>
    </div>
  );
}
export const Logo = () => {
  return (
    <Link
      href="/"
      className="relative z-20 flex items-center space-x-2 py-1 text-sm font-normal text-black h-10">
      <div className="flex items-center bg-white rounded-xl p-1.5 h-10 w-10 shrink-0">
        <Image src={images.logo} className="w-full" alt="Logo" />
      </div>
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-bold whitespace-pre text-white font-logo text-2xl">
        GearHub
      </motion.span>
    </Link>
  );
};
export const LogoIcon = () => {
  return (
    <Link
      href="/"
      className="relative z-20 flex items-center space-x-2 p-1.5 h-10 w-10 text-sm font-normal text-black bg-white rounded-xl shrink-0">
      <Image src={images.logo} className="w-full" alt="Logo" />
    </Link>
  );
};

const Dashboard = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex flex-1 flex-col bg-white overflow-auto relative dashboard-content">
      <div className="sticky top-0 z-50 bg-white">
        <AdminNavbar />
      </div>
      <div className="flex h-full w-full flex-1 flex-col gap-2 rounded-tl-2xl bg-white p-2 md:p-8">
        {children}
      </div>
    </div>
  );
};
