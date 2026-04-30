import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ── Compiler optimisations ────────────────────────────────────────────────
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },

  // ── Image optimisation ────────────────────────────────────────────────────
  images: {
    formats: ["image/avif", "image/webp"],
  },

  // ── Linting & Type checking (Ignoring for UI migration build) ───────────
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },

  // ── Experimental ─────────────────────────────────────────────────────────
  experimental: {
    // Optimise CSS output (requires 'critters' package)
    optimizeCss: true,
    // Granular chunk splitting — prevents one giant vendor bundle
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "recharts",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-popover",
      "@radix-ui/react-select",
      "@radix-ui/react-tabs",
      "@radix-ui/react-tooltip",
      "date-fns",
    ],
  },
};

export default nextConfig;
