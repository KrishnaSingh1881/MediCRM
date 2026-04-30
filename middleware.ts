import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { decodeJwt } from 'jose'

/**
 * Next.js Middleware for MediCRM.
 *
 * Role resolution — two-step:
 *  1. JWT custom claim `user_role` (fast — requires Supabase Auth Hook)
 *  2. Fallback: service-role DB lookup on `profiles` (always works, no Auth Hook needed)
 */

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } }    = await supabase.auth.getUser()
  const { data: { session } } = await supabase.auth.getSession()

  const url = request.nextUrl.clone()

  // ── Unauthenticated guard ───────────────────────────────────────────────────
  const protectedPrefixes = ['/admin', '/doctor', '/receptionist', '/patient']
  const isProtected = protectedPrefixes.some(p => url.pathname.startsWith(p))

  if (!user && (isProtected || url.pathname === '/')) {
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // ── Authenticated routing ───────────────────────────────────────────────────
  if (user && session) {
    try {
      // Step 1: JWT claim (fast — set by Supabase Auth Hook if configured)
      const payload = decodeJwt(session.access_token) as { user_role?: string }
      let role = payload.user_role

      // Step 2: DB fallback — reads role from profiles using the service role key (bypasses RLS)
      // This ensures routing works even without a custom Auth Hook configured
      if (!role) {
        const svc = createServerClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!,
          {
            cookies: { getAll: () => [], setAll: () => {} },
            // @ts-expect-error — service role client doesn't need auth options here
            auth: { autoRefreshToken: false, persistSession: false },
          }
        )
        const { data } = await svc.from('profiles').select('role').eq('id', user.id).single()
        role = data?.role ?? 'patient'
      }

      const validRoles = ['admin', 'doctor', 'receptionist', 'patient']
      const authPages  = ['/login', '/signup', '/doctor-signup']

      // Redirect authenticated users away from auth pages
      if (authPages.includes(url.pathname)) {
        url.pathname = `/${role}`
        return NextResponse.redirect(url)
      }

      // Root → role dashboard
      if (url.pathname === '/') {
        url.pathname = `/${role}`
        return NextResponse.redirect(url)
      }

      // Block cross-role access: e.g. patient trying to visit /admin
      const firstSegment = url.pathname.split('/')[1]
      if (validRoles.includes(firstSegment) && role && firstSegment !== role) {
        url.pathname = `/${role}`
        return NextResponse.redirect(url)
      }
    } catch (e) {
      console.error('Middleware error:', e)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
