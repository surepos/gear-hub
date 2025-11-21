import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// Admin check function
const isAdmin = (email: string) => {
  return email === process.env.NEXT_PUBLIC_ADMIN_EMAIL;
};

export async function GET(request: Request) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  let next = searchParams.get('next') ?? '/';

  if (!next.startsWith('/')) {
    next = '/';
  }

  if (code) {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.user) {
      return NextResponse.redirect(`${origin}/auth/auth-code-error`);
    }

    try {
      // Skip profile creation for admin users
      if (!isAdmin(data.user.email || '')) {
        // Check if profile exists
        const { data: existingProfile, error: profileError } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .single();

        if (profileError && profileError.code !== 'PGRST116') {
          console.error('Error checking profile:', profileError);
        }

        if (!existingProfile) {
          const profileData = {
            id: data.user.id,
            email: data.user.email || '',
            full_name:
              data.user.user_metadata?.full_name ||
              data.user.user_metadata?.name ||
              'Google User',
            role: 'student',
          };

          // Create profile using backend API
          const response = await fetch(`${apiUrl}/api/v1/profiles`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(profileData),
          });

          if (!response.ok) {
            const errorData = await response.json();
            console.error('Backend error creating profile:', errorData);
          }
        }
      }
    } catch (profileError) {
      console.error('Error in profile creation:', profileError);
    }

    // Redirect user
    const forwardedHost = request.headers.get('x-forwarded-host');
    const isLocalEnv = process.env.NODE_ENV === 'development';

    if (isLocalEnv) {
      return NextResponse.redirect(`${origin}${next}`);
    } else if (forwardedHost) {
      return NextResponse.redirect(`https://${forwardedHost}${next}`);
    } else {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}
