'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { Equipment } from '@/types';

interface RequestItem {
  id: string;
  equipment: Equipment;
  pickupDate: Date | undefined;
  pickupTime: string;
  returnDate: Date | undefined;
  returnTime: string;
  quantity: number;
  addedAt: Date;
}

interface RequestContextType {
  requestItems: RequestItem[];
  isHydrated: boolean;
  addToRequests: (
    equipment: Equipment,
    pickupDate: Date | undefined,
    pickupTime: string,
    returnDate: Date | undefined,
    returnTime: string,
    quantity: number
  ) => void;
  removeFromRequests: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearRequests: () => void;
}

const RequestContext = createContext<RequestContextType | undefined>(undefined);

export const useRequest = () => {
  const context = useContext(RequestContext);
  if (!context) {
    throw new Error('useRequest must be used within a RequestProvider');
  }
  return context;
};

interface RequestProviderProps {
  children: ReactNode;
}

export const RequestProvider = ({ children }: RequestProviderProps) => {
  const [requestItems, setRequestItems] = useState<RequestItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load from localStorage after hydration
  useEffect(() => {
    const saved = localStorage.getItem('requestItems');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Convert date strings back to Date objects
        const items = parsed.map(
          (
            item: RequestItem & {
              pickupDate: string;
              returnDate: string;
              addedAt: string;
            }
          ) => ({
            ...item,
            pickupDate: item.pickupDate ? new Date(item.pickupDate) : undefined,
            returnDate: item.returnDate ? new Date(item.returnDate) : undefined,
            addedAt: new Date(item.addedAt),
          })
        );
        setRequestItems(items);
      } catch (error) {
        console.error('Error parsing saved request items:', error);
      }
    }
    setIsHydrated(true);
  }, []);

  const addToRequests = (
    equipment: Equipment,
    pickupDate: Date | undefined,
    pickupTime: string,
    returnDate: Date | undefined,
    returnTime: string,
    quantity: number
  ) => {
    const newItem: RequestItem = {
      id: `${equipment.id}-${Date.now()}`,
      equipment,
      pickupDate,
      pickupTime,
      returnDate,
      returnTime,
      quantity,
      addedAt: new Date(),
    };

    setRequestItems((prev) => [...prev, newItem]);
  };

  const removeFromRequests = (id: string) => {
    setRequestItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    setRequestItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const clearRequests = () => {
    setRequestItems([]);
  };

  // Save to localStorage whenever requestItems change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('requestItems', JSON.stringify(requestItems));
    }
  }, [requestItems]);

  return (
    <RequestContext.Provider
      value={{
        requestItems,
        isHydrated,
        addToRequests,
        removeFromRequests,
        updateQuantity,
        clearRequests,
      }}>
      {children}
    </RequestContext.Provider>
  );
};
