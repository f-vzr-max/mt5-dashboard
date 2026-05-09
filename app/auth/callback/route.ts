import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      const target = new URL('/login', origin)
      target.searchParams.set('error', error.message)
      return NextResponse.redirect(target)
    }
  }

  // If `next` is a relative path, use it verbatim; otherwise fall back to root
  // to prevent open-redirect via attacker-supplied URLs.
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'
  return NextResponse.redirect(new URL(safeNext, origin))
}
