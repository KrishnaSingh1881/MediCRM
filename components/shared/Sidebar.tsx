'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useRole } from '@/hooks/useRole'
import { 
  LayoutDashboard, 
  Users, 
  UserRound, 
  Calendar, 
  ReceiptIndianRupee, 
  MessageSquareQuote, 
  History, 
  Settings,
  ClipboardList,
  Stethoscope,
  Bell,
  ArrowLeftRight,
  Menu,
  ChevronLeft
} from 'lucide-react'

/**
 * Sidebar component for the MediCRM Dashboard.
 * 
 * Provides role-specific navigation links and a collapsible design.
 * Themes follow the Twilight Blossom palette (#162147 navy, #F3F4D7 cream, #E09E80 peach).
 */

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
}

export default function Sidebar() {
  const pathname = usePathname()
  const { role, isAdmin, isDoctor, isReceptionist, isPatient } = useRole()
  const [isCollapsed, setIsCollapsed] = useState(false)

  // ---------------------------------------------------------------------------
  // Navigation Links Definition
  // ---------------------------------------------------------------------------

  const adminLinks: NavItem[] = [
    { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Patients', href: '/admin/patients', icon: Users },
    { label: 'Doctors', href: '/admin/doctors', icon: Stethoscope },
    { label: 'Appointments', href: '/admin/appointments', icon: Calendar },
    { label: 'Billing', href: '/admin/billing', icon: ReceiptIndianRupee },
    { label: 'Feedback', href: '/admin/feedback', icon: MessageSquareQuote },
    { label: 'Audit Log', href: '/admin/audit-log', icon: History },
    { label: 'Settings', href: '/admin/settings', icon: Settings },
  ]

  const doctorLinks: NavItem[] = [
    { label: 'Dashboard', href: '/doctor', icon: LayoutDashboard },
    { label: 'My Patients', href: '/doctor/patients', icon: Users },
    { label: 'Appointments', href: '/doctor/appointments', icon: Calendar },
    { label: 'Prescriptions', href: '/doctor/prescriptions', icon: ClipboardList },
    { label: 'Follow-ups', href: '/doctor/follow-ups', icon: Bell },
    { label: 'Referrals', href: '/doctor/referrals', icon: ArrowLeftRight },
  ]

  const receptionistLinks: NavItem[] = [
    { label: 'Dashboard', href: '/receptionist', icon: LayoutDashboard },
    { label: 'Patients', href: '/receptionist/patients', icon: Users },
    { label: 'Appointments', href: '/receptionist/appointments', icon: Calendar },
    { label: 'Billing', href: '/receptionist/billing', icon: ReceiptIndianRupee },
  ]

  const patientLinks: NavItem[] = [
    { label: 'Dashboard', href: '/patient', icon: LayoutDashboard },
    { label: 'My Records', href: '/patient/records', icon: ClipboardList },
    { label: 'Prescriptions', href: '/patient/prescriptions', icon: History },
    { label: 'Appointments', href: '/patient/appointments', icon: Calendar },
    { label: 'Billing', href: '/patient/billing', icon: ReceiptIndianRupee },
  ]

  const activeLinks = isAdmin 
    ? adminLinks 
    : isDoctor 
    ? doctorLinks 
    : isReceptionist 
    ? receptionistLinks 
    : isPatient 
    ? patientLinks 
    : []

  return (
    <aside
      className={cn(
        "relative flex flex-col transition-all duration-300 ease-in-out border-r border-border",
        isCollapsed ? "w-20" : "w-64"
      )}
      style={{ backgroundColor: 'var(--navy)' }}
    >
      {/* Brand Header */}
      <div className="flex items-center h-16 px-6 border-b border-border">
        {!isCollapsed && (
          <span 
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-playfair), serif', color: 'var(--cream)' }}
          >
            MediCRM
          </span>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="ml-auto p-1.5 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors"
          title={isCollapsed ? "Expand" : "Collapse"}
        >
          {isCollapsed ? <Menu size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
        {activeLinks.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group",
                isActive 
                  ? "bg-primary text-primary-foreground" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
              title={isCollapsed ? item.label : undefined}
            >
              <item.icon className={cn("shrink-0", isActive ? "" : "group-hover:text-primary")} size={20} />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Role Badge (Bottom) */}
      <div className="p-4 border-t border-border">
        {!isCollapsed ? (
          <div className="px-3 py-2 rounded-lg bg-deep-night/40 border border-white/5">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Logged in as</p>
            <p className="text-xs font-semibold capitalize text-primary">{role || 'User'}</p>
          </div>
        ) : (
          <div className="flex justify-center">
             <div className="w-2 h-2 rounded-full bg-primary" />
          </div>
        )}
      </div>
    </aside>
  )
}
