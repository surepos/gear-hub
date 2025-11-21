'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Equipment } from '@/types';
import {
  IconDeviceFloppy,
  IconX,
  IconTrash,
  IconPlus,
  IconMinus,
  IconPhoto,
} from '@tabler/icons-react';
import Image from 'next/image';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import InputField from '@/components/UI/InputField';
import DropDownInput from '@/components/UI/DropDownInput';
import { uploadImageToSupabase } from '@/utils/supabase/storage';

const categories = [
  { value: '', label: 'Select Category' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'sports', label: 'Sports' },
  { value: 'books', label: 'Books' },
  { value: 'lab-equipment', label: 'Lab Equipment' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'other', label: 'Other' },
];

export default function AdminEquipmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const name = decodeURIComponent(params.name as string);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Equipment>>({});
  const [specifications, setSpecifications] = useState<
    Array<{ key: string; value: string }>
  >([]);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    fetchEquipment();
  }, [name]);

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

      if (!foundEquipment) {
        throw new Error('Equipment not found');
      }

      setEquipment(foundEquipment);
      setFormData(foundEquipment);

      // Parse specifications if they exist
      if (foundEquipment.specifications) {
        try {
          const specs =
            typeof foundEquipment.specifications === 'string'
              ? JSON.parse(foundEquipment.specifications)
              : foundEquipment.specifications;

          const specsArray = Object.entries(specs).map(([key, value]) => ({
            key,
            value: String(value),
          }));
          setSpecifications(specsArray);
        } catch (e) {
          setSpecifications([]);
        }
      }
    } catch (err) {
      console.error('Error fetching equipment:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to fetch equipment'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    field: keyof Equipment,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const addSpecification = () => {
    setSpecifications((prev) => [...prev, { key: '', value: '' }]);
  };

  const updateSpecification = (
    index: number,
    field: 'key' | 'value',
    value: string
  ) => {
    setSpecifications((prev) =>
      prev.map((spec, i) => (i === index ? { ...spec, [field]: value } : spec))
    );
  };

  const removeSpecification = (index: number) => {
    setSpecifications((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setErrors((prev) => ({
          ...prev,
          image: 'Please select a valid image file',
        }));
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          image: 'Image size must be less than 5MB',
        }));
        return;
      }

      setSelectedFile(file);
      setErrors((prev) => ({ ...prev, image: '' }));

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name?.trim()) {
      newErrors.name = 'Equipment name is required';
    }
    if (!formData.description?.trim()) {
      newErrors.description = 'Description is required';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
    }
    if ((formData.total_quantity || 0) < 1) {
      newErrors.total_quantity = 'Quantity must be at least 1';
    }
    if ((formData.available_quantity || 0) > (formData.total_quantity || 0)) {
      newErrors.available_quantity =
        'Available quantity cannot exceed total quantity';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!equipment) return;

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);
      let imageUrl = formData.image_url;

      // Upload image if file is selected
      if (selectedFile) {
        setIsUploadingImage(true);
        try {
          imageUrl = await uploadImageToSupabase(selectedFile);
        } catch (error) {
          console.error('Error uploading image:', error);
          setErrors((prev) => ({ ...prev, image: 'Failed to upload image' }));
          return;
        } finally {
          setIsUploadingImage(false);
        }
      }

      // Create specifications object
      const specificationsObj = specifications.reduce((acc, spec) => {
        if (spec.key.trim() && spec.value.trim()) {
          acc[spec.key] = spec.value;
        }
        return acc;
      }, {} as Record<string, string>);

      const updateData = {
        ...formData,
        image_url: imageUrl,
        specifications: specificationsObj,
      };

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/equipment/${equipment.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updateData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update equipment');
      }

      const result = await response.json();
      setEquipment(result.equipment || result);
      setIsEditing(false);
      setSelectedFile(null);
      setImagePreview(null);
    } catch (err) {
      console.error('Error updating equipment:', err);
      alert('Failed to update equipment');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!equipment) return;

    if (
      !confirm(
        `Are you sure you want to delete "${equipment.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/equipment/${equipment.id}`,
        {
          method: 'DELETE',
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to delete equipment');
      }

      router.push('/admin/equipment');
    } catch (err) {
      console.error('Error deleting equipment:', err);
      alert('Failed to delete equipment');
    }
  };

  const handleCancel = () => {
    setFormData(equipment || {});

    // Restore original specifications
    if (equipment?.specifications) {
      try {
        const specs =
          typeof equipment.specifications === 'string'
            ? JSON.parse(equipment.specifications)
            : equipment.specifications;

        const specsArray = Object.entries(specs).map(([key, value]) => ({
          key,
          value: String(value),
        }));
        setSpecifications(specsArray);
      } catch (e) {
        setSpecifications([]);
      }
    } else {
      setSpecifications([]);
    }

    setSelectedFile(null);
    setImagePreview(null);
    setErrors({});
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <Skeleton height={32} width={32} className="rounded-lg" />
              <Skeleton height={32} width={200} className="rounded-lg" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <Skeleton height={300} className="rounded-2xl" />
                <div className="space-y-4">
                  <Skeleton height={20} width={150} />
                  <Skeleton height={60} width="100%" />
                </div>
              </div>

              <div className="space-y-6">
                <Skeleton height={400} className="rounded-2xl" />
              </div>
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
            onClick={() => router.push('/admin/equipment')}
            className="mt-4 px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors">
            Back to Equipment
          </button>
        </div>
      </div>
    );
  }

  if (!equipment) return null;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="flex flex-col gap-3">
            <h1 className="text-2xl font-semibold text-black tracking-[0.5%] leading-[26px]">
              {isEditing ? 'Edit Equipment' : 'Equipment Details'}
            </h1>
            <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
              {isEditing
                ? 'Update equipment information'
                : 'View and manage equipment details'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isEditing ? (
            <>
              <button
                onClick={handleCancel}
                disabled={saving}
                className="flex items-center gap-2 px-3 py-1.5 justify-center w-24 border border-neutral-300 text-neutral-800 rounded-lg hover:scale-101 transition-all duration-200 cursor-pointer">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || isUploadingImage}
                className="flex items-center gap-2 px-3 py-1.5 justify-center w-24 bg-green-600 text-white rounded-lg hover:scale-101 transition-all cursor-pointer">
                {saving || isUploadingImage ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Save
                  </>
                ) : (
                  <>Save</>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleDelete}
                className="flex items-center  justify-center gap-2 px-4 py-1.5 bg-red-600 text-white rounded-lg hover:scale-101 transition-all duration-200 cursor-pointer w-24">
                Delete
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center justify-center gap-2 px-4 py-1.5 bg-neutral-800 text-white rounded-lg hover:scale-101 transition-all duration-200 cursor-pointer w-24">
                Edit
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Equipment Image */}
        <div className="space-y-6 ">
          <div className="bg-white rounded-2xl border border-neutral-200 p-6">
            <div className="w-full h-64 relative rounded-xl overflow-hidden">
              <Image
                src={
                  imagePreview ||
                  equipment.image ||
                  equipment.image_url ||
                  '/images/placeholder.png'
                }
                alt={equipment.name}
                fill
                className="object-contain"
              />
            </div>

            {/* Image Upload Section (only in edit mode) */}
            {isEditing && (
              <div className="mt-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2 border text-neutral-600 border-neutral-300 border-dashed rounded-lg hover:bg-neutral-50 transition-colors">
                  <IconPhoto className="h-4 w-4" />
                  {selectedFile ? 'Change Image' : 'Upload New Image'}
                </button>
                {errors.image && (
                  <p className="text-red-500 text-sm mt-2">{errors.image}</p>
                )}
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6">
            <h3 className="text-lg font-semibold text-black mb-4">
              Quick Stats
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">
                  {formData.total_quantity || equipment.total_quantity}
                </div>
                <div className="text-sm text-blue-600">Total Stock</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">
                  {formData.available_quantity || equipment.available_quantity}
                </div>
                <div className="text-sm text-green-600">Available</div>
              </div>
            </div>
          </div>
        </div>

        {/* Equipment Details Form */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold text-black mb-6">
            Equipment Information
          </h3>

          <div className="space-y-6">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Equipment Name *
              </label>
              {isEditing ? (
                <InputField
                  placeholder="Enter equipment name"
                  value={formData.name || ''}
                  onValueChange={(value) => handleInputChange('name', value)}
                  type="text"
                />
              ) : (
                <div className="px-3 py-2 bg-neutral-50 rounded-lg text-neutral-900">
                  {equipment.name}
                </div>
              )}
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Description *
              </label>
              {isEditing ? (
                <textarea
                  value={formData.description || ''}
                  onChange={(e) =>
                    handleInputChange('description', e.target.value)
                  }
                  rows={4}
                  placeholder="Enter equipment description"
                  className="w-full px-3 py-2 border border-neutral-300 text-neutral-900 rounded-lg focus:ring-neutral-800 focus:border-neutral-800 outline-none transition-colors resize-none"
                />
              ) : (
                <div className="px-3 py-2 bg-neutral-50 rounded-lg text-neutral-900 min-h-[100px]">
                  {equipment.description || 'No description provided'}
                </div>
              )}
              {errors.description && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.description}
                </p>
              )}
            </div>

            {/* Specifications */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-neutral-700">
                  Specifications
                </label>
                {isEditing && (
                  <button
                    type="button"
                    onClick={addSpecification}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs bg-neutral-800 text-white rounded-lg hover:scale-101 transition-all cursor-pointer duration-200">
                    Add Field
                  </button>
                )}
              </div>

              {specifications.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-neutral-300 rounded-lg">
                  <p className="text-sm text-neutral-500 mb-2">
                    No specifications added
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {specifications.map((spec, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="flex-1">
                        {isEditing ? (
                          <InputField
                            placeholder="Key (e.g., brand, model, weight)"
                            value={spec.key}
                            onValueChange={(value) =>
                              updateSpecification(index, 'key', value)
                            }
                            type="text"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-neutral-50 rounded-lg text-neutral-900">
                            {spec.key}
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        {isEditing ? (
                          <InputField
                            placeholder="Value (e.g., Samsung, Galaxy S23, 200g)"
                            value={spec.value}
                            onValueChange={(value) =>
                              updateSpecification(index, 'value', value)
                            }
                            type="text"
                          />
                        ) : (
                          <div className="px-3 py-2 bg-neutral-50 rounded-lg text-neutral-900">
                            {spec.value}
                          </div>
                        )}
                      </div>
                      {isEditing && (
                        <button
                          type="button"
                          onClick={() => removeSpecification(index)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200">
                          <IconTrash className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isEditing && (
                <p className="text-xs text-neutral-500 mt-2">
                  Optional: Add custom key-value pairs for technical
                  specifications
                </p>
              )}
            </div>

            {/* Category and Quantity Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Category *
                </label>
                {isEditing ? (
                  <DropDownInput
                    value={formData.category_id?.toLocaleLowerCase() || ''}
                    onChange={(value) =>
                      handleInputChange('category_id', value)
                    }
                    options={categories}
                  />
                ) : (
                  <div className="px-3 py-2 bg-neutral-50 rounded-lg text-neutral-900">
                    {equipment.category ||
                      equipment.category_id ||
                      'No category'}
                  </div>
                )}
                {errors.category_id && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.category_id}
                  </p>
                )}
              </div>

              {/* Total Quantity */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Total Quantity *
                </label>
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleInputChange(
                          'total_quantity',
                          Math.max(1, (formData.total_quantity || 1) - 1)
                        )
                      }
                      className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-100 transition-colors duration-200">
                      <IconMinus className="h-4 w-4 text-neutral-600" />
                    </button>
                    <InputField
                      placeholder="1"
                      value={(formData.total_quantity || 0).toString()}
                      onValueChange={(value) =>
                        handleInputChange(
                          'total_quantity',
                          parseInt(value) || 1
                        )
                      }
                      type="text"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleInputChange(
                          'total_quantity',
                          (formData.total_quantity || 0) + 1
                        )
                      }
                      className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-100 transition-colors duration-200">
                      <IconPlus className="h-4 w-4 text-neutral-600" />
                    </button>
                  </div>
                ) : (
                  <div className="px-3 py-2 bg-neutral-50 rounded-lg text-neutral-900">
                    {equipment.total_quantity}
                  </div>
                )}
                {errors.total_quantity && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.total_quantity}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
