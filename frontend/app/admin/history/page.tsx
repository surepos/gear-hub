'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  IconCheck,
  IconCalendar,
  IconTools,
  IconArchive,
  IconCircleCheck,
  IconClock,
} from '@tabler/icons-react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import DropDownInput from '@/components/UI/DropDownInput';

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
  actual_return_date?: string;
  actual_return_time?: string;
  equipment?: {
    name: string;
    image_url?: string;
  };
  profiles?: {
    full_name: string;
    email: string;
  };
}

const statusConfig = {
  reserved: {
    label: 'Reserved',
    color: 'bg-orange-100 text-orange-800 border-orange-500',
    icon: IconClock,
    iconColor: 'text-orange-600',
  },
  'checked-out': {
    label: 'Checked Out',
    color: 'bg-blue-100 text-blue-800 border-blue-500',
    icon: IconCircleCheck,
    iconColor: 'text-blue-600',
  },
  returned: {
    label: 'Returned',
    color: 'bg-green-100 text-green-800 border-green-500',
    icon: IconCheck,
    iconColor: 'text-green-600',
  },
};

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'checked-out', label: 'Checked Out' },
  { value: 'returned', label: 'Returned' },
];

export default function AdminHistoryPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    fetchHistoryBookings();
  }, []);

  useEffect(() => {
    let filtered = bookings;

    // Filter by email search
    if (searchEmail.trim() !== '') {
      filtered = filtered.filter((booking) =>
        booking.profiles?.email
          ?.toLowerCase()
          .includes(searchEmail.toLowerCase())
      );
    }

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter((booking) => booking.status === statusFilter);
    }

    setFilteredBookings(filtered);
  }, [bookings, searchEmail, statusFilter]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openDropdown) {
        setOpenDropdown(null);
      }
    };

    if (openDropdown) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [openDropdown]);

  const fetchHistoryBookings = async () => {
    try {
      setLoading(true);

      // Fetch bookings with checked-out and returned status
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings?status=checked-out`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch bookings');
      }

      const checkedOutData = await response.json();

      // Fetch returned bookings
      const returnedResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings?status=returned`
      );

      if (!returnedResponse.ok) {
        throw new Error('Failed to fetch returned bookings');
      }

      const returnedData = await returnedResponse.json();

      // Combine both arrays and filter out any reserved bookings
      const allBookings = [...checkedOutData, ...returnedData].filter(
        (booking) => booking.status !== 'reserved'
      );
      console.log('History bookings from API:', allBookings);
      setBookings(allBookings || []);
      setFilteredBookings(allBookings || []);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (bookingId: string, newStatus: string) => {
    try {
      setOpenDropdown(null);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings/${bookingId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to update booking status');
      }

      // Update the booking in the list or remove it if changed to reserved
      if (newStatus === 'reserved') {
        // Remove the booking from history if it's changed back to reserved
        setBookings((prev) =>
          prev.filter((booking) => booking.id !== bookingId)
        );
        setFilteredBookings((prev) =>
          prev.filter((booking) => booking.id !== bookingId)
        );
      } else {
        // Update the booking status
        setBookings((prev) =>
          prev.map((booking) =>
            booking.id === bookingId
              ? { ...booking, status: newStatus }
              : booking
          )
        );
      }
    } catch (err) {
      console.error('Error updating booking status:', err);
      alert('Failed to update booking status');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getStatusStats = () => {
    const stats = {
      total: filteredBookings.length,
      checkedOut: filteredBookings.filter((b) => b.status === 'checked-out')
        .length,
      returned: filteredBookings.filter((b) => b.status === 'returned').length,
      reserved: filteredBookings.filter((b) => b.status === 'reserved').length,
    };
    return stats;
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex flex-col gap-3 mb-8">
          <div className="flex gap-2 items-center justify-between">
            <Skeleton height={32} width={300} className="rounded-lg" />
            <div className="flex gap-3">
              <Skeleton height={32} width={200} className="rounded-lg" />
              <Skeleton height={32} width={400} className="rounded-lg" />
            </div>
          </div>
          <Skeleton height={20} width={400} className="rounded-lg mb-4" />
          <div className="flex gap-3 justify-between">
            <Skeleton height={100} width={350} className="rounded-lg" />
            <Skeleton height={100} width={350} className="rounded-lg" />
            <Skeleton height={100} width={350} className="rounded-lg" />
          </div>
        </div>

        <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-neutral-50">
                  <tr>
                    {Array.from({ length: 8 }).map((_, index) => (
                      <th key={index} className="px-6 py-4 text-left">
                        <Skeleton
                          height={16}
                          width={80}
                          className="rounded-lg"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 7 }).map((_, index) => (
                    <tr key={index} className="border-b border-neutral-200">
                      {Array.from({ length: 8 }).map((_, cellIndex) => (
                        <td key={cellIndex} className="px-6 py-4">
                          <Skeleton
                            height={16}
                            width={100}
                            className="rounded-lg"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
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
            onClick={fetchHistoryBookings}
            className="mt-4 px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const stats = getStatusStats();

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-3 mb-8">
        <div className="flex items-center gap-3 justify-between">
          <h1 className="text-2xl font-semibold text-black tracking-[0.5%] leading-[26px]">
            Booking History
          </h1>

          <div className="flex gap-3 w-1/2">
            <div className="w-1/3">
              <DropDownInput
                options={statusOptions}
                value={statusFilter}
                onChange={(value: string) => setStatusFilter(value)}
              />
            </div>

            <input
              type="text"
              placeholder="Email"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="px-3 py-1.5 border text-black border-neutral-300 rounded-lg focus:ring-black focus:border-black outline-none transition-colors w-2/3"
            />
          </div>
        </div>
        <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
          View and manage all booking history and status updates
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 font-medium">
                Total Bookings
              </p>
              <p className="text-2xl font-bold text-black">{stats.total}</p>
            </div>
            <div className="p-3 bg-neutral-800 rounded-lg">
              <IconArchive className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 font-medium">
                Checked Out
              </p>
              <p className="text-2xl font-bold text-black">
                {stats.checkedOut}
              </p>
            </div>
            <div className="p-3 bg-blue-800 rounded-lg">
              <IconCircleCheck className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 font-medium">Returned</p>
              <p className="text-2xl font-bold text-black">{stats.returned}</p>
            </div>
            <div className="p-3 bg-green-800 rounded-lg">
              <IconCheck className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div
        className={`bg-white rounded-xl border border-neutral-200 overflow-visible ${
          searchEmail || statusFilter !== 'all' || filteredBookings.length === 0
            ? 'border-none'
            : ''
        }`}>
        {filteredBookings.length === 0 ? (
          <div className="text-center py-12">
            <div className="p-4 bg-neutral-800 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <IconArchive className="h-8 w-8 text-white" />
            </div>
            <p className="text-lg font-medium text-neutral-600">
              {searchEmail || statusFilter !== 'all'
                ? 'No Matching Bookings'
                : 'No Booking History'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl overflow-y-visible dashboard-content">
            <table className="w-full">
              <thead className="bg-neutral-50">
                <tr>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Equipment
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    User
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Quantity
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Pickup Date
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Return Date
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Status
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Created
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredBookings.map((booking) => {
                  const statusInfo =
                    statusConfig[booking.status as keyof typeof statusConfig];
                  const StatusIcon = statusInfo?.icon || IconClock;

                  return (
                    <tr
                      key={booking.id}
                      className="hover:bg-neutral-50 transition-colors">
                      <td className="px-2 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center overflow-hidden">
                            {booking.equipment?.image_url ? (
                              <Image
                                src={booking.equipment.image_url}
                                alt={booking.equipment.name}
                                width={40}
                                height={40}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.nextElementSibling?.classList.remove(
                                    'hidden'
                                  );
                                }}
                              />
                            ) : null}
                            <IconTools className="h-5 w-5 text-neutral-400 hidden" />
                          </div>
                          <div>
                            <p className="font-medium text-black text-sm">
                              {booking.equipment?.name || 'Unknown Equipment'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-4">
                        <div>
                          <p className="font-medium text-black text-sm">
                            {booking.profiles?.full_name || 'Unknown User'}
                          </p>
                          <p className="text-xs text-neutral-500">
                            {booking.profiles?.email || 'No email'}
                          </p>
                        </div>
                      </td>
                      <td className="px-2 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-neutral-200 text-neutral-800">
                          {booking.quantity}
                        </span>
                      </td>
                      <td className="px-2 py-4">
                        <div className="flex items-center gap-2">
                          <IconCalendar className="h-4 w-4 text-neutral-400" />
                          <div>
                            <p className="text-sm text-black">
                              {formatDate(booking.pickup_date)}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {formatTime(booking.pickup_time)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-4">
                        <div className="flex items-center gap-2">
                          <IconCalendar className="h-4 w-4 text-neutral-400" />
                          <div>
                            <p className="text-sm text-black">
                              {formatDate(booking.return_date)}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {formatTime(booking.return_time)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                            statusInfo?.color ||
                            'bg-neutral-200 text-neutral-800'
                          }`}>
                          <StatusIcon
                            className={`h-3 w-3 ${
                              statusInfo?.iconColor || 'text-neutral-600'
                            }`}
                          />
                          {statusInfo?.label || booking.status}
                        </span>
                      </td>
                      <td className="px-2 py-4">
                        <p className="text-sm text-neutral-600">
                          {formatDate(booking.created_at)}
                        </p>
                      </td>
                      <td className="px-2 py-4 ">
                        <DropDownInput
                          options={Object.entries(statusConfig).map(
                            ([value, config]) => ({
                              value,
                              label: config.label,
                            })
                          )}
                          value={booking.status}
                          onChange={(value: string) =>
                            handleStatusChange(booking.id, value)
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
