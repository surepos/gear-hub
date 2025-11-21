import { StaticImageData } from 'next/image';

export interface Equipment {
  id: string;
  name: string;
  category_id: string;
  description: string;
  image_url: string;
  status: 'available' | 'unavailable';
  total_quantity: number;
  available_quantity: number;
  specifications?: Record<string, string>;
  category?: string;
  image?: StaticImageData;
}

export interface InputProps {
  placeholder?: string;
  onValueChange: (value: string) => void;
  value: string;
  type?: string;
  className?: string;
  onFocus?: () => void;
}

export interface DropdownInputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}
