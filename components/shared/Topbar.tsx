'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { Search, LogOut, User as UserIcon, Settings } from 'lucide-react'
import NotificationBell from '@/components/shared/NotificationBell'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { useUser } from '@/hooks/useUser'
import { supabase } from '@/lib/supabase/client'
import { toast } from 'sonner'

/**
 * Topbar component for the MediCRM Dashboard.
 * 
 * Features:
 * - Global search (placeholder).
 * - Notification bell (placeholder).
 * - User profile dropdown with logout functionality.
 */

export default function Topbar() {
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
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Global Search */}
      <div className="relative w-full max-w-md hidden md:block">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search patients, appointments..."
          className="w-full bg-muted/40 pl-9 border-none focus-visible:ring-1 focus-visible:ring-primary/50"
        />
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-4 ml-auto">
        {/* Notifications */}
        <NotificationBell />

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-3 p-1 pl-2 rounded-full hover:bg-muted transition-colors outline-none">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium leading-none text-foreground">
                  {loading ? '...' : (profile?.full_name || 'User')}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1">
                  {profile?.role || 'Guest'}
                </p>
              </div>
              <Avatar className="h-8 w-8 border border-white/10">
                <AvatarImage src={profile?.avatar_url || ''} />
                <AvatarFallback className="bg-primary/20 text-primary">
                  {profile?.full_name?.charAt(0) || <UserIcon size={16} />}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mt-2">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer">
              <UserIcon className="mr-2 h-4 w-4" />
              <span>Profile Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              <span>System Preferences</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-rose focus:text-rose cursor-pointer"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
