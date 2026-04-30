"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  Receipt,
  MessageSquareHeart,
  ShieldCheck,
  Settings,
  Bell,
  Search,
  TrendingUp,
  ChevronLeft,
  Moon,
  Sun,
  Activity,
  UserCheck,
  AlertCircle,
  IndianRupee,
  MoreHorizontal,
  ArrowUpRight,
} from "lucide-react";

// ─── Twilight Blossom design tokens ───────────────────────────────────────────
const TB = {
  blush: "#f9a8c9",
  rose: "#f43f5e",
  sage: "#6ee7b7",
  sky: "#7dd3fc",
  violet: "#a78bfa",
  navy: "#0d1424",
  glass: "rgba(255,255,255,0.55)",
  glassDark: "rgba(13,20,36,0.65)",
  border: "rgba(255,255,255,0.3)",
  borderDark: "rgba(255,255,255,0.08)",
};

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard",    href: "/admin" },
  { icon: Users,           label: "Patients",      href: "/admin/patients" },
  { icon: Stethoscope,     label: "Doctors",       href: "/admin/doctors" },
  { icon: CalendarDays,    label: "Appointments",  href: "/admin/appointments" },
  { icon: Receipt,         label: "Billing",       href: "/admin/billing" },
  { icon: MessageSquareHeart, label: "Feedback",   href: "/admin/feedback" },
  { icon: ShieldCheck,     label: "Audit Log",     href: "/admin/audit" },
  { icon: Settings,        label: "Settings",      href: "/admin/settings" },
];

const STATS = [
  {
    label: "Active Patients",
    value: "2,847",
    delta: "+12%",
    up: true,
    icon: UserCheck,
    accent: TB.sage,
    bg: "from-emerald-400/20 to-teal-400/10",
  },
  {
    label: "Today's Appointments",
    value: "34",
    delta: "+5",
    up: true,
    icon: CalendarDays,
    accent: TB.sky,
    bg: "from-sky-400/20 to-blue-400/10",
  },
  {
    label: "Revenue This Month",
    value: "₹4.2L",
    delta: "+8.3%",
    up: true,
    icon: IndianRupee,
    accent: TB.blush,
    bg: "from-rose-400/20 to-pink-400/10",
  },
  {
    label: "Open Complaints",
    value: "7",
    delta: "-3",
    up: false,
    icon: AlertCircle,
    accent: TB.violet,
    bg: "from-violet-400/20 to-purple-400/10",
  },
];

// Tiny sparkline SVG paths (static demo — replace with real Recharts)
const SPARKLINES: Record<string, string> = {
  visits:  "M0,60 C20,40 40,55 60,30 C80,10 100,45 120,20 C140,5 160,35 180,15 C200,5 220,25 240,10",
  revenue: "M0,55 C30,50 60,30 90,40 C120,50 150,20 180,10 C210,5  240,15 270,8",
  sat:     "M0,40 C40,20 80,50 120,30 C160,15 200,35 240,20",
};

