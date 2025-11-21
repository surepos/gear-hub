'use client';

import { SidebarDashboard } from '@/components/UI/Dashboard';
import { useParams } from 'next/navigation';
import EquipmentDetail from '@/components/EquipmentDetail';
import { Equipment } from '@/types';
import { useState, useEffect } from 'react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export default function EquipmentDetailPage() {
  const params = useParams();
  const name = decodeURIComponent(params.name as string);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEquipment = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/v1/equipment`
        );

        if (!response.ok) {
          throw new Error('Failed to fetch equipment');
        }

        const data = await response.json();
        const equipmentList = data.equipment || data;
        const foundEquipment = equipmentList.find(
          (item: Equipment) => item.name === name
        );
        setEquipment(foundEquipment || null);
      } catch (err) {
        console.error('Error fetching equipment:', err);
        setError(
          err instanceof Error ? err.message : 'Failed to fetch equipment'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEquipment();
  }, [name]);

  if (loading) {
    return (
      <SidebarDashboard>
        <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
          <div>
            {/* Header Skeleton */}
            <div className="mb-8">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-20 h-20 relative">
                  <Skeleton height={80} width={80} className="rounded-lg" />
                </div>
                <div className="flex-1">
                  <Skeleton height={36} width={200} className="mb-2" />
                  <Skeleton height={24} width={120} />
                </div>
              </div>
              <Skeleton height={20} width="100%" className="mb-1" />
              <Skeleton height={20} width="80%" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column Skeleton */}
              <div className="lg:col-span-2 space-y-6">
                {/* Specifications Skeleton */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6">
                  <Skeleton height={24} width={140} className="mb-4" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={index}
                        className="flex justify-between items-center py-2 border-b border-neutral-100">
                        <Skeleton height={16} width={80} />
                        <Skeleton height={16} width={60} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Availability Calendar Skeleton */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6">
                  <Skeleton height={24} width={120} className="mb-4" />
                  <div className="py-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Pickup Date Card Skeleton */}
                      <div className="rounded-xl border border-neutral-200 p-6">
                        <div className="flex items-center gap-3 mb-4">
                          <Skeleton
                            height={40}
                            width={40}
                            className="rounded-lg"
                          />
                          <div className="flex flex-col gap-1.5">
                            <Skeleton height={18} width={100} />
                            <Skeleton height={14} width={150} />
                          </div>
                        </div>
                        <Skeleton
                          height={200}
                          width="100%"
                          className="rounded-lg"
                        />
                      </div>

                      {/* Return Date Card Skeleton */}
                      <div className="rounded-xl border border-neutral-200 p-6">
                        <div className="flex items-center gap-3 mb-4">
                          <Skeleton
                            height={40}
                            width={40}
                            className="rounded-lg"
                          />
                          <div className="flex flex-col gap-1.5">
                            <Skeleton height={18} width={100} />
                            <Skeleton height={14} width={150} />
                          </div>
                        </div>
                        <Skeleton
                          height={200}
                          width="100%"
                          className="rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quantity Selector Skeleton */}
                  <div className="flex gap-4 items-center border border-neutral-200 rounded-lg p-2 w-fit mx-auto px-4 mb-5">
                    <div className="flex items-center gap-2">
                      <Skeleton
                        height={32}
                        width={32}
                        className="rounded-full"
                      />
                      <Skeleton height={20} width={32} />
                      <Skeleton
                        height={32}
                        width={32}
                        className="rounded-full"
                      />
                    </div>
                  </div>

                  {/* Check Availability Button Skeleton */}
                  <div className="space-y-3">
                    <Skeleton height={48} width="100%" className="rounded-lg" />
                  </div>
                </div>
              </div>

              {/* Right Column Skeleton */}
              <div className="space-y-6">
                {/* Quick Stats Skeleton */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6">
                  <Skeleton height={24} width={140} className="mb-4" />
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Skeleton height={16} width={80} />
                      <Skeleton height={16} width={40} />
                    </div>
                    <div className="flex justify-between items-center">
                      <Skeleton height={16} width={80} />
                      <Skeleton height={16} width={40} />
                    </div>
                    <div className="flex justify-between items-center">
                      <Skeleton height={16} width={60} />
                      <Skeleton height={20} width={80} className="rounded-lg" />
                    </div>
                  </div>
                </div>

                {/* Action Buttons Card Skeleton */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6">
                  <Skeleton height={24} width={120} className="mb-4" />
                  <div className="space-y-3">
                    <Skeleton height={48} width="100%" className="rounded-lg" />
                    <Skeleton height={48} width="100%" className="rounded-lg" />
                  </div>
                </div>

                {/* Contact Info Skeleton */}
                <div className="bg-neutral-100 rounded-xl border border-neutral-200 p-6">
                  <Skeleton height={24} width={100} className="mb-2" />
                  <Skeleton height={16} width="100%" className="mb-1" />
                  <Skeleton height={16} width="80%" className="mb-3" />
                  <Skeleton height={16} width={120} />
                </div>
              </div>
            </div>
          </div>
        </SkeletonTheme>
      </SidebarDashboard>
    );
  }

  if (error) {
    return (
      <SidebarDashboard>
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <p className="text-red-600 mb-4">Error: {error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              Retry
            </button>
          </div>
        </div>
      </SidebarDashboard>
    );
  }

  if (!equipment) {
    return (
      <SidebarDashboard>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Equipment Not Found
            </h2>
            <p className="text-gray-600 mb-4">
              The requested equipment could not be found.
            </p>
            <button
              onClick={() => window.history.back()}
              className="px-4 py-2 bg-[#5927FF] text-white rounded-md hover:bg-[#4A1FD1] transition-colors">
              Go Back
            </button>
          </div>
        </div>
      </SidebarDashboard>
    );
  }

  return (
    <SidebarDashboard>
      <EquipmentDetail equipment={equipment} />
    </SidebarDashboard>
  );
}
