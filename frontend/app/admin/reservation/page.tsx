'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  IconCheck,
  IconUser,
  IconCalendar,
  IconTools,
  IconCalendarCheck,
  IconArchive,
  IconCircleCheck,
} from '@tabler/icons-react';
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
  equipment?: {
    name: string;
    image_url?: string;
  };
  profiles?: {
    full_name: string;
    email: string;
  };
}

export default function AdminReservationPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState('');

  useEffect(() => {
    fetchReservedBookings();
  }, []);

  useEffect(() => {
    if (searchEmail.trim() === '') {
      setFilteredBookings(bookings);
    } else {
      const filtered = bookings.filter((booking) =>
        booking.profiles?.email
          ?.toLowerCase()
          .includes(searchEmail.toLowerCase())
      );
      setFilteredBookings(filtered);
    }
  }, [bookings, searchEmail]);

  const fetchReservedBookings = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings?status=reserved`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch bookings');
      }

      const data = await response.json();
      console.log('Reserved bookings from API:', data);
      console.log('First booking profiles:', data[0]?.profiles);
      setBookings(data || []);
      setFilteredBookings(data || []);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async (bookingId: string) => {
    try {
      setUpdatingStatus(bookingId);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings/${bookingId}/checkout`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to update booking status');
      }

      // Remove the booking from the list since it's no longer reserved
      setBookings((prev) => prev.filter((booking) => booking.id !== bookingId));
      setFilteredBookings((prev) =>
        prev.filter((booking) => booking.id !== bookingId)
      );
    } catch (err) {
      console.error('Error updating booking status:', err);
      alert('Failed to update booking status');
    } finally {
      setUpdatingStatus(null);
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

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex flex-col gap-3 mb-8">
          <div className="flex gap-2 items-center justify-between">
            <Skeleton height={32} width={300} className="rounded-lg" />
            <Skeleton height={32} width={400} className="rounded-lg" />
          </div>

          <Skeleton height={20} width={400} className="rounded-lg" />
        </div>

        <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
          <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-neutral-50">
                  <tr>
                    {Array.from({ length: 7 }).map((_, index) => (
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
                      {Array.from({ length: 7 }).map((_, cellIndex) => (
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
            onClick={fetchReservedBookings}
            className="mt-4 px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-3 mb-8">
        <div className="flex items-center gap-3 justify-between">
          <h1 className="text-2xl font-semibold text-black tracking-[0.5%] leading-[26px]">
            Reserved Bookings
          </h1>

          <div className="flex w-1/3">
            <input
              type="text"
              placeholder="Email"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="w-full px-3 py-1.5 border text-black border-neutral-300 rounded-lg focus:ring-black focus:border-black outline-none transition-colors"
            />
          </div>
        </div>
        <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
          Manage equipment reservations and check out items to users
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 font-medium">
                Total Reserved
              </p>
              <p className="text-2xl font-bold text-black">
                {filteredBookings.length}
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <IconCalendarCheck className="h-6 w-6 text-orange-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 font-medium">
                Items to Check Out
              </p>
              <p className="text-2xl font-bold text-black">
                {filteredBookings.reduce(
                  (sum, booking) => sum + booking.quantity,
                  0
                )}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <IconTools className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600 font-medium">
                Unique Users
              </p>
              <p className="text-2xl font-bold text-black">
                {new Set(filteredBookings.map((b) => b.user_id)).size}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <IconUser className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className={`bg-white rounded-xl border border-neutral-200 overflow-visible ${searchEmail !== '' || filteredBookings.length === 0 ? 'border-none' : ''}`}>
        {filteredBookings.length === 0 ? (
          <div className="text-center">
            <div className="p-4 bg-neutral-800 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <IconArchive className="h-8 w-8 text-white" />
            </div>
            <p className="text-lg font-medium text-neutral-600">
              {searchEmail ? 'No Matching Bookings' : 'No Reserved Bookings'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl overflow-y-visible">
            <table className="w-full">
              <thead className="bg-neutral-50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-medium text-neutral-600">
                    Equipment
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-neutral-600">
                    User
                  </th>
                  <th className="px-2 py-4 text-left text-sm font-medium text-neutral-600">
                    Quantity
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-neutral-600">
                    Pickup Date
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-neutral-600">
                    Return Date
                  </th>
                  <th className="px-3 py-4 text-left text-sm font-medium text-neutral-600">
                    Reserved Since
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-neutral-600">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredBookings.map((booking) => (
                  <tr
                    key={booking.id}
                    className="hover:bg-neutral-50 transition-colors">
                    <td className="px-6 py-4">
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
                    <td className="px-6 py-4">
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
                    <td className="px-6 py-4">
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
                    <td className="px-6 py-4">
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
                    <td className="px-3 py-4">
                      <p className="text-sm text-neutral-600">
                        {formatDate(booking.created_at)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleCheckout(booking.id)}
                        disabled={updatingStatus === booking.id}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-neutral-800 text-white text-sm font-medium rounded-lg hover:scale-101 disabled:cursor-not-allowed transition-all cursor-pointer">
                        {updatingStatus === booking.id ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Processing
                          </>
                        ) : (
                          <>
                            <IconCircleCheck className="h-4 w-4" />
                            Check Out
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
