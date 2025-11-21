'use client';

import { useState, useEffect } from 'react';
import {
  IconTrendingUp,
  IconUsers,
  IconTools,
  IconCalendar,
  IconClock,
  IconAlertTriangle,
  IconArrowUp,
  IconArrowDown,
  IconMinus,
} from '@tabler/icons-react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

interface Booking {
  id: string;
  user_id: string;
  equipment_id: string;
  quantity: number;
  status: 'reserved' | 'checked-out' | 'returned';
  created_at: string;
  pickup_date: string;
  return_date: string;
  actual_return_date?: string;
  equipment?: {
    name: string;
    image_url?: string;
    category_id?: string;
  };
}

interface Equipment {
  id: string;
  name: string;
  total_quantity: number;
  available_quantity: number;
  image_url?: string;
  category_id?: string;
}

interface AnalyticsData {
  totalBookings: number;
  totalUsers: number;
  totalEquipment: number;
  bookingsByStatus: {
    reserved: number;
    'checked-out': number;
    returned: number;
  };
  popularEquipment: Array<{
    name: string;
    bookings: number;
    utilization: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    bookings: number;
    returns: number;
  }>;
  averageReturnTime: number;
  overdueBookings: number;
  equipmentUtilization: number;
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      // Fetch bookings data
      const bookingsResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings`
      );
      const bookingsData = await bookingsResponse.json();

      // Fetch equipment data
      const equipmentResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/equipment`
      );
      const equipmentData = await equipmentResponse.json();

      // Process analytics data
      const processedAnalytics = processAnalyticsData(
        bookingsData,
        equipmentData
      );
      setAnalytics(processedAnalytics);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (
    bookings: Booking[],
    equipment: Equipment[]
  ): AnalyticsData => {
    const totalBookings = bookings?.length || 0;
    const uniqueUsers = new Set(bookings?.map((b) => b.user_id) || []).size;
    const totalEquipment = Array.isArray(equipment) ? equipment.length : 0;

    // Bookings by status
    const bookingsByStatus = (bookings || []).reduce(
      (acc, booking) => {
        acc[booking.status] = (acc[booking.status] || 0) + 1;
        return acc;
      },
      { reserved: 0, 'checked-out': 0, returned: 0 }
    );

    // Popular equipment
    const equipmentBookings = (bookings || []).reduce(
      (
        acc: Record<string, { bookings: number; totalQuantity: number }>,
        booking
      ) => {
        const equipmentName = booking.equipment?.name || 'Unknown';
        if (!acc[equipmentName]) {
          acc[equipmentName] = { bookings: 0, totalQuantity: 0 };
        }
        acc[equipmentName].bookings += booking.quantity;
        return acc;
      },
      {}
    );

    const popularEquipment = Object.entries(equipmentBookings)
      .map(
        ([name, data]: [
          string,
          { bookings: number; totalQuantity: number }
        ]) => ({
          name,
          bookings: data.bookings,
          utilization: Math.min(
            (data.bookings / (data.totalQuantity || 1)) * 100,
            100
          ),
        })
      )
      .sort((a, b) => b.bookings - a.bookings)
      .slice(0, 5);

    // Monthly trends (last 6 months)
    const monthlyTrends = generateMonthlyTrends(bookings || []);

    // Average return time
    const returnedBookings = (bookings || []).filter(
      (b) => b.status === 'returned' && b.actual_return_date
    );
    const averageReturnTime =
      returnedBookings.length > 0
        ? returnedBookings.reduce((sum, booking) => {
            const pickupDate = new Date(booking.pickup_date);
            const returnDate = new Date(booking.actual_return_date || '');
            return (
              sum +
              (returnDate.getTime() - pickupDate.getTime()) /
                (1000 * 60 * 60 * 24)
            );
          }, 0) / returnedBookings.length
        : 0;

    // Overdue bookings - checked out items past their return date
    const today = new Date();
    const overdueBookings = (bookings || []).filter((booking) => {
      if (booking.status !== 'checked-out') return false;
      const returnDate = new Date(booking.return_date);
      return returnDate < today;
    }).length;

    // Equipment utilization - use total quantity from all bookings
    const totalEquipmentQuantity = (bookings || []).reduce(
      (sum, b) => sum + (b.quantity || 0),
      0
    );
    const usedQuantity = (bookings || [])
      .filter((b) => b.status === 'checked-out' || b.status === 'returned')
      .reduce((sum, b) => sum + (b.quantity || 0), 0);

    const equipmentUtilization =
      totalEquipmentQuantity > 0
        ? (usedQuantity / totalEquipmentQuantity) * 100
        : 0;

    return {
      totalBookings,
      totalUsers: uniqueUsers,
      totalEquipment,
      bookingsByStatus,
      popularEquipment,
      monthlyTrends,
      averageReturnTime: Math.round(averageReturnTime * 10) / 10,
      overdueBookings,
      equipmentUtilization: Math.round(equipmentUtilization * 10) / 10,
    };
  };

  const generateMonthlyTrends = (bookings: Booking[]) => {
    const months = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthName = date.toLocaleDateString('en-US', { month: 'short' });

      const monthBookings = bookings.filter((booking) => {
        const bookingDate = new Date(booking.created_at);
        return (
          bookingDate.getMonth() === date.getMonth() &&
          bookingDate.getFullYear() === date.getFullYear()
        );
      });

      const monthReturns = bookings.filter((booking) => {
        if (!booking.actual_return_date) return false;
        const returnDate = new Date(booking.actual_return_date);
        return (
          returnDate.getMonth() === date.getMonth() &&
          returnDate.getFullYear() === date.getFullYear()
        );
      });

      months.push({
        month: monthName,
        bookings: monthBookings.length,
        returns: monthReturns.length,
      });
    }

    return months;
  };

  const getTrendIcon = (current: number, previous: number) => {
    if (current > previous)
      return <IconArrowUp className="h-4 w-4 text-green-500" />;
    if (current < previous)
      return <IconArrowDown className="h-4 w-4 text-red-500" />;
    return <IconMinus className="h-4 w-4 text-gray-500" />;
  };

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <Skeleton height={32} width={300} className="rounded-lg" />
              <Skeleton height={32} width={500} className="rounded-lg" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} height={120} className="rounded-2xl" />
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Skeleton height={400} className="rounded-2xl" />
              <Skeleton height={400} className="rounded-2xl" />
            </div>
          </div>
        </SkeletonTheme>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-red-600 text-lg">Error: {error}</p>
          <button
            onClick={fetchAnalytics}
            className="mt-4 px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold text-black tracking-[0.5%] leading-[26px]">
            Analytics Dashboard
          </h1>
          <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
            Key insights and metrics for informed decision making
          </p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-sm text-neutral-600 font-medium">
                Total Bookings
              </p>
              <p className="text-2xl font-bold text-black mt-2">
                {analytics.totalBookings}
              </p>
              <div className="flex items-center gap-1 mt-2">
                {getTrendIcon(
                  analytics.totalBookings,
                  analytics.totalBookings - 10
                )}
                <span className="text-sm text-neutral-500">vs last period</span>
              </div>
            </div>
            <div className="p-3 bg-neutral-800 rounded-lg">
              <IconCalendar className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-sm text-neutral-600 font-medium">
                Active Users
              </p>
              <p className="text-2xl font-bold text-black mt-2">
                {analytics.totalUsers}
              </p>
              <div className="flex items-center gap-1 mt-2">
                {getTrendIcon(analytics.totalUsers, analytics.totalUsers - 5)}
                <span className="text-sm text-neutral-500">vs last period</span>
              </div>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <IconUsers className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-sm text-neutral-600 font-medium">
                Equipment Utilization
              </p>
              <p className="text-2xl font-bold text-black mt-2">
                {analytics.equipmentUtilization}%
              </p>
              <div className="w-full bg-neutral-200 rounded-full h-2 mt-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${analytics.equipmentUtilization}%` }}></div>
              </div>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <IconTools className="h-6 w-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-sm text-neutral-600 font-medium">
                Overdue Returns
              </p>
              <p className="text-2xl font-bold text-black mt-2">
                {analytics.overdueBookings}
              </p>
              {analytics.overdueBookings > 0 && (
                <div className="flex items-center gap-1 mt-2">
                  <IconAlertTriangle className="h-4 w-4 text-red-500" />
                  <span className="text-sm text-red-600">
                    Requires attention
                  </span>
                </div>
              )}
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <IconClock className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Booking Status Distribution */}
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-black mb-4">
            Booking Status Distribution
          </h3>

          {/* Status Overview */}
          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-sm font-medium text-neutral-600">
                  Reserved
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-neutral-600">
                  {analytics.bookingsByStatus.reserved}
                </span>
                <span className="text-xs text-neutral-800">
                  (
                  {Math.round(
                    (analytics.bookingsByStatus.reserved /
                      analytics.totalBookings) *
                      100
                  )}
                  %)
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm font-medium text-neutral-600">
                  Checked Out
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-neutral-600">
                  {analytics.bookingsByStatus['checked-out']}
                </span>
                <span className="text-xs text-neutral-800">
                  (
                  {Math.round(
                    (analytics.bookingsByStatus['checked-out'] /
                      analytics.totalBookings) *
                      100
                  )}
                  %)
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm font-medium text-neutral-600">
                  Returned
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-neutral-600">
                  {analytics.bookingsByStatus.returned}
                </span>
                <span className="text-xs text-neutral-800">
                  (
                  {Math.round(
                    (analytics.bookingsByStatus.returned /
                      analytics.totalBookings) *
                      100
                  )}
                  %)
                </span>
              </div>
            </div>
          </div>

          {/* Progress Bar Visualization */}
          <div className="mb-6">
            <div className="flex h-4 rounded-full overflow-hidden bg-neutral-100">
              <div
                className="bg-orange-500 transition-all duration-500"
                style={{
                  width: `${
                    (analytics.bookingsByStatus.reserved /
                      analytics.totalBookings) *
                    100
                  }%`,
                }}></div>
              <div
                className="bg-blue-500 transition-all duration-500"
                style={{
                  width: `${
                    (analytics.bookingsByStatus['checked-out'] /
                      analytics.totalBookings) *
                    100
                  }%`,
                }}></div>
              <div
                className="bg-green-500 transition-all duration-500"
                style={{
                  width: `${
                    (analytics.bookingsByStatus.returned /
                      analytics.totalBookings) *
                    100
                  }%`,
                }}></div>
            </div>
          </div>

          {/* Status Summary */}
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <div className="text-center">
              <div className="text-xs text-neutral-500 mb-1">Status Health</div>
              <div className="flex items-center justify-center gap-2">
                {(() => {
                  const checkedOutCount =
                    analytics.bookingsByStatus['checked-out'];
                  const overduePercentage =
                    checkedOutCount > 0
                      ? (analytics.overdueBookings / checkedOutCount) * 100
                      : 0;

                  if (overduePercentage > 50) {
                    return (
                      <>
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="text-sm font-medium text-red-600">
                          Needs Attention
                        </span>
                      </>
                    );
                  } else if (analytics.overdueBookings > 0) {
                    return (
                      <>
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        <span className="text-sm font-medium text-yellow-600">
                          Some Overdue
                        </span>
                      </>
                    );
                  } else {
                    return (
                      <>
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm font-medium text-green-600">
                          All Good
                        </span>
                      </>
                    );
                  }
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Popular Equipment */}
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <h3 className="text-lg font-semibold text-black mb-4">
            Most Popular Equipment
          </h3>
          <div className="space-y-4">
            {analytics.popularEquipment.map((equipment, index) => (
              <div
                key={equipment.name}
                className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-neutral-100 rounded-full flex items-center justify-center text-xs font-bold text-neutral-600">
                    {index + 1}
                  </div>
                  <span className="text-sm font-medium text-neutral-600">
                    {equipment.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-neutral-600">
                    {equipment.bookings}
                  </span>
                  <span className="text-xs text-neutral-800">bookings</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Monthly Trends */}
      <div className="bg-white rounded-xl border border-neutral-200 p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-black">Monthly Trends</h3>
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Bookings</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Returns</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-3">
          {analytics.monthlyTrends.map((trend, index) => {
            const maxBookings = Math.max(
              ...analytics.monthlyTrends.map((t) => t.bookings)
            );
            const maxReturns = Math.max(
              ...analytics.monthlyTrends.map((t) => t.returns)
            );
            const bookingHeight =
              maxBookings > 0 ? (trend.bookings / maxBookings) * 100 : 0;
            const returnHeight =
              maxReturns > 0 ? (trend.returns / maxReturns) * 100 : 0;

            return (
              <div key={trend.month} className="text-center">
                <div className="text-sm font-medium text-neutral-600">
                  {trend.month}
                </div>

                {/* Mini Bar Chart */}
                <div className="flex items-end justify-center gap-1 h-16 mb-3">
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className="w-3 bg-blue-500 rounded-t-sm transition-all duration-500 ease-out"
                      style={{
                        height: `${Math.max(bookingHeight, 8)}%`,
                      }}></div>
                    <span className="text-xs font-semibold text-blue-600">
                      {trend.bookings}
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className="w-3 bg-green-500 rounded-t-sm transition-all duration-500 ease-out"
                      style={{ height: `${Math.max(returnHeight, 8)}%` }}></div>
                    <span className="text-xs font-semibold text-green-600">
                      {trend.returns}
                    </span>
                  </div>
                </div>

                {/* Activity Indicator */}
                <div className="flex items-center justify-center">
                  {trend.bookings > 0 || trend.returns > 0 ? (
                    <div className="flex items-center gap-1 px-2 py-1 bg-neutral-100 rounded-full">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-neutral-600">Active</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-2 py-1 bg-neutral-50 rounded-full">
                      <div className="w-1.5 h-1.5 bg-neutral-300 rounded-full"></div>
                      <span className="text-xs text-neutral-400">Quiet</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Stats */}
        <div className="mt-6 pt-4 border-t border-neutral-100">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {analytics.monthlyTrends.reduce(
                  (sum, t) => sum + t.bookings,
                  0
                )}
              </div>
              <div className="text-xs text-neutral-500">Total Bookings</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {analytics.monthlyTrends.reduce((sum, t) => sum + t.returns, 0)}
              </div>
              <div className="text-xs text-neutral-500">Total Returns</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-neutral-800">
                {analytics.monthlyTrends.length > 0
                  ? Math.round(
                      (analytics.monthlyTrends.reduce(
                        (sum, t) => sum + t.returns,
                        0
                      ) /
                        analytics.monthlyTrends.reduce(
                          (sum, t) => sum + t.bookings,
                          0
                        )) *
                        100
                    ) || 0
                  : 0}
                %
              </div>
              <div className="text-xs text-neutral-500">Return Rate</div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Insights */}
      <div className="bg-gradient-to-r rounded-xl border border-neutral-200 p-6">
        <h3 className="text-lg font-semibold text-black mb-4">
          Key Insights & Recommendations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <IconTrendingUp className="h-5 w-5 text-green-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-black">
                  Equipment Utilization
                </p>
                <p className="text-xs text-neutral-600">
                  {analytics.equipmentUtilization > 70
                    ? 'High utilization rate indicates good equipment usage. Consider expanding popular items.'
                    : 'Low utilization suggests potential for better equipment promotion or reallocation.'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <IconClock className="h-5 w-5 text-orange-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-black">
                  Average Return Time
                </p>
                <p className="text-xs text-neutral-600">
                  {analytics.averageReturnTime} days average return time.
                  {analytics.averageReturnTime > 7
                    ? ' Consider implementing shorter booking periods for better turnover.'
                    : ' Good return time indicates efficient equipment circulation.'}
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <IconAlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-black">
                  Overdue Management
                </p>
                <p className="text-xs text-neutral-600">
                  {analytics.overdueBookings > 0
                    ? `${analytics.overdueBookings} overdue returns need immediate attention. Consider automated reminders.`
                    : 'No overdue returns - excellent management!'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <IconUsers className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-black">
                  User Engagement
                </p>
                <p className="text-xs text-neutral-600">
                  {analytics.totalUsers} active users with{' '}
                  {analytics.totalBookings} total bookings.
                  {analytics.totalBookings / analytics.totalUsers > 2
                    ? ' High engagement per user indicates satisfied customers.'
                    : ' Consider user feedback to improve service.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
