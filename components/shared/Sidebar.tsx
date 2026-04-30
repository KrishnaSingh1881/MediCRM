'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useRole } from '@/hooks/useRole'
import {
  LayoutDashboard,
  Users,
  Calendar,
  ReceiptIndianRupee,
  MessageSquareQuote,
  History,
  Settings,
  ClipboardList,
  Stethoscope,
  Bell,
  ArrowLeftRight,
  ChevronLeft,
  Activity,
} from 'lucide-react'

// ─── Twilight Blossom tokens ───────────────────────────────────────────────────
const TB = {
  rose:       '#f43f5e',
  blush:      '#f9a8c9',
  violet:     '#a78bfa',
  navy:       '#0d1424',
  glass:      'rgba(255,255,255,0.55)',
  glassDark:  'rgba(13,20,36,0.65)',
  border:     'rgba(255,255,255,0.3)',
  borderDark: 'rgba(255,255,255,0.08)',
}

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
}

function Sidebar() {
  const pathname  = usePathname()
  const { isAdmin, isDoctor, isReceptionist, isPatient, role } = useRole()
  const [collapsed, setCollapsed] = useState(false)

  const adminLinks: NavItem[] = [
    { label: 'Dashboard',   href: '/admin',              icon: LayoutDashboard },
    { label: 'Patients',    href: '/admin/patients',     icon: Users },
    { label: 'Doctors',     href: '/admin/doctors',      icon: Stethoscope },
    { label: 'Appointments',href: '/admin/appointments', icon: Calendar },
    { label: 'Billing',     href: '/admin/billing',      icon: ReceiptIndianRupee },
    { label: 'Feedback',    href: '/admin/feedback',     icon: MessageSquareQuote },
    { label: 'Audit Log',   href: '/admin/audit-log',    icon: History },
    { label: 'Settings',    href: '/admin/settings',     icon: Settings },
  ]

  const doctorLinks: NavItem[] = [
    { label: 'Dashboard',    href: '/doctor',               icon: LayoutDashboard },
    { label: 'My Patients',  href: '/doctor/patients',      icon: Users },
    { label: 'Appointments', href: '/doctor/appointments',  icon: Calendar },
    { label: 'Prescriptions',href: '/doctor/prescriptions', icon: ClipboardList },
    { label: 'Follow-ups',   href: '/doctor/follow-ups',    icon: Bell },
    { label: 'Referrals',    href: '/doctor/referrals',     icon: ArrowLeftRight },
  ]

  const receptionistLinks: NavItem[] = [
    { label: 'Dashboard',    href: '/receptionist',                icon: LayoutDashboard },
    { label: 'Patients',     href: '/receptionist/patients',       icon: Users },
    { label: 'Appointments', href: '/receptionist/appointments',   icon: Calendar },
    { label: 'Billing',      href: '/receptionist/billing',        icon: ReceiptIndianRupee },
  ]

  const patientLinks: NavItem[] = [
    { label: 'Dashboard',    href: '/patient',               icon: LayoutDashboard },
    { label: 'My Records',   href: '/patient/records',       icon: ClipboardList },
    { label: 'Prescriptions',href: '/patient/prescriptions', icon: History },
    { label: 'Appointments', href: '/patient/appointments',  icon: Calendar },
    { label: 'Billing',      href: '/patient/billing',       icon: ReceiptIndianRupee },
  ]

  const links = isAdmin
    ? adminLinks
    : isDoctor
    ? doctorLinks
    : isReceptionist
    ? receptionistLinks
    : isPatient
    ? patientLinks
    : []

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 220 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="relative flex flex-col h-screen flex-shrink-0 z-20 overflow-hidden"
      style={{
        background: TB.glassDark,
        borderRight: `1px solid ${TB.borderDark}`,
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 pt-6 pb-5 flex-shrink-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})` }}
        >
          <Activity size={18} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.2 }}
              className="font-bold text-lg tracking-tight text-slate-100 whitespace-nowrap"
              style={{ fontFamily: "'Sora', 'DM Sans', sans-serif" }}
            >
              MediCRM
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto overflow-x-hidden">
        {links.map(({ icon: Icon, label, href }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative no-underline"
              style={{
                color: isActive
                  ? TB.blush
                  : 'rgba(148,163,184,1)',
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-xl"
                  style={{
                    background: `linear-gradient(135deg, ${TB.rose}18, ${TB.violet}18)`,
                    border: `1px solid ${TB.rose}30`,
                  }}
                />
              )}
              <Icon size={18} className="relative z-10 flex-shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="relative z-10 text-sm font-medium whitespace-nowrap"
                    style={{ fontFamily: "'DM Sans', sans-serif" }}
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )
        })}
      </nav>

      {/* Role badge */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-3 mb-3 px-3 py-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${TB.borderDark}` }}
          >
            <p className="text-[10px] uppercase tracking-widest" style={{ color: 'rgba(100,116,139,1)' }}>
              Logged in as
            </p>
            <p className="text-xs font-semibold capitalize" style={{ color: TB.blush }}>
              {role || 'User'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className="m-3 mt-0 flex items-center justify-center h-9 rounded-xl transition-all"
        style={{
          background: 'rgba(255,255,255,0.06)',
          color: 'rgba(100,116,139,1)',
        }}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.3 }}>
          <ChevronLeft size={16} />
        </motion.div>
      </button>
    </motion.aside>
  )
}

export default React.memo(Sidebar)
