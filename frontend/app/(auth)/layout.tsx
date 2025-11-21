import { getUser } from '@/actions/auth';
import { redirect } from 'next/navigation';

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const response = await getUser();
  console.log('Auth layout - Response:', response);

  if (response.status === 'User fetched successfully' && response.user) {
    
      console.log('Auth layout - Redirecting to dashboard');
      redirect('/');
  }

  console.log('Auth layout - Rendering children');
  return <>{children}</>;
}
