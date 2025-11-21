'use client';

import { useState, useRef } from 'react';
import {
  IconX,
  IconPlus,
  IconMinus,
  IconPhoto,
  IconArrowRight,
  IconTrash,
} from '@tabler/icons-react';
import InputField from '@/components/UI/InputField';
import DropDownInput from '@/components/UI/DropDownInput';
import { Equipment } from '@/types';
import { uploadImageToSupabase } from '@/utils/supabase/storage';
import Image from 'next/image';

interface AddEquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (equipment: Omit<Equipment, 'id'>) => void;
}

const categories = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'sports', label: 'Sports' },
  { value: 'books', label: 'Books' },
  { value: 'lab-equipment', label: 'Lab Equipment' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'other', label: 'Other' },
];

export default function AddEquipmentModal({
  isOpen,
  onClose,
  onAdd,
}: AddEquipmentModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category_id: '',
    total_quantity: 1,
    image_url: '',
    specifications: '',
  });
  const [specifications, setSpecifications] = useState<
    Array<{ key: string; value: string }>
  >([]);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Equipment name is required';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    if (!formData.category_id) {
      newErrors.category_id = 'Category is required';
    }
    if (formData.total_quantity < 1) {
      newErrors.total_quantity = 'Quantity must be at least 1';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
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

      // Create equipment data with uploaded image URL
      const specificationsObj = specifications.reduce((acc, spec) => {
        if (spec.key.trim() && spec.value.trim()) {
          acc[spec.key] = spec.value;
        }
        return acc;
      }, {} as Record<string, string>);

      const equipmentData = {
        ...formData,
        image_url: imageUrl,
        specifications: specificationsObj,
        status: 'available' as const,
        available_quantity: formData.total_quantity,
      };

      await onAdd(equipmentData);

      // Reset form
      setFormData({
        name: '',
        description: '',
        category_id: '',
        total_quantity: 1,
        image_url: '',
        specifications: '',
      });
      setSpecifications([]);
      setSelectedFile(null);
      setImagePreview(null);
      setErrors({});
      onClose();
    } catch (error) {
      console.error('Error adding equipment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      category_id: '',
      total_quantity: 1,
      image_url: '',
      specifications: '',
    });
    setSpecifications([]);
    setSelectedFile(null);
    setImagePreview(null);
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white border border-neutral-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto dashboard-content">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-neutral-200">
          <h2 className="text-2xl font-semibold text-black tracking-[0.5%] leading-[26px]">
            Add New Equipment
          </h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer duration-200">
            <IconX className="h-5 w-5 text-neutral-600" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Equipment Name */}
          <div className="space-y-2">
            <label className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-neutral-600">
              Equipment Name *
            </label>
            <InputField
              placeholder="Enter equipment name"
              value={formData.name}
              onValueChange={(value) => handleInputChange('name', value)}
              type="text"
            />
            {errors.name && (
              <p className="text-red-500 text-sm">{errors.name}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-neutral-600">
              Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Enter equipment description"
              rows={3}
              className="w-full p-2.5 rounded-lg border border-neutral-300 focus:outline-none focus:ring-1 focus:ring-black focus:border-transparent bg-white placeholder-neutral-400 font-normal text-sm tracking-[0.5%] leading-[16px] text-black transition-all duration-200 resize-none"
            />
            {errors.description && (
              <p className="text-red-500 text-sm">{errors.description}</p>
            )}
          </div>

          {/* Specifications */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-neutral-600">
                Specifications
              </label>
              <button
                type="button"
                onClick={addSpecification}
                className="flex items-center gap-1 px-3 py-2 text-xs bg-neutral-800 text-white rounded-lg hover:scale-101 transition-all cursor-pointer duration-200">
                Add Field
              </button>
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
                      <InputField
                        placeholder="Key (e.g., brand, model, weight)"
                        value={spec.key}
                        onValueChange={(value) =>
                          updateSpecification(index, 'key', value)
                        }
                        type="text"
                      />
                    </div>
                    <div className="flex-1">
                      <InputField
                        placeholder="Value (e.g., Samsung, Galaxy S23, 200g)"
                        value={spec.value}
                        onValueChange={(value) =>
                          updateSpecification(index, 'value', value)
                        }
                        type="text"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSpecification(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-200">
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-neutral-500">
              Optional: Add custom key-value pairs for technical specifications
            </p>
          </div>

          {/* Category and Quantity Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category */}
            <div className="space-y-2">
              <label className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-neutral-600">
                Category *
              </label>
              <DropDownInput
                value={formData.category_id}
                onChange={(value) => handleInputChange('category_id', value)}
                options={categories}
              />
              {errors.category_id && (
                <p className="text-red-500 text-sm">{errors.category_id}</p>
              )}
            </div>

            {/* Quantity */}
            <div className="space-y-2">
              <label className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-neutral-600">
                Total Quantity *
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleInputChange(
                      'total_quantity',
                      Math.max(1, formData.total_quantity - 1)
                    )
                  }
                  className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-100 transition-colors duration-200">
                  <IconMinus className="h-4 w-4 text-neutral-600" />
                </button>
                <InputField
                  placeholder="1"
                  value={formData.total_quantity.toString()}
                  onValueChange={(value) =>
                    handleInputChange('total_quantity', parseInt(value) || 1)
                  }
                  type="text"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleInputChange(
                      'total_quantity',
                      formData.total_quantity + 1
                    )
                  }
                  className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-100 transition-colors duration-200">
                  <IconPlus className="h-4 w-4 text-neutral-600" />
                </button>
              </div>
              {errors.total_quantity && (
                <p className="text-red-500 text-sm">{errors.total_quantity}</p>
              )}
            </div>
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <label className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-neutral-600">
              Equipment Image
            </label>

            {/* File Upload Button */}
            <div className="flex items-center gap-6 justify-between">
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
                className="flex mt-3 w-60 h-40 items-center justify-center gap-2 px-4 py-2 border border-neutral-300 border-dashed cursor-pointer rounded-lg hover:bg-neutral-50 transition-all duration-200 font-medium text-sm tracking-[0.5%] leading-[16px] text-neutral-700 hover:scale-101 hover:border-neutral-400">
                <IconPhoto className="h-6 w-6" />
                <span className="text-center">
                  {selectedFile ? 'Change Image' : 'Select Image'}
                </span>
              </button>

              {/* Cool Arrow */}
              {imagePreview && (
                <div className="flex flex-col items-center justify-center">
                  <div className="relative">
                    <div className="w-12 h-12 bg-neutral-800 rounded-full flex items-center justify-center">
                      <IconArrowRight className="h-6 w-6 text-white animate-bounce" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-neutral-600 rounded-full animate-ping"></div>
                  </div>
                  <span className="text-xs text-neutral-500 mt-2 font-medium">
                    Preview
                  </span>
                </div>
              )}

              {imagePreview && (
                <div className="relative">
                  <div className="w-60 h-60 border-2 border-neutral-300 rounded-lg overflow-hidden flex items-center justify-center bg-neutral-50 shadow-lg">
                    <Image
                      src={imagePreview}
                      alt="Preview"
                      width={216}
                      height={216}
                      className="w-[90%] h-[90%] object-cover"
                    />
                  </div>
                  {/* Success indicator */}
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-neutral-800 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                </div>
              )}
            </div>

            {/* Image Preview */}

            {errors.image && (
              <p className="text-red-500 text-sm">{errors.image}</p>
            )}

            <p className="text-xs text-neutral-500">
              Upload an image file (JPG, PNG, GIF) - Max 5MB
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4 pt-4 ">
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2 border w-24 justify-center cursor-pointer border-neutral-300 text-neutral-700 rounded-lg hover:scale-101 transition-all duration-200 font-medium text-sm tracking-[0.5%] leading-[16px]">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage}
              className="px-6 py-2 w-24 justify-center bg-neutral-800 text-white rounded-lg hover:scale-101 cursor-pointer  disabled:cursor-not-allowed transition-all duration-200 font-medium text-sm tracking-[0.5%] leading-[16px] flex items-center gap-2">
              {isSubmitting || isUploadingImage ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </>
              ) : (
                <>Add</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