// ─── Glass card primitive ──────────────────────────────────────────────────────
function GlassCard({
  children,
  className = "",
  dark,
}: {
  children: React.ReactNode;
  className?: string;
  dark: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border backdrop-blur-xl shadow-lg ${className}`}
      style={{
        background: dark ? TB.glassDark : TB.glass,
        borderColor: dark ? TB.borderDark : TB.border,
      }}
    >
      {children}
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({
  collapsed,
  onToggle,
  active,
  setActive,
  dark,
}: {
  collapsed: boolean;
  onToggle: () => void;
  active: string;
  setActive: (s: string) => void;
  dark: boolean;
}) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 220 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="relative flex flex-col h-screen flex-shrink-0 z-20 overflow-hidden"
      style={{
        background: dark
          ? "rgba(10,14,28,0.80)"
          : "rgba(255,255,255,0.60)",
        borderRight: `1px solid ${dark ? TB.borderDark : TB.border}`,
        backdropFilter: "blur(24px)",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 pt-6 pb-5">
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
              className="font-bold text-lg tracking-tight"
              style={{
                fontFamily: "'Sora', sans-serif",
                color: dark ? "#f1f5f9" : "#0f172a",
              }}
            >
              MediCRM
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-1">
        {NAV_ITEMS.map(({ icon: Icon, label, href }) => {
          const isActive = active === label;
          return (
            <button
              key={label}
              onClick={() => setActive(label)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative"
              style={{
                background: isActive
                  ? `linear-gradient(135deg, ${TB.rose}22, ${TB.violet}22)`
                  : "transparent",
                color: isActive
                  ? dark ? TB.blush : TB.rose
                  : dark ? "#94a3b8" : "#64748b",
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
            </button>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="m-3 mt-0 flex items-center justify-center h-9 rounded-xl transition-all"
        style={{
          background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
          color: dark ? "#64748b" : "#94a3b8",
        }}
      >
        <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.3 }}>
          <ChevronLeft size={16} />
        </motion.div>
      </button>
    </motion.aside>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  stat,
  index,
  dark,
}: {
  stat: (typeof STATS)[0];
  index: number;
  dark: boolean;
}) {
  const Icon = stat.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.07, type: "spring", stiffness: 200 }}
    >
      <GlassCard dark={dark} className="p-5 group cursor-pointer hover:scale-[1.02] transition-transform duration-200">
        <div className="flex items-start justify-between mb-4">
          <div
            className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.bg} flex items-center justify-center`}
          >
            <Icon size={18} style={{ color: stat.accent }} />
          </div>
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full ${
              stat.up
                ? "bg-emerald-400/15 text-emerald-500"
                : "bg-red-400/15 text-red-400"
            }`}
          >
            {stat.delta}
          </span>
        </div>
        <p
          className="text-2xl font-bold tracking-tight mb-1"
          style={{
            fontFamily: "'Sora', sans-serif",
            color: dark ? "#f1f5f9" : "#0f172a",
          }}
        >
          {stat.value}
        </p>
        <p
          className="text-xs font-medium"
          style={{ color: dark ? "#64748b" : "#94a3b8", fontFamily: "'DM Sans', sans-serif" }}
        >
          {stat.label}
        </p>
      </GlassCard>
    </motion.div>
  );
}

// ─── Chart Card ───────────────────────────────────────────────────────────────
function SparkCard({
  title,
  subtitle,
  sparkKey,
  color,
  dark,
  delay,
  wide,
}: {
  title: string;
  subtitle: string;
  sparkKey: keyof typeof SPARKLINES;
  color: string;
  dark: boolean;
  delay: number;
  wide?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 180 }}
      className={wide ? "col-span-2" : ""}
    >
      <GlassCard dark={dark} className="p-5 h-full">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p
              className="text-sm font-semibold"
              style={{
                color: dark ? "#e2e8f0" : "#1e293b",
                fontFamily: "'Sora', sans-serif",
              }}
            >
              {title}
            </p>
            <p
              className="text-xs mt-0.5"
              style={{ color: dark ? "#475569" : "#94a3b8", fontFamily: "'DM Sans', sans-serif" }}
            >
              {subtitle}
            </p>
          </div>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}
          >
            <ArrowUpRight size={14} style={{ color: dark ? "#475569" : "#94a3b8" }} />
          </button>
        </div>

        {/* Sparkline SVG */}
        <div className="relative h-28 mt-2">
          <svg
            viewBox={`0 0 ${sparkKey === "revenue" ? 270 : 240} 80`}
            className="w-full h-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={`fill-${sparkKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* fill */}
            <path
              d={SPARKLINES[sparkKey] + ` L${sparkKey === "revenue" ? 270 : 240},80 L0,80 Z`}
              fill={`url(#fill-${sparkKey})`}
            />
            {/* line */}
            <path
              d={SPARKLINES[sparkKey]}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* endpoint dot */}
            <circle
              cx={sparkKey === "revenue" ? 270 : 240}
              cy={sparkKey === "revenue" ? 8 : sparkKey === "sat" ? 20 : 10}
              r="3"
              fill={color}
            />
          </svg>
        </div>
      </GlassCard>
    </motion.div>
  );
}

// ─── Recent activity feed ─────────────────────────────────────────────────────
const ACTIVITY = [
  { name: "Priya Sharma",    action: "Appointment confirmed",  time: "2 min ago",  dot: TB.sage },
  { name: "Rahul Mehta",     action: "Invoice ₹2,400 raised",  time: "11 min ago", dot: TB.sky },
  { name: "Sneha Kulkarni",  action: "Prescription issued",    time: "28 min ago", dot: TB.blush },
  { name: "Arjun Patil",     action: "Feedback 5★ received",   time: "1 hr ago",   dot: TB.violet },
  { name: "Meera Joshi",     action: "Follow-up scheduled",    time: "3 hr ago",   dot: TB.sage },
];

function ActivityFeed({ dark }: { dark: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, type: "spring", stiffness: 180 }}
    >
      <GlassCard dark={dark} className="p-5 h-full">
        <div className="flex items-center justify-between mb-4">
          <p
            className="text-sm font-semibold"
            style={{ color: dark ? "#e2e8f0" : "#1e293b", fontFamily: "'Sora', sans-serif" }}
          >
            Recent Activity
          </p>
          <button style={{ color: dark ? "#475569" : "#94a3b8" }}>
            <MoreHorizontal size={16} />
          </button>
        </div>
        <div className="space-y-3">
          {ACTIVITY.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.06 }}
              className="flex items-center gap-3"
            >
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: item.dot }}
              />
              <div className="flex-1 min-w-0">
                <p
                  className="text-xs font-semibold truncate"
                  style={{ color: dark ? "#cbd5e1" : "#334155", fontFamily: "'DM Sans', sans-serif" }}
                >
                  {item.name}
                </p>
                <p
                  className="text-xs truncate"
                  style={{ color: dark ? "#475569" : "#94a3b8", fontFamily: "'DM Sans', sans-serif" }}
                >
                  {item.action}
                </p>
              </div>
              <span
                className="text-xs flex-shrink-0"
                style={{ color: dark ? "#334155" : "#cbd5e1", fontFamily: "'DM Sans', sans-serif" }}
              >
                {item.time}
              </span>
            </motion.div>
          ))}
        </div>
      </GlassCard>
    </motion.div>
  );
}

