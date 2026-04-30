import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database.types'

/**
 * Browser Supabase client — singleton.
 *
 * Using a module-level singleton avoids creating multiple GoTrue instances
 * (which would cause duplicate auth listeners and session conflicts).
 * Safe to import in any Client Component.
 */
export const supabase = createBrowserClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
