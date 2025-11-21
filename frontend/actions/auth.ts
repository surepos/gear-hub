'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/utils/admin';

export async function getUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    return { status: 'Error getting user', user: null };
  }
  return { status: 'User fetched successfully', user: data?.user };
}

export async function signUp(userData: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: string;
}) {
  const supabase = await createClient();

  const { error, data } = await supabase.auth.signUp({
    email: userData.email,
    password: userData.password,
    options: {
      data: {
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        full_name: `${userData.firstName} ${userData.lastName}`,
      },
    },
  });

  if (error) {
    return {
      status: error?.message,
      user: null,
    };
  } else if (data?.user?.identities?.length === 0) {
    return {
      status: 'User already exists',
      user: null,
    };
  }

  revalidatePath('/', 'layout');

  // Redirect to admin if admin email
  if (isAdmin(userData.email)) {
    redirect('/admin');
  }

  return { status: 'User created successfully', user: data?.user };
}

export async function signIn(userData: { email: string; password: string }) {
  const supabase = await createClient();

  const { error, data } = await supabase.auth.signInWithPassword({
    email: userData.email,
    password: userData.password,
  });

  if (error) {
    return { status: error?.message, user: null };
  }

  revalidatePath('/', 'layout');

  // Redirect to admin if admin email
  if (isAdmin(userData.email)) {
    redirect('/admin');
  }

  return {
    status: 'User logged in successfully',
    user: data?.user,
  };
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    redirect('/error');
  }
  revalidatePath('/', 'layout');
  redirect('/login');
  return { status: 'User logged out successfully', user: null };
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${
        process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      }/auth/callback`,
    },
  });
  if (error) {
    return { status: error?.message };
  }
  if (data?.url) {
    redirect(data.url);
  }
  return { status: 'OAuth URL not available' };
}

export async function getProfile(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    return { status: 'Error fetching profile', profile: null };
  }
  return { status: 'Profile fetched successfully', profile: data };
}
