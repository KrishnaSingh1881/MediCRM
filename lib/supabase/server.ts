import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database.types'

/**
 * Cookie-based Supabase client for Server Components and Route Handlers.
 *
 * Must be a factory function (not a singleton) because each request has its
 * own cookie store. Reads and writes cookies so that session tokens are
 * refreshed transparently on the server.
 *
 * Usage:
 *   const supabase = await createSupabaseServerClient()
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // setAll is called from Server Components where cookies cannot be
            // mutated. The middleware handles session refresh in that case.
          }
        },
      },
    }
  )
}

/**
 * Service-role Supabase client for privileged server-side operations.
 *
 * Bypasses Row-Level Security — use ONLY in API routes and server-side code.
 * NEVER import this in Client Components or expose it to the browser.
 *
 * REQ-SEC-4: The service role key is server-side only.
 *
 * Usage:
 *   const adminClient = createServiceRoleClient()
 */
export function createServiceRoleClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        // Disable auto-refresh and session persistence — this client is
        // ephemeral and used only for admin operations within a single request.
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
