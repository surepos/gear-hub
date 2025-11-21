'use client';

import { SidebarDashboard } from '@/components/UI/Dashboard';
import EquipmentCard from '@/components/EquipmentCard';
import { Equipment } from '@/types';
import { useState, useEffect } from 'react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export default function Home() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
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
        setEquipment(data.equipment || data);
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
  }, []);

  if (loading) {
    return (
      <SidebarDashboard>
        <div className="">
          <div className="flex flex-col gap-3 mb-8">
            <div className="flex flex-row items-center justify-between ">
              <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
                Equipment Inventory
              </p>
            </div>
            <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
              Browse and manage all available equipment
            </p>
          </div>

          <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-neutral-200 p-6">
                  <div className="flex flex-col items-center text-center">
                    {/* Image skeleton */}
                    <div className="w-24 h-24 mb-4">
                      <Skeleton height={70} width={70} className="rounded-lg" />
                    </div>

                    {/* Title skeleton */}
                    <Skeleton height={20} width={120} className="mb-2" />

                    {/* Description skeleton */}
                    <Skeleton height={20} width={260} />
                    <Skeleton height={20} width={150} className="mb-4" />

                    <div className="flex flex-row gap-2 justify-between items-center w-full">
                      <Skeleton height={20} width={150} />
                      <Skeleton height={20} width={50} />
                    </div>
                    <div className="flex flex-row gap-2 justify-between items-center w-full mb-4">
                      <Skeleton height={20} width={150} />
                      <Skeleton height={20} width={50} />
                    </div>

                    {/* Button skeleton */}
                    <Skeleton height={20} width={260} className="rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </SkeletonTheme>
        </div>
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

  return (
    <SidebarDashboard>
      <div className="">
        <div className="flex flex-col gap-3 mb-8">
          <div className="flex flex-row items-center justify-between ">
            <p className="text-black text-2xl font-semibold leading-[26px] tracking-[0.5%]">
              Equipment Inventory
            </p>
          </div>
          <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
            Browse and manage all available equipment
          </p>
        </div>

        {equipment.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">No equipment available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {equipment.map((item) => (
              <EquipmentCard key={item.id} item={item} isAdmin={false} />
            ))}
          </div>
        )}
      </div>
    </SidebarDashboard>
  );
}
