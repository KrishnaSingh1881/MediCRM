"use client";

import { motion } from "framer-motion";
import {
  CalendarDays,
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

const SPARKLINES: Record<string, string> = {
  visits:  "M0,60 C20,40 40,55 60,30 C80,10 100,45 120,20 C140,5 160,35 180,15 C200,5 220,25 240,10",
  revenue: "M0,55 C30,50 60,30 90,40 C120,50 150,20 180,10 C210,5  240,15 270,8",
  sat:     "M0,40 C40,20 80,50 120,30 C160,15 200,35 240,20",
};

function GlassCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border backdrop-blur-xl shadow-lg ${className}`}
      style={{
        background: TB.glassDark,
        borderColor: TB.borderDark,
      }}
    >
      {children}
    </div>
  );
}

function StatCard({
  stat,
  index,
}: {
  stat: (typeof STATS)[0];
  index: number;
}) {
  const Icon = stat.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.07, type: "spring", stiffness: 200 }}
    >
      <GlassCard className="p-5 group cursor-pointer hover:scale-[1.02] transition-transform duration-200">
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
          className="text-2xl font-bold tracking-tight mb-1 text-slate-100"
          style={{ fontFamily: "'Sora', sans-serif" }}
        >
          {stat.value}
        </p>
        <p
          className="text-xs font-medium text-slate-400"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          {stat.label}
        </p>
      </GlassCard>
    </motion.div>
  );
}

function SparkCard({
  title,
  subtitle,
  sparkKey,
  color,
  delay,
  wide,
}: {
  title: string;
  subtitle: string;
  sparkKey: keyof typeof SPARKLINES;
  color: string;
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
      <GlassCard className="p-5 h-full">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p
              className="text-sm font-semibold text-slate-200"
              style={{ fontFamily: "'Sora', sans-serif" }}
            >
              {title}
            </p>
            <p
              className="text-xs mt-0.5 text-slate-500"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {subtitle}
            </p>
          </div>
          <button
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/5"
          >
            <ArrowUpRight size={14} className="text-slate-500" />
          </button>
        </div>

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
            <path
              d={SPARKLINES[sparkKey] + ` L${sparkKey === "revenue" ? 270 : 240},80 L0,80 Z`}
              fill={`url(#fill-${sparkKey})`}
            />
            <path
              d={SPARKLINES[sparkKey]}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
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

const ACTIVITY = [
  { name: "Priya Sharma",    action: "Appointment confirmed",  time: "2 min ago",  dot: TB.sage },
  { name: "Rahul Mehta",     action: "Invoice ₹2,400 raised",  time: "11 min ago", dot: TB.sky },
  { name: "Sneha Kulkarni",  action: "Prescription issued",    time: "28 min ago", dot: TB.blush },
  { name: "Arjun Patil",     action: "Feedback 5★ received",   time: "1 hr ago",   dot: TB.violet },
  { name: "Meera Joshi",     action: "Follow-up scheduled",    time: "3 hr ago",   dot: TB.sage },
];

function ActivityFeed() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, type: "spring", stiffness: 180 }}
    >
      <GlassCard className="p-5 h-full">
        <div className="flex items-center justify-between mb-4">
          <p
            className="text-sm font-semibold text-slate-200"
            style={{ fontFamily: "'Sora', sans-serif" }}
          >
            Recent Activity
          </p>
          <button className="text-slate-500">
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
                  className="text-xs font-semibold truncate text-slate-300"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {item.name}
                </p>
                <p
                  className="text-xs truncate text-slate-500"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {item.action}
                </p>
              </div>
              <span
                className="text-xs flex-shrink-0 text-slate-600"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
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

export function DashboardContent() {
  return (
    <div className="space-y-6">
      {/* Page heading */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1
          className="text-2xl font-bold text-slate-100"
          style={{ fontFamily: "'Sora', sans-serif" }}
        >
          Dashboard
        </h1>
        <p
          className="text-sm mt-0.5 text-slate-500"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          Thursday, 30 April 2026
        </p>
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map((stat, i) => (
          <StatCard key={stat.label} stat={stat} index={i} />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SparkCard
          title="Patient Visits"
          subtitle="Last 12 months"
          sparkKey="visits"
          color={TB.sky}
          delay={0.28}
          wide
        />
        <SparkCard
          title="Satisfaction"
          subtitle="Avg. score trend"
          sparkKey="sat"
          color={TB.sage}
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
          delay={0.38}
          wide
        />
        <ActivityFeed />
      </div>
    </div>
  );
}
