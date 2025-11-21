'use client';

import { SidebarDashboard } from '@/components/UI/Dashboard';
import { useRequest } from '@/contexts/RequestContext';
import Image from 'next/image';
import {
  IconTrash,
  IconCalendar,
  IconClock,
  IconPlus,
  IconMinus,
  IconArchive,
  IconCircleCheck,
} from '@tabler/icons-react';
import { useState } from 'react';
import { Label } from '@/components/UI/label';
import { Checkbox } from '@/components/UI/checkbox';
import { getUser } from '@/actions/auth';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export default function Requests() {
  const {
    requestItems,
    isHydrated,
    removeFromRequests,
    updateQuantity,
    clearRequests,
  } = useRequest();
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const formatDate = (date: Date | undefined) => {
    if (!date) return 'Not selected';
    return date.toLocaleDateString();
  };

  const formatTime = (time: string) => {
    if (!time) return '10:30:00 AM';
    return time;
  };

  const handleSelectItem = (itemId: string) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSelectAll = () => {
    if (selectedItems.length === requestItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(requestItems.map((item) => item.id));
    }
  };

  const handleDeleteSelected = () => {
    selectedItems.forEach((id) => removeFromRequests(id));
    setSelectedItems([]);
  };

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    updateQuantity(itemId, newQuantity);
  };

  const handleBookSelected = async () => {
    if (selectedItems.length === 0) return;

    try {
      setIsBooking(true);
      const { user } = await getUser();
      if (!user?.id) {
        alert('Please log in to make bookings');
        return;
      }

      // Generate a unique request_id for this batch of bookings
      const requestId = `req_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      // Get selected items data
      const itemsToBook = requestItems.filter((item) =>
        selectedItems.includes(item.id)
      );

      // Validate all items have required data
      const invalidItems = itemsToBook.filter(
        (item) => !item.pickupDate || !item.returnDate
      );

      if (invalidItems.length > 0) {
        alert(
          'Please select pickup and return dates for all items before booking.'
        );
        return;
      }

      // Create bookings for each selected item
      const bookingPromises = itemsToBook.map(async (item) => {
        const bookingData = {
          user_id: user.id,
          equipment_id: item.equipment.id,
          quantity: item.quantity,
          pickup_date: item.pickupDate!.toISOString().split('T')[0],
          pickup_time: item.pickupTime || '10:30:00',
          return_date: item.returnDate!.toISOString().split('T')[0],
          return_time: item.returnTime || '10:30:00',
        };

        console.log('Creating booking:', bookingData);

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(bookingData),
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          console.error('Booking API error:', errorData);
          throw new Error(
            errorData.detail ||
              `Failed to create booking for ${item.equipment.name}`
          );
        }

        return response.json();
      });

      // Wait for all bookings to complete
      const results = await Promise.all(bookingPromises);

      // Remove successfully booked items from requests
      selectedItems.forEach((itemId) => removeFromRequests(itemId));
      setSelectedItems([]);

      // Show success state
      setIsBooking(false);
      setBookingSuccess(true);

      // Reset success state after 3 seconds
      setTimeout(() => {
        setBookingSuccess(false);
      }, 3000);

    } catch (error) {
      setIsBooking(false);
      console.error('Booking error:', error);
      alert(
        `❌ Booking failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }\n\nPlease try again or contact support if the issue persists.`
      );
    } finally {
      console.log('Booking completed');
    }
  };

  return (
    <SidebarDashboard>
      <div className="p-6 relative">
        {/* Loading Overlay */}
        {(isBooking || bookingSuccess) && (
          <div className="absolute top-0 left-0 flex items-center justify-center h-full w-full bg-white/60 z-50">
            <div className="flex flex-col items-center gap-4 bg-neutral-800 rounded-2xl p-8">
              {bookingSuccess ? (
                <>
                  <IconCircleCheck className="w-14 h-14 text-white animate-pulse" />
                </>
              ) : (
                <>
                  <div className="w-14 h-14 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </>
              )}
            </div>
          </div>
        )}
        <div className="flex justify-between items-center mb-8">
          <div>
            <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
              Requests
            </p>
          </div>
          {requestItems.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={handleBookSelected}
                className="px-3 w-24 py-2.5 bg-green-600 text-white rounded-[8px] hover:scale-102 transition-all duration-200 cursor-pointer font-medium text-sm tracking-[0.5%] leading-[16px] disabled:opacity-50 disabled:cursor-not-allowed">
                Book
              </button>

              <button
                onClick={clearRequests}
                className="px-3 py-2.5 w-24 bg-neutral-800 text-white rounded-[8px] hover:scale-102 transition-all duration-200 font-medium text-sm cursor-pointer tracking-[0.5%] leading-[16px]">
                Remove
              </button>
            </div>
          )}
        </div>

        {!isHydrated ? (
          <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
            <div className="space-y-4">
              {/* Select All Skeleton */}
              <div className="flex items-center gap-3 mb-4 p-4 bg-neutral-100 border border-neutral-200 rounded-lg">
                <Skeleton height={20} width={20} className="rounded" />
                <Skeleton height={16} width={80} />
              </div>

              {/* Request Items Skeleton */}
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-neutral-200 p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex items-center gap-3">
                      <Skeleton height={20} width={20} className="rounded" />
                      <div className="w-16 h-16 relative flex-shrink-0">
                        <Skeleton
                          height={64}
                          width={64}
                          className="rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <Skeleton height={20} width={150} className="mb-1" />
                          <Skeleton height={16} width={100} />
                        </div>
                        <Skeleton
                          height={32}
                          width={32}
                          className="rounded-lg"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 mt-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Skeleton
                              height={16}
                              width={16}
                              className="rounded"
                            />
                            <Skeleton height={16} width={60} />
                            <Skeleton height={16} width={80} />
                          </div>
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
                          <div className="flex items-center gap-2">
                            <Skeleton
                              height={16}
                              width={16}
                              className="rounded"
                            />
                            <Skeleton height={16} width={60} />
                            <Skeleton height={16} width={80} />
                          </div>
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

                        {/* Quantity Selector Skeleton */}
                        <div className="flex flex-col items-center gap-2 ml-auto">
                          <Skeleton height={12} width={60} />
                          <div className="flex items-center gap-2 border border-neutral-200 rounded-lg p-1">
                            <Skeleton
                              height={24}
                              width={24}
                              className="rounded-full"
                            />
                            <Skeleton height={16} width={24} />
                            <Skeleton
                              height={24}
                              width={24}
                              className="rounded-full"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SkeletonTheme>
        ) : requestItems.length === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center py-12">
            <div className="w-26 h-26 bg-neutral-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <IconArchive className="w-12 h-12 text-white" />
            </div>
            <p className="text-xl font-semibold text-neutral-800">
              No Requests Yet
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requestItems.length > 0 && (
              <div className="flex items-center gap-3 mb-4 p-4 bg-neutral-100 border border-neutral-200 rounded-lg">
                <Checkbox
                  className="border-neutral-200 text-black bg-neutral-200"
                  id="select-all"
                  checked={
                    selectedItems.length === requestItems.length &&
                    requestItems.length > 0
                  }
                  onCheckedChange={handleSelectAll}
                />
                <Label
                  htmlFor="select-all"
                  className="text-sm font-medium tracking-[0.5%] leading-[16px] text-neutral-800">
                  {' '}
                  Select All
                </Label>
              </div>
            )}
            {requestItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-neutral-200 p-6 cursor-pointer">
                <div className="flex items-start gap-4">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      className="border-neutral-200 text-black bg-neutral-200"
                      id={`item-${item.id}`}
                      checked={selectedItems.includes(item.id)}
                      onCheckedChange={() => handleSelectItem(item.id)}
                    />
                    <div className="w-16 h-16 relative flex-shrink-0">
                      <Image
                        src={
                          item.equipment.image ||
                          item.equipment.image_url ||
                          '/placeholder-equipment.png'
                        }
                        alt={item.equipment.name}
                        fill
                        className="object-contain rounded-lg bg-gray-50 p-2"
                      />
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {item.equipment.name}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {item.equipment.category}
                        </p>
                      </div>
                      <button
                        onClick={() => removeFromRequests(item.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200">
                        <IconTrash className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 mt-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <IconCalendar className="w-4 h-4 text-blue-800" />
                          <span className="text-neutral-600">Pickup:</span>
                          <span className="font-medium">
                            {formatDate(item.pickupDate)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <IconClock className="w-4 h-4 text-blue-600" />
                          <span className="text-neutral-800">Time:</span>
                          <span className="font-medium text-neutral-600">
                            {formatTime(item.pickupTime)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <IconCalendar className="w-4 h-4 text-green-600" />
                          <span className="text-neutral-800">Return:</span>
                          <span className="font-medium text-neutral-600">
                            {formatDate(item.returnDate)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <IconClock className="w-4 h-4 text-green-600" />
                          <span className="text-neutral-800">Time:</span>
                          <span className="font-medium text-neutral-600">
                            {formatTime(item.returnTime)}
                          </span>
                        </div>
                      </div>

                      {/* Quantity Selector */}
                      <div className="flex flex-col items-center gap-2 ml-auto">
                        <span className="text-xs text-neutral-800 font-medium">
                          Quantity
                        </span>
                        <div className="flex items-center gap-2 border border-neutral-200 rounded-lg p-1">
                          <button
                            onClick={() =>
                              handleQuantityChange(
                                item.id,
                                Math.max(1, item.quantity - 1)
                              )
                            }
                            className="w-6 h-6 rounded-full bg-neutral-200 flex items-center justify-center text-gray-600 font-medium">
                            <IconMinus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center font-semibold text-gray-900 text-sm">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              handleQuantityChange(
                                item.id,
                                Math.min(
                                  item.equipment.total_quantity,
                                  item.quantity + 1
                                )
                              )
                            }
                            className="w-6 h-6 rounded-full bg-neutral-700 flex items-center justify-center text-gray-600 font-medium">
                            <IconPlus className="h-3 w-3 text-white" />
                          </button>
                        </div>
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
