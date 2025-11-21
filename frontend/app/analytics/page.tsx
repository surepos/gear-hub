'use client';

import { SidebarDashboard } from '@/components/UI/Dashboard';
import { useState, useEffect } from 'react';
import { getUser } from '@/actions/auth';
import {
  IconCalendar,
  IconClock,
  IconTrendingUp,
  IconTrendingDown,
  IconPackage,
  IconCheck,
  IconMapPin,
  IconCalendarClock,
  IconUserCheck,
} from '@tabler/icons-react';
import { cn } from '@/lib/utils';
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

interface AnalyticsData {
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  totalEquipmentUsed: number;
  averageBookingDuration: number;
  mostUsedEquipment: string;
  bookingTrends: {
    thisMonth: number;
    lastMonth: number;
    growth: number;
  };
  statusBreakdown: {
    reserved: number;
    'checked-out': number;
    returned: number;
  };
  monthlyBookings: Array<{
    month: string;
    count: number;
  }>;
}

export default function Analytics() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
        calculateAnalytics(userBookings);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateAnalytics = (bookings: Booking[]) => {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    // Basic counts
    const totalBookings = bookings.length;
    const activeBookings = bookings.filter(
      (b) => b.status === 'reserved' || b.status === 'checked-out'
    ).length;
    const completedBookings = bookings.filter(
      (b) => b.status === 'returned'
    ).length;
    const totalEquipmentUsed = bookings.reduce((sum, b) => sum + b.quantity, 0);

    // Average booking duration
    const durations = bookings
      .filter((b) => b.status === 'returned')
      .map((b) => {
        const pickup = new Date(b.pickup_date);
        const returnDate = new Date(b.return_date);
        return Math.ceil(
          (returnDate.getTime() - pickup.getTime()) / (1000 * 60 * 60 * 24)
        );
      });
    const averageBookingDuration =
      durations.length > 0
        ? Math.round(
            durations.reduce((sum, d) => sum + d, 0) / durations.length
          )
        : 0;

    // Most used equipment
    const equipmentCounts = bookings.reduce((acc, b) => {
      const name = b.equipment?.name || 'Unknown';
      acc[name] = (acc[name] || 0) + b.quantity;
      return acc;
    }, {} as Record<string, number>);
    const mostUsedEquipment =
      Object.entries(equipmentCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ||
      'None';

    // Booking trends
    const thisMonthBookings = bookings.filter(
      (b) => new Date(b.created_at) >= thisMonth
    ).length;
    const lastMonthBookings = bookings.filter((b) => {
      const created = new Date(b.created_at);
      return created >= lastMonth && created <= lastMonthEnd;
    }).length;
    const growth =
      lastMonthBookings > 0
        ? Math.round(
            ((thisMonthBookings - lastMonthBookings) / lastMonthBookings) * 100
          )
        : thisMonthBookings > 0
        ? 100
        : 0;

    // Status breakdown
    const statusBreakdown = bookings.reduce(
      (acc, b) => {
        acc[b.status as keyof typeof acc] =
          (acc[b.status as keyof typeof acc] || 0) + 1;
        return acc;
      },
      { reserved: 0, 'checked-out': 0, returned: 0 }
    );

    // Monthly bookings (last 6 months)
    const monthlyBookings = [];
    for (let i = 5; i >= 0; i--) {
      const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const count = bookings.filter((b) => {
        const created = new Date(b.created_at);
        return created >= month && created <= monthEnd;
      }).length;
      monthlyBookings.push({
        month: month.toLocaleDateString('en-US', {
          month: 'short',
          year: '2-digit',
        }),
        count,
      });
    }

    setAnalytics({
      totalBookings,
      activeBookings,
      completedBookings,
      totalEquipmentUsed,
      averageBookingDuration,
      mostUsedEquipment,
      bookingTrends: {
        thisMonth: thisMonthBookings,
        lastMonth: lastMonthBookings,
        growth,
      },
      statusBreakdown,
      monthlyBookings,
    });
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  if (isLoading) {
    return (
      <SidebarDashboard>
        <div>
          <div className="mb-8 flex flex-col gap-2">
            <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
              Usage Analytics
            </p>
            <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
              Track your equipment usage patterns and insights
            </p>
          </div>

          <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
            {/* Key Metrics Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-neutral-200 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <Skeleton height={16} width={100} className="mb-2" />
                      <Skeleton height={32} width={60} />
                    </div>
                    <div className="w-12 h-12 bg-gray-100 rounded-lg">
                      <Skeleton height={48} width={48} className="rounded-lg" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Growth and Trends Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="bg-white rounded-xl border border-neutral-200 p-6">
                <Skeleton height={24} width={140} className="mb-4" />
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Skeleton height={16} width={80} className="mb-1" />
                    <Skeleton height={32} width={40} className="mb-1" />
                    <Skeleton height={16} width={120} />
                  </div>
                  <div className="flex items-center">
                    <Skeleton height={24} width={24} className="rounded mr-2" />
                    <Skeleton height={20} width={50} />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-neutral-200 p-6">
                <Skeleton height={24} width={160} className="mb-4" />
                <div className="flex items-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg mr-4">
                    <Skeleton height={48} width={48} className="rounded-lg" />
                  </div>
                  <div className="flex-1">
                    <Skeleton height={20} width={120} className="mb-1" />
                    <Skeleton height={16} width={180} />
                  </div>
                </div>
              </div>
            </div>

            {/* Status Breakdown and Monthly Activity Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="bg-white rounded-xl border border-neutral-200 p-6">
                <Skeleton height={24} width={120} className="mb-4" />
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Skeleton
                          height={12}
                          width={12}
                          className="rounded-full mr-3"
                        />
                        <Skeleton height={16} width={80} />
                      </div>
                      <Skeleton height={16} width={20} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-neutral-200 p-6">
                <Skeleton height={24} width={140} className="mb-4" />
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between">
                      <Skeleton height={16} width={60} />
                      <div className="flex items-center">
                        <div className="w-20 h-2 bg-gray-200 rounded-full mr-3">
                          <Skeleton
                            height={8}
                            width={index * 15 + 30}
                            className="rounded-full"
                          />
                        </div>
                        <Skeleton height={16} width={20} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Bookings Skeleton */}
            <div className="bg-white rounded-xl border border-neutral-200 p-6">
              <Skeleton height={24} width={140} className="mb-4" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-gray-100 rounded-lg mr-3">
                        <Skeleton
                          height={40}
                          width={40}
                          className="rounded-lg"
                        />
                      </div>
                      <div>
                        <Skeleton height={16} width={120} className="mb-1" />
                        <Skeleton height={12} width={80} />
                      </div>
                    </div>
                    <Skeleton height={20} width={80} className="rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </SkeletonTheme>
        </div>
      </SidebarDashboard>
    );
  }

  if (!analytics) {
    return (
      <SidebarDashboard>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            No Analytics Data
          </h2>
          <p className="text-gray-600">
            Start making bookings to see your usage analytics.
          </p>
        </div>
      </SidebarDashboard>
    );
  }

  return (
    <SidebarDashboard>
      <div>
        <div className="mb-8 flex flex-col gap-2">
          <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
            Usage Analytics
          </p>
          <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
            Track your equipment usage patterns and insights
          </p>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Bookings
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {analytics.totalBookings}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <IconCalendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Active Bookings
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {analytics.activeBookings}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <IconUserCheck className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Equipment Used
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {analytics.totalEquipmentUsed}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <IconPackage className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Avg Duration
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {analytics.averageBookingDuration} days
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <IconClock className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Growth and Trends */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Booking Growth
            </h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">This Month</p>
                <p className="text-2xl font-bold text-gray-900">
                  {analytics.bookingTrends.thisMonth}
                </p>
                <p className="text-sm text-gray-600">
                  vs {analytics.bookingTrends.lastMonth} last month
                </p>
              </div>
              <div className="flex items-center">
                {analytics.bookingTrends.growth >= 0 ? (
                  <IconTrendingUp className="w-6 h-6 text-green-600 mr-2" />
                ) : (
                  <IconTrendingDown className="w-6 h-6 text-red-600 mr-2" />
                )}
                <span
                  className={cn(
                    'text-sm font-medium',
                    analytics.bookingTrends.growth >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  )}>
                  {analytics.bookingTrends.growth > 0 ? '+' : ''}
                  {analytics.bookingTrends.growth}%
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Most Used Equipment
            </h3>
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mr-4">
                <IconPackage className="w-6 h-6 text-gray-600" />
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-900">
                  {analytics.mostUsedEquipment}
                </p>
                <p className="text-sm text-gray-600">
                  Your most frequently booked equipment
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Booking Status
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">
                    Reserved
                  </span>
                </div>
                <span className="text-sm font-bold text-gray-900">
                  {analytics.statusBreakdown.reserved}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">
                    Checked Out
                  </span>
                </div>
                <span className="text-sm font-bold text-gray-900">
                  {analytics.statusBreakdown['checked-out']}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">
                    Returned
                  </span>
                </div>
                <span className="text-sm font-bold text-gray-900">
                  {analytics.statusBreakdown.returned}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Monthly Activity
            </h3>
            <div className="space-y-3">
              {analytics.monthlyBookings.map((month, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    {month.month}
                  </span>
                  <div className="flex items-center">
                    <div className="w-20 h-2 bg-gray-200 rounded-full mr-3">
                      <div
                        className="h-2 bg-blue-500 rounded-full"
                        style={{
                          width: `${Math.max(
                            10,
                            (month.count /
                              Math.max(
                                ...analytics.monthlyBookings.map(
                                  (m) => m.count
                                ),
                                1
                              )) *
                              100
                          )}%`,
                        }}></div>
                    </div>
                    <span className="text-sm font-bold text-gray-900 w-8 text-right">
                      {month.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Recent Bookings
          </h3>
          <div className="space-y-3">
            {bookings.slice(0, 5).map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
                    {booking.status === 'reserved' && (
                      <IconCalendarClock className="w-5 h-5 text-yellow-600" />
                    )}
                    {booking.status === 'checked-out' && (
                      <IconMapPin className="w-5 h-5 text-blue-600" />
                    )}
                    {booking.status === 'returned' && (
                      <IconCheck className="w-5 h-5 text-green-600" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {booking.equipment?.name || 'Unknown Equipment'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(booking.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={cn(
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                      booking.status === 'reserved' &&
                        'bg-yellow-100 text-yellow-800',
                      booking.status === 'checked-out' &&
                        'bg-blue-100 text-blue-800',
                      booking.status === 'returned' &&
                        'bg-green-100 text-green-800'
                    )}>
                    {booking.status.replace('-', ' ').toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SidebarDashboard>
  );
}
