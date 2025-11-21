'use client';

import * as React from 'react';
import { ChevronDownIcon } from 'lucide-react';

import { Button } from '@/components/UI/button';
import { Calendar } from '@/components/UI/calendar';
import { Input } from '@/components/UI/input';
import { Label } from '@/components/UI/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/UI/popover';

interface Calendar24Props {
  date?: Date | undefined;
  onDateChange?: (date: Date | undefined) => void;
  time?: string;
  onTimeChange?: (time: string) => void;
}

export function Calendar24({
  date,
  onDateChange,
  time,
  onTimeChange,
}: Calendar24Props) {
  const [open, setOpen] = React.useState(false);
  const [internalDate, setInternalDate] = React.useState<Date | undefined>(
    date
  );
  const [internalTime, setInternalTime] = React.useState<string>(
    time || '10:30:00'
  );

  return (
    <div className="flex gap-4">
      <div className="flex flex-col gap-3 text-neutral-500">
        <Label htmlFor="date-picker" className="px-1">
          Date
        </Label>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              id="date-picker"
              className="w-32 justify-between font-normal border-neutral-200 ">
              {internalDate ? internalDate.toLocaleDateString() : 'Select date'}
              <ChevronDownIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto overflow-hidden p-0 border border-neutral-200 bg-neutral-800"
            align="start">
            <Calendar
              mode="single"
              selected={internalDate}
              captionLayout="dropdown"
              onSelect={(selectedDate) => {
                setInternalDate(selectedDate);
                onDateChange?.(selectedDate);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex flex-col gap-3 text-neutral-500">
        <Label htmlFor="time-picker" className="px-1">
          Time
        </Label>
        <Input
          type="time"
          id="time-picker"
          step="1"
          value={internalTime}
          onChange={(e) => {
            setInternalTime(e.target.value);
            onTimeChange?.(e.target.value);
          }}
          className="bg-background border border-neutral-200 appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
        />
      </div>
    </div>
  );
}
