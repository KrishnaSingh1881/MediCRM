import React from 'react'
import Sidebar from '@/components/shared/Sidebar'
import Topbar from '@/components/shared/Topbar'
import { AmbientBackground } from '@/components/dashboard/AmbientBackground'

/**
 * Shared layout for all authenticated dashboard routes.
 * Applies Twilight Blossom glassmorphism ambient layer behind the shell.
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative flex h-screen overflow-hidden">
      <AmbientBackground />

      {/* ── Glassmorphic Sidebar ─────────────────────────────────────────── */}
      <Sidebar />

      {/* ── Main content column ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          <div className="container mx-auto p-6 md:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
