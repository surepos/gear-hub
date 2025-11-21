'use client';

import { useState, useEffect } from 'react';
import {
  IconUsers,
  IconMail,
  IconCalendar,
  IconEye,
  IconEdit,
  IconTrash,
  IconUser,
  IconTrendingUp,
  IconArrowUp,
  IconArrowDown,
  IconMinus,
} from '@tabler/icons-react';
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import DropDownInput from '@/components/UI/DropDownInput';

interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'student' | 'teacher' | 'admin';
  created_at: string;
  updated_at: string;
  booking_stats?: {
    total_bookings: number;
    active_bookings: number;
    completed_bookings: number;
    last_booking_date?: string;
  };
}

interface UserStats {
  total_users: number;
  by_role: {
    student: number;
    teacher: number;
  };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'name' | 'email' | 'created_at' | 'bookings'
  >('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const statusOptions = [
    { value: 'all', label: 'All Roles' },
    { value: 'student', label: 'Students' },
    { value: 'teacher', label: 'Teachers' },
  ];

  useEffect(() => {
    fetchUsers();
    fetchUserStats();
  }, []);

  useEffect(() => {
    filterAndSortUsers();
  }, [users, searchTerm, roleFilter, sortBy, sortOrder]);

  const fetchUsers = async () => {
    try {
      setLoading(true);

      // Fetch all users
      const usersResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/profiles`
      );
      const usersData = await usersResponse.json();

      // Fetch booking stats for each user
      const usersWithStats = await Promise.all(
        usersData.map(async (user: User) => {
          try {
            const bookingsResponse = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL}/api/v1/profiles/${user.id}/bookings`
            );
            const bookingsData = await bookingsResponse.json();

            const totalBookings = bookingsData.total_bookings || 0;
            const activeBookings =
              bookingsData.bookings?.filter(
                (b: { status: string }) => b.status === 'checked-out'
              ).length || 0;
            const completedBookings =
              bookingsData.bookings?.filter(
                (b: { status: string }) => b.status === 'returned'
              ).length || 0;
            const lastBookingDate = bookingsData.bookings?.[0]?.created_at;

            return {
              ...user,
              booking_stats: {
                total_bookings: totalBookings,
                active_bookings: activeBookings,
                completed_bookings: completedBookings,
                last_booking_date: lastBookingDate,
              },
            };
          } catch (err) {
            return {
              ...user,
              booking_stats: {
                total_bookings: 0,
                active_bookings: 0,
                completed_bookings: 0,
              },
            };
          }
        })
      );

      setUsers(usersWithStats);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserStats = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/profiles/stats/summary`
      );
      const stats = await response.json();
      console.log('User stats response:', stats);
      setUserStats(stats);
    } catch (err) {
      console.error('Error fetching user stats:', err);
    }
  };

  const filterAndSortUsers = () => {
    let filtered = [...users];

    // Filter by search term
    if (searchTerm.trim()) {
      filtered = filtered.filter(
        (user) =>
          user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by role
    if (roleFilter !== 'all') {
      filtered = filtered.filter((user) => user.role === roleFilter);
    }

    // Sort users
    filtered.sort((a, b) => {
      let aValue: string | number | Date, bValue: string | number | Date;

      switch (sortBy) {
        case 'name':
          aValue = a.full_name.toLowerCase();
          bValue = b.full_name.toLowerCase();
          break;
        case 'email':
          aValue = a.email.toLowerCase();
          bValue = b.email.toLowerCase();
          break;
        case 'created_at':
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
        case 'bookings':
          aValue = a.booking_stats?.total_bookings || 0;
          bValue = b.booking_stats?.total_bookings || 0;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredUsers(filtered);
  };

  const handleSort = (field: 'name' | 'email' | 'created_at' | 'bookings') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'teacher':
        return <IconUser className="h-4 w-4 text-blue-600" />;
      case 'student':
        return <IconUser className="h-4 w-4 text-green-600" />;
      default:
        return <IconUser className="h-4 w-4 text-gray-600" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'teacher':
        return 'bg-blue-100 text-blue-800 border-blue-500';
      case 'student':
        return 'bg-green-100 text-green-800 border-green-500';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-500';
    }
  };

  const getSortIcon = (field: string) => {
    if (sortBy !== field)
      return <IconMinus className="h-4 w-4 text-gray-400" />;
    return sortOrder === 'asc' ? (
      <IconArrowUp className="h-4 w-4 text-blue-600" />
    ) : (
      <IconArrowDown className="h-4 w-4 text-blue-600" />
    );
  };

  if (loading) {
    return (
      <div className="p-6">
        <SkeletonTheme baseColor="#f3f4f6" highlightColor="#e5e7eb">
          <div className="flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <Skeleton height={32} width={300} className="rounded-lg" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} height={120} className="rounded-xl" />
              ))}
            </div>

            <div className="bg-white rounded-xl border border-neutral-200 p-6">
              <Skeleton height={400} className="rounded-xl" />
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
            onClick={fetchUsers}
            className="mt-4 px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold text-black tracking-[0.5%] leading-[26px]">
            User Management
          </h1>
          <p className="text-[#7F7F7F] text-[16px] tracking-[0.5%] leading-[18px] font-normal">
            Manage users, view activity, and track engagement
          </p>
        </div>

        <div className="flex gap-3 w-1/2">
          <div className="w-1/3">
            <DropDownInput
              options={statusOptions}
              value={roleFilter}
              onChange={(value: string) => setRoleFilter(value)}
            />
          </div>
          <input
            type="text"
            placeholder="Email"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3 py-1.5 border text-black border-neutral-300 rounded-lg focus:ring-black focus:border-black outline-none transition-colors w-2/3"
          />
        </div>
      </div>

      {/* User Statistics */}
      {userStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600 font-medium">
                  Total Users
                </p>
                <p className="text-3xl font-bold text-black mt-2">
                  {userStats.total_users || users.length}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <IconTrendingUp className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-neutral-500">All time</span>
                </div>
              </div>
              <div className="p-3 bg-neutral-800 rounded-lg">
                <IconUsers className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600 font-medium">Students</p>
                <p className="text-3xl font-bold text-black mt-2">
                  {userStats.by_role?.student ||
                    users.filter((u) => u.role === 'student').length}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-neutral-500">
                    {(() => {
                      const totalUsers = userStats.total_users || users.length;
                      const studentCount =
                        userStats.by_role?.student ||
                        users.filter((u) => u.role === 'student').length;
                      return totalUsers > 0
                        ? Math.round((studentCount / totalUsers) * 100)
                        : 0;
                    })()}
                    % of total
                  </span>
                </div>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <IconUser className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-neutral-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600 font-medium">Teachers</p>
                <p className="text-3xl font-bold text-black mt-2">
                  {userStats.by_role?.teacher ||
                    users.filter((u) => u.role === 'teacher').length}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-sm text-neutral-500">
                    {(() => {
                      const totalUsers = userStats.total_users || users.length;
                      const teacherCount =
                        userStats.by_role?.teacher ||
                        users.filter((u) => u.role === 'teacher').length;
                      return totalUsers > 0
                        ? Math.round((teacherCount / totalUsers) * 100)
                        : 0;
                    })()}
                    % of total
                  </span>
                </div>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <IconUser className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('name')}
                    className="flex items-center gap-2 text-sm font-semibold text-neutral-700 hover:text-neutral-900 transition-colors">
                    User
                    {getSortIcon('name')}
                  </button>
                </th>
                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('email')}
                    className="flex items-center gap-2 text-sm font-semibold text-neutral-700 hover:text-neutral-900 transition-colors">
                    Email
                    {getSortIcon('email')}
                  </button>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-sm font-semibold text-neutral-700">
                    Role
                  </span>
                </th>
                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('bookings')}
                    className="flex items-center gap-2 text-sm font-semibold text-neutral-700 hover:text-neutral-900 transition-colors">
                    Bookings
                    {getSortIcon('bookings')}
                  </button>
                </th>
                <th className="px-6 py-4 text-left">
                  <button
                    onClick={() => handleSort('created_at')}
                    className="flex items-center gap-2 text-sm font-semibold text-neutral-700 hover:text-neutral-900 transition-colors">
                    Joined
                    {getSortIcon('created_at')}
                  </button>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-sm font-semibold text-neutral-700">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-neutral-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-neutral-100 rounded-full flex items-center justify-center">
                        <IconUser className="h-5 w-5 text-neutral-600" />
                      </div>
                      <div>
                        <div className="font-medium text-neutral-900">
                          {user.full_name}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <IconMail className="h-4 w-4 text-neutral-400" />
                      <span className="text-sm text-neutral-600">
                        {user.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${getRoleColor(
                        user.role
                      )}`}>
                      {getRoleIcon(user.role)}
                      {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-sm font-semibold text-neutral-900">
                          {user.booking_stats?.total_bookings || 0}
                        </div>
                        <div className="text-xs text-neutral-500">Total</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-semibold text-blue-600">
                          {user.booking_stats?.active_bookings || 0}
                        </div>
                        <div className="text-xs text-neutral-500">Active</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-semibold text-green-600">
                          {user.booking_stats?.completed_bookings || 0}
                        </div>
                        <div className="text-xs text-neutral-500">Done</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <IconCalendar className="h-4 w-4 text-neutral-400" />
                      <span className="text-sm text-neutral-600">
                        {new Date(user.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-neutral-400 hover:text-blue-600 transition-colors">
                        <IconEye className="h-4 w-4" />
                      </button>
                      <button className="p-2 text-neutral-400 hover:text-green-600 transition-colors">
                        <IconEdit className="h-4 w-4" />
                      </button>
                      <button className="p-2 text-neutral-400 hover:text-red-600 transition-colors">
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="text-center py-12">
            <IconUsers className="h-12 w-12 text-neutral-300 mx-auto mb-4" />
            <p className="text-neutral-500 text-lg">No users found</p>
          </div>
        )}
      </div>
    </div>
  );
}
