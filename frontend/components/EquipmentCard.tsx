'use client';
import { Equipment } from '@/types';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

export default function EquipmentCard({
  item,
  isAdmin,
}: {
  item: Equipment;
  isAdmin: boolean;
}) {
  const router = useRouter();
  function handleCheckAvailability() {
    const encodedName = encodeURIComponent(item.name);
    router.push(`tools/${encodedName}`);
  }

  function handleEdit() {
    const encodedName = encodeURIComponent(item.name);
    router.push(`/admin/equipment/${encodedName}`);
  }
  function handleClick() {
    if (isAdmin) {
      handleEdit();
    } else {
      handleCheckAvailability();
    }
  }

  return (
    <div
      key={item.id}
      className="bg-white rounded-xl border border-neutral-200 p-6">
      <div className="flex flex-col items-center text-center gap-2">
        <div className="w-20 h-20 mb-4 relative">
          <Image
            src={item.image || item.image_url}
            alt={item.name}
            fill
            className="object-contain rounded-lg"
          />
        </div>

        <p className="text-lg tracking-[0.5%] leading-[20px] font-semibold text-gray-900 mb-2">
          {item.name}
        </p>
        <p className="text-sm font-normal tracking-[0.5%] leading-[16px] text-gray-600 mb-3 line-clamp-2">
          {item.description}
        </p>

        <div className="w-full space-y-2">
          <div className="flex justify-between items-center text-sm font-normal tracking-[0.5%] leading-[16px]">
            <span className="text-gray-500">Category:</span>
            <span className="font-medium text-gray-700">
              {item.category || item.category_id}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm font-normal tracking-[0.5%] leading-[16px]">
            <span className="text-gray-700">Stock</span>
            <span className="font-medium text-black">
              {item.total_quantity}
            </span>
          </div>
        </div>

        <button
          className="w-full mt-4 bg-neutral-800 text-white py-2 px-4 rounded-lg cursor-pointer transition-all hover:scale-101 duration-200 font-normal text-sm tracking-[0.5%] leading-[16px]"
          onClick={handleClick}>
          {isAdmin ? 'Edit' : 'Check Availability'}
        </button>
      </div>
    </div>
  );
}
