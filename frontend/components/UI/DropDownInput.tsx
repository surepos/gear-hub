import { useState, useRef, useEffect } from 'react';
import { DropdownInputProps } from '@/types';
import clsx from 'clsx';
import { IconChevronDown } from '@tabler/icons-react';

export default function DropdownInput({
  label = '',
  value,
  onChange,
  options,
  className,
}: DropdownInputProps & { className?: string }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex flex-col gap-2.5 w-full relative" ref={wrapperRef}>
      {label && (
        <div className="font-medium text-[14px] tracking-[0.5%] leading-[16px] text-[#7F7F7F]">
          {label}
        </div>
      )}

      {/* Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={clsx(
          'w-full font-normal text-xs tracking-[0.5%] leading-[14px] text-black rounded-[8px] border border-[#E8E8E8] bg-white p-2.5 text-left focus:outline-none transition-all duration-200 flex items-center justify-between',
          open && 'bg-blue-50 border-[#5927FF] ring-1 ring-black',
          className
        )}>
        <span>
          {options.find((opt) => opt.value === value)?.label || 'Select...'}
        </span>
        <span
          className={clsx(
            'transition-transform duration-200',
            open && 'rotate-180'
          )}>
          <IconChevronDown size={16} stroke={1.5} />
        </span>
      </button>

      {open && (
        <ul className="absolute left-0 top-10 w-full bg-white border border-[#E8E8E8] rounded-[8px] shadow-md z-10">
          {options.map((option, index) => (
            <li
              key={`${option.value}-${index}`}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={clsx(
                'px-3 py-2 cursor-pointer font-normal text-xs tracking-[0.5%] leading-[14px] text-black',
                option.value === value && 'bg-[#E8E8E8]'
              )}>
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