// ─── Topbar ───────────────────────────────────────────────────────────────────
function Topbar({
  dark,
  onToggleDark,
}: {
  dark: boolean;
  onToggleDark: () => void;
}) {
  return (
    <header
      className="h-16 flex items-center gap-4 px-6 flex-shrink-0"
      style={{
        background: dark ? "rgba(10,14,28,0.70)" : "rgba(255,255,255,0.55)",
        borderBottom: `1px solid ${dark ? TB.borderDark : TB.border}`,
        backdropFilter: "blur(20px)",
      }}
    >
      {/* Search */}
      <div
        className="flex items-center gap-2 flex-1 max-w-sm rounded-xl px-3 py-2"
        style={{
          background: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
          border: `1px solid ${dark ? TB.borderDark : TB.border}`,
        }}
      >
        <Search size={14} style={{ color: dark ? "#475569" : "#94a3b8" }} />
        <input
          placeholder="Search patients, appointments…"
          className="bg-transparent text-sm outline-none flex-1"
          style={{
            color: dark ? "#e2e8f0" : "#1e293b",
            fontFamily: "'DM Sans', sans-serif",
          }}
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Dark mode */}
        <button
          onClick={onToggleDark}
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
          style={{
            background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            color: dark ? TB.blush : TB.violet,
          }}
        >
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Bell */}
        <button
          className="relative w-9 h-9 rounded-xl flex items-center justify-center"
          style={{
            background: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            color: dark ? "#94a3b8" : "#64748b",
          }}
        >
          <Bell size={16} />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{ background: TB.rose }}
          />
        </button>

        {/* Avatar */}
        <div className="flex items-center gap-2 pl-2">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold"
            style={{ background: `linear-gradient(135deg, ${TB.rose}, ${TB.violet})`, fontFamily: "'Sora', sans-serif" }}
          >
            E
          </div>
          <div className="hidden sm:block">
            <p
              className="text-xs font-semibold leading-tight"
              style={{ color: dark ? "#e2e8f0" : "#1e293b", fontFamily: "'Sora', sans-serif" }}
            >
              Eshika
            </p>
            <p
              className="text-[10px]"
              style={{ color: dark ? "#475569" : "#94a3b8", fontFamily: "'DM Sans', sans-serif" }}
            >
              ADMIN
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

// ─── Main shell ───────────────────────────────────────────────────────────────
export function DashboardShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [dark, setDark] = useState(true);

  return (
    <>
      {/* Load fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=DM+Sans:wght@400;500;600&display=swap');
      `}</style>

      <div className="flex h-screen overflow-hidden">
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((c) => !c)}
          active={activeNav}
          setActive={setActiveNav}
          dark={dark}
        />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Topbar dark={dark} onToggleDark={() => setDark((d) => !d)} />

          {/* Main content */}
          <main className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Page heading */}
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <h1
                className="text-2xl font-bold"
                style={{
                  fontFamily: "'Sora', sans-serif",
                  color: dark ? "#f1f5f9" : "#0f172a",
                }}
              >
                Dashboard
              </h1>
              <p
                className="text-sm mt-0.5"
                style={{ color: dark ? "#475569" : "#94a3b8", fontFamily: "'DM Sans', sans-serif" }}
              >
                Thursday, 30 April 2026
              </p>
            </motion.div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {STATS.map((stat, i) => (
                <StatCard key={stat.label} stat={stat} index={i} dark={dark} />
              ))}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SparkCard
                title="Patient Visits"
                subtitle="Last 12 months"
                sparkKey="visits"
                color={TB.sky}
                dark={dark}
                delay={0.28}
                wide
              />
              <SparkCard
                title="Satisfaction"
                subtitle="Avg. score trend"
                sparkKey="sat"
                color={TB.sage}
                dark={dark}
                delay={0.32}
              />
            </div>

            {/* Revenue + Activity */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SparkCard
                title="Revenue"
                subtitle="Last 6 months"
                sparkKey="revenue"
                color={TB.blush}
                dark={dark}
                delay={0.38}
                wide
              />
              <ActivityFeed dark={dark} />
            </div>
          </main>
        </div>
      </div>
    </>
  );
}
