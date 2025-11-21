'use client';

import { useState } from 'react';
import { images } from '@/constants';
import Image from 'next/image';
import InputField from '@/components/UI/InputField';
import { useRouter } from 'next/navigation';
import GoogleSignIn from '@/components/GoogleAuth';
import { SidebarDashboard } from '@/components/UI/Dashboard';
import { signIn } from '@/actions/auth';

// Admin check function
const isAdmin = (email: string) => {
  return email === process.env.NEXT_PUBLIC_ADMIN_EMAIL;
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const { status, user } = await signIn({ email, password });

      if (status === 'User logged in successfully' && user) {
        // Skip profile creation for admin users
        if (!isAdmin(user.email || '')) {
          // Check if profile exists, if not create one
          try {
            const response = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL}/api/v1/profiles/${user.id}`
            );
            if (!response.ok) {
              // Profile doesn't exist, create one
              const profileData = {
                id: user.id,
                email: user.email || '',
                full_name:
                  user.user_metadata?.full_name ||
                  user.user_metadata?.name ||
                  'User',
                role: user.user_metadata?.role || 'student',
              };

              await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/v1/profiles`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(profileData),
                }
              );
            }
          } catch (profileError) {
            console.error('Error checking/creating profile:', profileError);
          }
        }

        router.push('/');
      } else {
        setError(status);
        if (status === 'Invalid login credentials') {
          setError(
            'Invalid email or password. Please check your credentials and try again.'
          );
        } else if (status === 'Email not confirmed') {
          setError(
            'Email not confirmed. Please check your email for a confirmation link.'
          );
        }
      }
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      console.log('Login attempt:', { email, password });
    }
  };

  return (
    <SidebarDashboard>
      <div className="h-full w-full flex flex-col items-center justify-center relative">
        <div className="w-full max-w-[350px] px-4 flex flex-col items-center justify-center gap-7.5">
          <div className="h-10 w-10">
            <Image src={images.logo} alt="Echolab Logo" />
          </div>
          <div className="w-full flex flex-col items-center justify-center gap-3.5">
            {error && (
              <div className="w-full p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}
            <form
              onSubmit={handleSubmit}
              className="w-full flex flex-col items-center justify-center gap-2">
              <InputField
                value={email}
                onValueChange={(value) => {
                  setEmail(value);
                  if (error) setError('');
                }}
                placeholder="Email"
              />

              <InputField
                value={password}
                onValueChange={(value) => {
                  setPassword(value);
                  if (error) setError('');
                }}
                placeholder="Password"
                type="password"
              />

              <div className="self-end">
                <div className="text-xs font-normal tracking-[0.5%] leading-[12px] text-neutral-800 transition-transform duration-200 hover:scale-105 cursor-pointer">
                  Forgot password?
                </div>
              </div>

              <button
                type="submit"
                className="py-2.5 px-3 tracking-[0.5%] leading-[16px] rounded-lg font-medium text-sm w-full text-center text-white bg-black transition-transform duration-200 hover:scale-102 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                Login
              </button>
            </form>

            <div className="flex items-center gap-2 self-start">
              <p className="text-xs font-normal tracking-[0.5%] leading-[12px] text-neutral-700">
                Don&apos;t have an account?{' '}
              </p>
              <p
                onClick={() => router.push('/register')}
                className="text-black font-bold cursor-pointer transition-transform duration-200 hover:scale-105 text-xs  tracking-[0.5%] leading-[12px]">
                Create Account
              </p>
            </div>
          </div>
          <div className="w-full flex items-center justify-center gap-2.5">
            <div className="w-full border border-tertiary" />
            <div className="text-xs font-normal tracking-[0.5%] leading-[14px] placeholder-text">
              or
            </div>
            <div className="w-full border border-tertiary" />
          </div>
          <GoogleSignIn />
        </div>
      </div>
    </SidebarDashboard>
  );
}
