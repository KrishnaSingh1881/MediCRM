'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { Search, LogOut, User as UserIcon, Settings, LogOut as LogoutIcon } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useUser } from '@/hooks/useUser'
import { supabase } from '@/lib/supabase/client'
import { toast } from 'sonner'
import NotificationBell from '@/components/shared/NotificationBell'

// ─── Twilight Blossom tokens ───────────────────────────────────────────────────
const TB = {
  rose:       '#f43f5e',
  blush:      '#f9a8c9',
  violet:     '#a78bfa',
  borderDark: 'rgba(255,255,255,0.08)',
}

function Topbar() {
  const router = useRouter()
  const { profile, loading } = useUser()

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      router.push('/login')
      toast.success('Signed out successfully')
    } catch (error: any) {
      toast.error(error.message || 'Logout failed')
    }
  }

  return (
    <header
      className="h-16 flex items-center gap-4 px-6 flex-shrink-0 sticky top-0 z-40"
      style={{
        background: 'rgba(10,14,28,0.70)',
        borderBottom: `1px solid ${TB.borderDark}`,
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      {/* Search */}
      <div
        className="hidden md:flex items-center gap-2 flex-1 max-w-sm rounded-xl px-3 py-2"
        style={{
          background: 'rgba(255,255,255,0.05)',
          border: `1px solid ${TB.borderDark}`,
        }}
      >
        <Search size={14} style={{ color: 'rgba(71,85,105,1)' }} />
        <input
          placeholder="Search patients, appointments…"
          className="bg-transparent text-sm outline-none flex-1 text-slate-200 placeholder:text-slate-500"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Notification Bell (existing component, styled) */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          <NotificationBell />
        </div>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 pl-2 rounded-xl transition-all outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40">
              <div className="hidden sm:block text-right">
                <p
                  className="text-xs font-semibold leading-tight text-slate-100"
                  style={{ fontFamily: "'Sora', sans-serif" }}
                >
                  {loading ? '…' : profile?.full_name || 'User'}
                </p>
                <p
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: 'rgba(71,85,105,1)', fontFamily: "'DM Sans', sans-serif" }}
                >
                  {profile?.role || 'Guest'}
                </p>
              </div>
              <Avatar className="h-8 w-8 border border-white/10">
                <AvatarImage src={profile?.avatar_url || ''} />
                <AvatarFallback
                  className="text-white text-xs font-bold"
                  style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})` }}
                >
                  {profile?.full_name?.charAt(0) || <UserIcon size={14} />}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-56 mt-2 border-white/10"
            style={{
              background: 'rgba(13,20,36,0.95)',
              backdropFilter: 'blur(16px)',
              border: `1px solid ${TB.borderDark}`,
            }}
          >
            <DropdownMenuLabel className="text-slate-300">My Account</DropdownMenuLabel>
            <DropdownMenuSeparator className="border-white/10" />
            <DropdownMenuItem className="cursor-pointer text-slate-400 hover:text-slate-100 focus:text-slate-100">
              <UserIcon className="mr-2 h-4 w-4" />
              <span>Profile Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer text-slate-400 hover:text-slate-100 focus:text-slate-100">
              <Settings className="mr-2 h-4 w-4" />
              <span>System Preferences</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="border-white/10" />
            <DropdownMenuItem
              className="cursor-pointer focus:text-rose-400"
              style={{ color: TB.rose }}
              onClick={handleLogout}
            >
              <LogoutIcon className="mr-2 h-4 w-4" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

export default React.memo(Topbar)
