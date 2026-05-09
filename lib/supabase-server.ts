import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options))
          } catch (err) {
            // Setting cookies inside a Server Component throws. The middleware
            // refreshes the session on every request, so this is non-fatal —
            // log it so we notice if it ever fires from a Route Handler /
            // Server Action where it WOULD matter.
            console.error('[supabase-server] cookies.setAll failed:', err)
          }
        },
      },
    }
  )
}
