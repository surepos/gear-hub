'use client';

import { images } from '@/constants';
import Image from 'next/image';
import { IconBell } from '@tabler/icons-react';
import { getUser } from '@/actions/auth';
import { useEffect, useState } from 'react';

export default function Navbar() {
  const [userName, setUserName] = useState('User');
  const [userRole, setUserRole] = useState('Student');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      const { user } = await getUser();
      if (user) {
        setIsLoggedIn(true);
        setUserName(user?.user_metadata?.full_name || 'User');
        setUserRole(user?.user_metadata?.role || 'Student');
      } else {
        setIsLoggedIn(false);
      }
    };
    fetchUser();
  }, []);

  if (!isLoggedIn) {
    return null;
  }

  return (
    <div className="w-full flex items-center justify-between bg-white px-8">
      <div className="flex items-center justify-center gap-2">
        <p className="text-[16px] font-medium text-black tracking-[0.5%] leading-[18px]">
          Hello {userName.split(' ')[0]}
        </p>
        <Image src={images.wave} alt="wave" className="w-7 h-7 mb-1" />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative h-12 w-13 p-2 rounded-xl bg-neutral-200 flex items-center justify-center">
          <IconBell className="h-6 w-6 text-black cursor-pointer" />
        </div>

        <div className="flex items-center gap-2 cursor-pointer rounded-xl p-1 border">
          <Image
            src={images.profile}
            alt="Profile"
            className="h-10 w-10 rounded-[6px]"
          />
          <span className="flex flex-col items-center justify-center px-4">
            <span className="text-[14px] font-medium tracking-[0.5%] leading-[16px] text-black">
              {userName}
            </span>
            <span className="text-[12px] font-normal tracking-[0.5%] leading-[16px] text-gray-600">
              {userRole}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
