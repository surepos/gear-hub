'use client';
import { Equipment } from '@/types';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';
import {
  IconCalendar,
  IconClock,
  IconPlus,
  IconMinus,
  IconCircleCheck,
} from '@tabler/icons-react';

import { Calendar24 } from './UI/DatePicker';
import { useRequest } from '@/contexts/RequestContext';
import { getUser } from '@/actions/auth';

interface EquipmentDetailProps {
  equipment: Equipment;
}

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
}

export default function EquipmentDetail({ equipment }: EquipmentDetailProps) {
  const [pickupDate, setPickupDate] = useState<Date | undefined>(undefined);
  const [pickupTime, setPickupTime] = useState('');
  const [returnDate, setReturnDate] = useState<Date | undefined>(undefined);
  const [returnTime, setReturnTime] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [showAvailability, setShowAvailability] = useState(false);
  const [userBookings, setUserBookings] = useState<Booking[]>([]);
  const [calculatedAvailability, setCalculatedAvailability] = useState<{
    available: number;
    status: string;
  }>({ available: 0, status: 'unknown' });
  const [addToRequestsSuccess, setAddToRequestsSuccess] = useState(false);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const { addToRequests } = useRequest();

  // Fetch user's bookings for this equipment
  const fetchUserBookings = async () => {
    try {
      const { user } = await getUser();
      if (!user?.id) return;

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings/user/${user.id}`
      );

      if (response.ok) {
        const bookings: Booking[] = await response.json();
        const equipmentBookings = bookings.filter(
          (booking) => booking.equipment_id === equipment.id
        );
        setUserBookings(equipmentBookings);
      }
    } catch (error) {
      console.error('Error fetching user bookings:', error);
    }
  };

  // Calculate availability based on date interval and existing bookings
  const calculateAvailability = async () => {
    if (!pickupDate || !returnDate) return;

    try {
      // Fetch ALL bookings for this equipment (not just user's bookings)
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/equipment/${
          equipment.id
        }/availability?pickup_date=${
          pickupDate.toISOString().split('T')[0]
        }&pickup_time=${pickupTime || '10:30:00'}&return_date=${
          returnDate.toISOString().split('T')[0]
        }&return_time=${returnTime || '10:30:00'}`
      );

      if (response.ok) {
        const availabilityData = await response.json();
        setCalculatedAvailability({
          available: availabilityData.available_quantity,
          status:
            availabilityData.available_quantity >= quantity
              ? 'available'
              : 'unavailable',
        });
      } else {
        // Fallback to client-side calculation if API fails
        const selectedStart = new Date(pickupDate);
        const selectedEnd = new Date(returnDate);

        // Count conflicting bookings (bookings that overlap with selected dates)
        let conflictingQuantity = 0;

        userBookings.forEach((booking) => {
          const bookingStart = new Date(booking.pickup_date);
          const bookingEnd = new Date(booking.return_date);

          // Check if booking overlaps with selected dates
          // Exclude returned bookings as they don't block availability
          const overlaps =
            selectedStart <= bookingEnd &&
            selectedEnd >= bookingStart &&
            (booking.status === 'reserved' || booking.status === 'checked-out');

          if (overlaps) {
            conflictingQuantity += booking.quantity;
          }
        });

        const available = Math.max(
          0,
          equipment.total_quantity - conflictingQuantity
        );
        const status = available >= quantity ? 'available' : 'unavailable';

        setCalculatedAvailability({ available, status });
      }
    } catch (error) {
      console.error('Error calculating availability:', error);
      // Fallback to basic calculation
      setCalculatedAvailability({
        available: equipment.total_quantity,
        status:
          equipment.total_quantity >= quantity ? 'available' : 'unavailable',
      });
    }
  };

  // Fetch bookings when component mounts
  useEffect(() => {
    fetchUserBookings();
  }, [equipment.id]);

  // Recalculate availability when dates, times, or quantity change
  useEffect(() => {
    if (pickupDate && returnDate) {
      calculateAvailability();
    }
  }, [pickupDate, returnDate, pickupTime, returnTime, quantity]);

  const handleCheckAvailability = () => {
    if (pickupDate && returnDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time to start of day

      if (pickupDate < today) {
        alert('Pickup date cannot be before today');
        return;
      }
      if (pickupDate > returnDate) {
        alert('Pickup date cannot be later than return date');
        return;
      }
      setShowAvailability(true);
    }
  };

  const handleBooking = async () => {
    try {
      setIsBooking(true);
      const { user } = await getUser();
      if (!user?.id) {
        alert('Please log in to make bookings');
        return;
      }

      const bookingData = {
        user_id: user.id,
        equipment_id: equipment.id,
        quantity: quantity,
        pickup_date: pickupDate!.toISOString().split('T')[0],
        pickup_time: pickupTime || '10:30:00',
        return_date: returnDate!.toISOString().split('T')[0],
        return_time: returnTime || '10:30:00',
      };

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
        throw new Error(errorData.detail || 'Failed to create booking');
      }

      await response.json();
      await fetchUserBookings();

      // Show success state
      setIsBooking(false);
      setBookingSuccess(true);

      // Reset success state after 3 seconds
      setTimeout(() => {
        setBookingSuccess(false);
      }, 3000);
    } catch (error) {
      setIsBooking(false);
      alert(
        `❌ Booking failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }\n\nPlease try again or contact support if the issue persists.`
      );
    }
  };

  const handleAddToRequests = () => {
    addToRequests(
      equipment,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      quantity
    );

    // Show success state for 2 seconds
    setAddToRequestsSuccess(true);
    setTimeout(() => {
      setAddToRequestsSuccess(false);
    }, 2000);
  };

  return (
    <div className="relative">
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

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-20 h-20 relative">
            <Image
              src={equipment.image || equipment.image_url}
              alt={equipment.name}
              fill
              className="object-contain rounded-lg bg-gray-50 p-2"
            />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {equipment.name}
            </h1>
            <p className="text-lg text-gray-600">
              {equipment.category || equipment.category_id}
            </p>
          </div>
        </div>
        <p className="text-gray-700 leading-relaxed">{equipment.description}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Equipment Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Specifications */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Specifications
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(() => {
                try {
                  // Parse specifications if it's a JSON string
                  const specs =
                    typeof equipment.specifications === 'string'
                      ? JSON.parse(equipment.specifications)
                      : equipment.specifications || {};

                  return Object.entries(specs).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex justify-between items-center py-2 border-b border-neutral-100">
                      <span className="text-gray-600 capitalize">
                        {key.replace(/([A-Z])/g, ' $1')}:
                      </span>
                      <span className="font-medium text-gray-900">
                        {String(value)}
                      </span>
                    </div>
                  ));
                } catch (error) {
                  console.error('Error parsing specifications:', error);
                  return (
                    <div className="col-span-2 text-center py-4 text-gray-500">
                      No specifications available
                    </div>
                  );
                }
              })()}
            </div>
          </div>

          {/* Availability Calendar */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <p className="text-xl font-semibold text-gray-900 mb-4">
              Availability
            </p>
            <div className="py-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Pickup Date Card */}
                <div className="rounded-xl border border-neutral-200 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-neutral-800 rounded-lg flex items-center justify-center">
                      <IconCalendar className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <p className="ext-[16px] text-black font-medium leading-[18px] tracking-[0.5%]">
                        Pickup Date
                      </p>
                      <p className="text-sm font-normal leading-[16px] tracking-[0.5%] text-gray-600">
                        When do you need this equipment?
                      </p>
                    </div>
                  </div>
                  <Calendar24
                    date={pickupDate}
                    onDateChange={setPickupDate}
                    time={pickupTime}
                    onTimeChange={setPickupTime}
                  />
                </div>

                {/* Return Date Card */}
                <div className="bg-gradient-to-br rounded-xl border border-neutral-200 p-6 ">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                      <IconClock className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[16px] text-black font-medium leading-[18px] tracking-[0.5%]">
                        Return Date
                      </p>
                      <p className="text-sm font-normal leading-[16px] tracking-[0.5%] text-gray-600">
                        When will you return it?
                      </p>
                    </div>
                  </div>
                  <Calendar24
                    date={returnDate}
                    onDateChange={setReturnDate}
                    time={returnTime}
                    onTimeChange={setReturnTime}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 items-center border border-neutral-200 rounded-lg p-2 w-fit mx-auto px-4 mb-5">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center text-gray-600 font-medium">
                  <IconMinus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-semibold text-gray-900">
                  {quantity}
                </span>
                <button
                  onClick={() =>
                    setQuantity(
                      Math.min(equipment.total_quantity, quantity + 1)
                    )
                  }
                  className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-gray-600 font-medium">
                  <IconPlus className="h-4 w-4 text-white" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleCheckAvailability}
                disabled={!pickupDate || !returnDate}
                className="w-full bg-neutral-800 text-white py-3 px-4 rounded-lg hover:scale-101 cursor-pointer disabled:cursor-not-allowed transition-all duration-200 font-medium text-[16px] tracking-[0.5%] leading-[18px] flex items-center justify-center gap-2">
                Check Availability
              </button>
            </div>
          </div>
        </div>

        {/* Right Column - Booking Form */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Availability Stats
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Stock:</span>
                <span className="font-semibold text-gray-900">
                  {equipment.total_quantity}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Available:</span>
                {showAvailability ? (
                  <span
                    className={cn(
                      'font-semibold',
                      calculatedAvailability.available >= quantity
                        ? 'text-green-600'
                        : 'text-red-600'
                    )}>
                    {calculatedAvailability.available}
                  </span>
                ) : (
                  <span className="h-5.5 w-10.5 bg-[#E6E6E6] animate-pulse rounded-[4px]" />
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Status:</span>
                {showAvailability ? (
                  <span
                    className={cn(
                      'px-2 py-1 rounded-lg text-xs font-medium',
                      calculatedAvailability.status === 'available'
                        ? 'bg-green-100 text-green-800 border border-green-500'
                        : 'bg-red-100 text-red-800 border border-red-500'
                    )}>
                    {calculatedAvailability.status}
                  </span>
                ) : (
                  <span className="h-5.5 w-20.5 bg-[#E6E6E6] animate-pulse rounded-[4px]" />
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons Card */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Quick Actions
            </h3>
            {!showAvailability ? (
              <div className="space-y-3">
                <div className="h-12 bg-[#E6E6E6] animate-pulse rounded-lg"></div>
                <div className="h-12 bg-[#E6E6E6] animate-pulse rounded-lg"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  className={cn(
                    'w-full py-3 px-4 rounded-lg transition-all duration-200 font-medium text-[16px] tracking-[0.5%] leading-[18px] flex items-center justify-center gap-2',
                    addToRequestsSuccess
                      ? 'bg-neutral-800 text-white'
                      : calculatedAvailability.available >= quantity
                      ? 'bg-neutral-800 text-white hover:scale-101 cursor-pointer'
                      : 'bg-neutral-800 text-white cursor-not-allowed'
                  )}
                  onClick={handleAddToRequests}
                  disabled={
                    calculatedAvailability.available < quantity ||
                    addToRequestsSuccess
                  }>
                  {addToRequestsSuccess ? (
                    <>
                      <IconCircleCheck className="w-5 h-5 animate-pulse" />
                      <span className="animate-pulse">Added</span>
                    </>
                  ) : (
                    'Add to Requests'
                  )}
                </button>
                <button
                  className={cn(
                    'w-full py-3 px-4 rounded-lg transition-all duration-200 font-medium text-[16px] tracking-[0.5%] leading-[18px]',
                    calculatedAvailability.available >= quantity
                      ? 'bg-green-600 text-white hover:scale-101 cursor-pointer'
                      : 'bg-green-600 text-white cursor-not-allowed'
                  )}
                  onClick={handleBooking}
                  disabled={calculatedAvailability.available < quantity}>
                  {calculatedAvailability.available >= quantity
                    ? 'Book Now'
                    : 'Book Now'}
                </button>
              </div>
            )}
          </div>

          {/* Contact Info */}
          <div className="bg-neutral-100 rounded-xl border border-neutral-200 p-6 text-neutral-800">
            <h3 className="text-lg font-semibold  mb-2">Need Help?</h3>
            <p className=" text-sm mb-3">
              Contact the equipment manager for assistance or special requests.
            </p>
            <button className="text-sm font-medium text-black hover:scale-101 transition-all duration-200 cursor-pointer">
              Contact Manager →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
