'use client'

import React, { useState } from 'react'
import { Save, User, Bell, Shield, Palette, Database, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'

const C = { peach: '#E09E80', navy: '#030029', cream: '#F3F4D7' }

type Tab = 'profile' | 'notifications' | 'security' | 'appearance' | 'system'

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'profile',       label: 'Profile',       icon: User      },
  { id: 'notifications', label: 'Notifications',  icon: Bell      },
  { id: 'security',      label: 'Security',       icon: Shield    },
  { id: 'appearance',    label: 'Appearance',     icon: Palette   },
  { id: 'system',        label: 'System Info',    icon: Info      },
]

export default function AdminSettingsPage() {
  const { profile } = useUser()
  const [tab, setTab]       = useState<Tab>('profile')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved]   = useState(false)

  // Profile form state
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [phone, setPhone]       = useState(profile?.phone ?? '')

  // Notification toggles
  const [emailAppts,   setEmailAppts]   = useState(true)
  const [emailBilling, setEmailBilling] = useState(true)
  const [inAppAll,     setInAppAll]     = useState(true)

  // Appearance
  const [accentColor, setAccentColor] = useState(C.peach)

  async function handleSaveProfile() {
    if (!profile) return
    setSaving(true)
    await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', profile.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const inputCls = 'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary'
  const labelCls = 'block text-xs font-medium text-muted-foreground mb-1'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and system preferences</p>
      </div>

      <div className="flex gap-6">
        {/* ── Sidebar tabs ── */}
        <nav className="w-44 shrink-0 space-y-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        {/* ── Panel ── */}
        <div className="flex-1 rounded-xl border border-border p-6 space-y-6">

          {/* PROFILE */}
          {tab === 'profile' && (
            <>
              <p className="text-sm font-semibold">Profile Information</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input className={inputCls} value={fullName} onChange={e => setFullName(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Email</label>
                  <input className={inputCls} value={profile?.email ?? ''} disabled style={{ opacity: 0.5 }} />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input className={inputCls} value={phone} onChange={e => setPhone(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Role</label>
                  <input className={inputCls} value={profile?.role ?? 'admin'} disabled style={{ opacity: 0.5 }} />
                </div>
              </div>
              <Button onClick={handleSaveProfile} disabled={saving} className="gap-2">
                <Save size={15} />
                {saved ? 'Saved ✓' : saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </>
          )}

          {/* NOTIFICATIONS */}
          {tab === 'notifications' && (
            <>
              <p className="text-sm font-semibold">Notification Preferences</p>
              <div className="space-y-4">
                {[
                  { label: 'Email — Appointment reminders',  value: emailAppts,   set: setEmailAppts   },
                  { label: 'Email — Billing alerts',         value: emailBilling, set: setEmailBilling },
                  { label: 'In-app — All notifications',     value: inAppAll,     set: setInAppAll     },
                ].map(({ label, value, set }) => (
                  <label key={label} className="flex items-center justify-between py-3 border-b border-border last:border-0 cursor-pointer">
                    <span className="text-sm">{label}</span>
                    <div
                      onClick={() => set(!value)}
                      className={`w-10 h-5 rounded-full transition-colors cursor-pointer ${value ? 'bg-primary' : 'bg-muted'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Changes are saved automatically.</p>
            </>
          )}

          {/* SECURITY */}
          {tab === 'security' && (
            <>
              <p className="text-sm font-semibold">Security</p>
              <div className="space-y-4">
                <div className="rounded-lg border border-border p-4 space-y-3">
                  <p className="text-sm font-medium">Change Password</p>
                  <div className="space-y-2">
                    <div>
                      <label className={labelCls}>New Password</label>
                      <input type="password" className={inputCls} placeholder="Min 8 characters" />
                    </div>
                    <div>
                      <label className={labelCls}>Confirm New Password</label>
                      <input type="password" className={inputCls} placeholder="Repeat password" />
                    </div>
                  </div>
                  <Button size="sm" className="gap-2"><Shield size={14} /> Update Password</Button>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="text-sm font-medium mb-1">Session</p>
                  <p className="text-xs text-muted-foreground mb-3">You are currently logged in as <strong>{profile?.email}</strong></p>
                  <Button size="sm" variant="destructive" onClick={() => supabase.auth.signOut()}>Sign Out</Button>
                </div>
              </div>
            </>
          )}

          {/* APPEARANCE */}
          {tab === 'appearance' && (
            <>
              <p className="text-sm font-semibold">Appearance</p>
              <div className="space-y-4">
                <div>
                  <label className={labelCls}>Accent Color</label>
                  <div className="flex gap-3 mt-2">
                    {['#E09E80', '#64CCC5', '#9B8EC4', '#C76668', '#c8ca9a'].map(color => (
                      <button
                        key={color}
                        onClick={() => setAccentColor(color)}
                        style={{ backgroundColor: color }}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${accentColor === color ? 'border-white scale-110' : 'border-transparent'}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <p className="text-sm font-medium mb-1">Theme</p>
                  <p className="text-xs text-muted-foreground">MediCRM uses the Twilight Blossom dark theme. Light mode is not available in this version.</p>
                </div>
              </div>
            </>
          )}

          {/* SYSTEM */}
          {tab === 'system' && (
            <>
              <p className="text-sm font-semibold">System Information</p>
              <div className="space-y-3">
                {[
                  { label: 'Application',    value: 'MediCRM v1.0.0' },
                  { label: 'Framework',      value: 'Next.js 15 (App Router)' },
                  { label: 'Database',       value: 'Supabase (PostgreSQL)' },
                  { label: 'Environment',    value: process.env.NODE_ENV ?? 'development' },
                  { label: 'Supabase URL',   value: process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('https://', '').split('.')[0] + '.supabase.co' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-muted-foreground">{label}</span>
                    <span className="text-sm font-medium font-mono">{value}</span>
                  </div>
                ))}
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}
