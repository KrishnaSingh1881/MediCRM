'use client'

import dynamic from 'next/dynamic'

/**
 * AmbientBackground — Client Component wrapper for the decorative background.
 * Using next/dynamic with ssr:false here is valid because this is a Client Component.
 */
const BackgroundPaths = dynamic(
  () => import('@/components/ui/background-paths').then(m => ({ default: m.BackgroundPaths })),
  { ssr: false, loading: () => null }
)

export function AmbientBackground() {
  return (
    <>
      {/* ── Twilight Blossom fixed ambient background ────────────────────── */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#0b0f1a] via-[#0d1424] to-[#0f0b1e]" />
      <div className="fixed inset-0 -z-10 opacity-[0.15] pointer-events-none select-none">
        <BackgroundPaths title="" />
      </div>
    </>
  )
}
