'use client';

import { SidebarDashboard } from '@/components/UI/Dashboard';
import { useState, useEffect } from 'react';
import { getUser } from '@/actions/auth';
import Image from 'next/image';
import { IconArchive, IconCalendar, IconClock } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import DropdownInput from '@/components/UI/DropDownInput';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

interface Booking {
  id: string;
  user_id: string;
  equipment_id: string;
  quantity: number;
  pickup_date: string;
  pickup_time: string;
  return_date: string;
  return_time: string;
  status: string;
  created_at: string;
  updated_at: string;
  equipment?: {
    name: string;
    image_url?: string;
    category_id: string;
  };
}

export default function Bookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'reserved' | 'checked-out'>(
    'all'
  );
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'pickup' | 'return'
  >('newest');

  const fetchBookings = async () => {
    try {
      const { user } = await getUser();
      if (!user?.id) return;

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings/user/${user.id}`
      );

      if (response.ok) {
        const userBookings: Booking[] = await response.json();
        setBookings(userBookings);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const filteredAndSortedBookings = bookings
    .filter((booking) => {
      if (filter === 'all') return true;
      return booking.status === filter;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case 'oldest':
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        case 'pickup':
          return (
            new Date(a.pickup_date).getTime() -
            new Date(b.pickup_date).getTime()
          );
        case 'return':
          return (
            new Date(a.return_date).getTime() -
            new Date(b.return_date).getTime()
          );
        default:
          return 0;
      }
    });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'reserved':
        return 'bg-yellow-100 text-yellow-800 border-yellow-500';
      case 'checked-out':
        return 'bg-blue-100 text-blue-800 border-blue-500';
      case 'returned':
        return 'bg-green-100 text-green-800 border-green-500';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-500';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <SidebarDashboard>
        <div>
          <div className="flex justify-between items-center mb-8">
            <div className="flex flex-col gap-3 w-full">
              <div className="flex w-full flex-row items-center justify-between">
                <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
                  My Bookings
                </p>
               
              </div>
              <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
                Manage your equipment reservations and checkouts
              </p>
            </div>
          </div>

          <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-neutral-200 p-6">
                  <div className="flex items-start gap-4">
                    {/* Equipment Image Skeleton */}
                    <div className="w-20 h-20 relative flex-shrink-0">
                      <Skeleton height={80} width={80} className="rounded-lg" />
                    </div>

                    {/* Booking Details Skeleton */}
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          {/* Equipment Name */}
                          <Skeleton height={24} width={180} className="mb-2" />
                          {/* Quantity */}
                          <Skeleton height={16} width={80} />
                        </div>
                        {/* Status Badge */}
                        <Skeleton
                          height={24}
                          width={90}
                          className="rounded-lg"
                        />
                      </div>

                      {/* Date and Time Information Skeleton */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          {/* Pickup Date */}
                          <div className="flex items-center gap-2">
                            <Skeleton
                              height={16}
                              width={16}
                              className="rounded"
                            />
                            <Skeleton height={16} width={50} />
                            <Skeleton height={16} width={100} />
                          </div>
                          {/* Pickup Time */}
                          <div className="flex items-center gap-2">
                            <Skeleton
                              height={16}
                              width={16}
                              className="rounded"
                            />
                            <Skeleton height={16} width={40} />
                            <Skeleton height={16} width={60} />
                          </div>
                        </div>

                        <div className="space-y-2">
                          {/* Return Date */}
                          <div className="flex items-center gap-2">
                            <Skeleton
                              height={16}
                              width={16}
                              className="rounded"
                            />
                            <Skeleton height={16} width={50} />
                            <Skeleton height={16} width={100} />
                          </div>
                          {/* Return Time */}
                          <div className="flex items-center gap-2">
                            <Skeleton
                              height={16}
                              width={16}
                              className="rounded"
                            />
                            <Skeleton height={16} width={40} />
                            <Skeleton height={16} width={60} />
                          </div>
                        </div>
                      </div>

                      {/* Booking Info Skeleton */}
                      <div className="mt-4 pt-4 border-t border-neutral-200">
                        <div className="flex justify-between items-center">
                          <Skeleton height={20} width={200} />
                          <Skeleton height={20} width={150} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SkeletonTheme>
        </div>
      </SidebarDashboard>
    );
  }

  return (
    <SidebarDashboard>
      <div>
        <div className="flex justify-between items-center mb-8">
          <div className="flex flex-col gap-3 w-full">
            <div className="flex w-full flex-row items-center justify-between">
              <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
                My Bookings
              </p>
              <div className="flex w-1/3 gap-3">
                <DropdownInput
                  value={filter}
                  onChange={(newFilter) =>
                    setFilter(newFilter as 'all' | 'reserved' | 'checked-out')
                  }
                  options={[
                    { value: 'all', label: 'All Bookings' },
                    { value: 'reserved', label: 'Reserved' },
                    { value: 'checked-out', label: 'Checked Out' },
                    { value: 'returned', label: 'Returned' },
                  ]}
                />
                <DropdownInput
                  value={sortBy}
                  onChange={(newSort) =>
                    setSortBy(
                      newSort as 'newest' | 'oldest' | 'pickup' | 'return'
                    )
                  }
                  options={[
                    { value: 'newest', label: 'Newest First' },
                    { value: 'oldest', label: 'Oldest First' },
                    { value: 'pickup', label: 'Pickup Date' },
                    { value: 'return', label: 'Return Date' },
                  ]}
                />
              </div>
            </div>
            <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
              Manage your equipment reservations and checkouts
            </p>
          </div>
        </div>

        {filteredAndSortedBookings.length === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center py-12">
            <div className="w-26 h-26 bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <IconArchive className="w-12 h-12 text-white" />
            </div>
            <p className="text-xl font-semibold text-neutral-800">
              No Bookings Found
            </p>
           
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAndSortedBookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-white rounded-xl border border-neutral-200 p-6">
                <div className="flex items-start gap-4">
                  {/* Equipment Image */}
                  <div className="w-20 h-20 relative flex-shrink-0">
                    <Image
                      src={
                        booking.equipment?.image_url ||
                        '/placeholder-equipment.png'
                      }
                      alt={booking.equipment?.name || 'Equipment'}
                      fill
                      className="object-contain rounded-lg bg-gray-50 p-2"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = '/placeholder-equipment.png';
                      }}
                    />
                  </div>

                  {/* Booking Details */}
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-1">
                          {booking.equipment?.name || 'Unknown Equipment'}
                        </h3>
                        <p className="text-neutral-800 text-sm leading-[16px] tracking-[0.5%]">
                          Quantity: {booking.quantity}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'px-3 py-1 rounded-lg text-xs font-medium border',
                            getStatusColor(booking.status)
                          )}>
                          {booking.status.replace('-', ' ').toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Date and Time Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <IconCalendar className="w-4 h-4 text-blue-600" />
                          <span className="text-neutral-800 text-sm leading-[16px] tracking-[0.5%]">
                            Pickup:
                          </span>
                          <span className="font-medium text-neutral-600 text-sm leading-[16px] tracking-[0.5%]">
                            {formatDate(booking.pickup_date)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <IconClock className="w-4 h-4 text-blue-600" />
                          <span className="text-neutral-800 text-sm leading-[16px] tracking-[0.5%]">
                            Time:
                          </span>
                          <span className="font-medium text-neutral-600 text-sm leading-[16px] tracking-[0.5%]">
                            {formatTime(booking.pickup_time)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <IconCalendar className="w-4 h-4 text-green-600" />
                          <span className="text-neutral-800 text-sm leading-[16px] tracking-[0.5%]">
                            Return:
                          </span>
                          <span className="font-medium text-neutral-600 text-sm leading-[16px] tracking-[0.5%]">
                            {formatDate(booking.return_date)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <IconClock className="w-4 h-4 text-green-600" />
                          <span className="text-neutral-800 text-sm leading-[16px] tracking-[0.5%]">
                            Time:
                          </span>
                          <span className="font-medium text-neutral-600 text-sm leading-[16px] tracking-[0.5%]">
                            {formatTime(booking.return_time)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Booking Info */}
                    <div className="mt-4 pt-4 border-t border-neutral-200">
                      <div className="flex justify-between items-center text-sm text-neutral-600">
                        <span>Booking ID: {booking.id}</span>
                        <span>Created: {formatDate(booking.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SidebarDashboard>
  );
}
