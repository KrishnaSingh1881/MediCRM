"use client";

import { BackgroundPaths } from "@/components/ui/background-paths";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function AdminDashboardPage() {
  return (
    <div className="relative min-h-screen">
      {/* Twilight Blossom ambient gradient layer */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-rose-50 via-sky-50 to-violet-50 dark:from-[#0b0f1a] dark:via-[#0d1424] dark:to-[#0f0b1e]" />
      {/* Animated background paths at 40% opacity */}
      <div className="fixed inset-0 -z-10 opacity-40 dark:opacity-20">
        <BackgroundPaths title="" />
      </div>
      <DashboardShell />
    </div>
  );
}
