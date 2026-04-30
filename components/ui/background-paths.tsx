"use client";

/**
 * BackgroundPaths — performance-optimised ambient layer.
 *
 * Changes vs. original:
 *  - 36 paths per side → 12 paths per side  (72 → 24 total motion nodes)
 *  - JS-driven pathLength/pathOffset animation replaced with a single
 *    CSS `stroke-dashoffset` keyframe (runs on compositor thread, zero JS)
 *  - No framer-motion in ambient mode — framer is only loaded when the
 *    hero/title mode is active (auth pages)
 *  - `will-change: auto` on the SVG to avoid unnecessary layer promotion
 */

import React from "react";

// ── Ambient-only: pure CSS animated paths, zero framer-motion ────────────────

function FloatingPathsCSS({ position }: { position: number }) {
  const paths = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    d: `M-${380 - i * 15 * position} -${189 + i * 18}C-${
      380 - i * 15 * position
    } -${189 + i * 18} -${312 - i * 15 * position} ${216 - i * 18} ${
      152 - i * 15 * position
    } ${343 - i * 18}C${616 - i * 15 * position} ${470 - i * 18} ${
      684 - i * 15 * position
    } ${875 - i * 18} ${684 - i * 15 * position} ${875 - i * 18}`,
    opacity: 0.06 + i * 0.018,
    width: 0.4 + i * 0.08,
    duration: 22 + i * 3,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <style>{`
        @keyframes dash-flow {
          0%   { stroke-dashoffset: 1000; }
          100% { stroke-dashoffset: -1000; }
        }
        .bp-path {
          stroke-dasharray: 300 700;
          animation: dash-flow var(--dur, 25s) linear infinite;
        }
      `}</style>
      <svg
        className="w-full h-full"
        viewBox="0 0 696 316"
        fill="none"
        style={{ willChange: "auto" }}
      >
        {paths.map((path) => (
          <path
            key={path.id}
            className="bp-path"
            d={path.d}
            stroke="white"
            strokeWidth={path.width}
            strokeOpacity={path.opacity}
            style={{ "--dur": `${path.duration}s` } as React.CSSProperties}
          />
        ))}
      </svg>
    </div>
  );
}

// ── Hero mode: only loaded when title is provided (auth pages) ────────────────

function HeroContent({
  words,
  onCtaClick,
}: {
  words: string[];
  onCtaClick?: () => void;
}) {
  // Dynamic framer-motion import — only in hero mode, avoids loading it on dashboard
  const { motion } = require("framer-motion");

  return (
    <div className="relative z-10 container mx-auto px-4 md:px-6 text-center">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2 }}
        className="max-w-4xl mx-auto"
      >
        <h1 className="text-5xl sm:text-7xl md:text-8xl font-bold mb-8 tracking-tighter">
          {words.map((word, wordIndex) => (
            <span key={wordIndex} className="inline-block mr-4 last:mr-0">
              {word.split("").map((letter, letterIndex) => (
                <motion.span
                  key={`${wordIndex}-${letterIndex}`}
                  initial={{ y: 100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    delay: wordIndex * 0.1 + letterIndex * 0.03,
                    type: "spring",
                    stiffness: 150,
                    damping: 25,
                  }}
                  className="inline-block text-transparent bg-clip-text bg-gradient-to-r from-neutral-900 to-neutral-700/80 dark:from-white dark:to-white/80"
                >
                  {letter}
                </motion.span>
              ))}
            </span>
          ))}
        </h1>

        {onCtaClick && (
          <div className="inline-block group relative bg-gradient-to-b from-black/10 to-white/10 dark:from-white/10 dark:to-black/10 p-px rounded-2xl backdrop-blur-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
            <button
              onClick={onCtaClick}
              className="rounded-[1.15rem] px-8 py-6 text-lg font-semibold backdrop-blur-md bg-white/95 hover:bg-white/100 dark:bg-black/95 dark:hover:bg-black/100 text-black dark:text-white transition-all duration-300 group-hover:-translate-y-0.5 border border-black/10 dark:border-white/10 hover:shadow-md"
            >
              <span className="opacity-90 group-hover:opacity-100 transition-opacity">
                Discover Excellence
              </span>
              <span className="ml-3 opacity-70 group-hover:opacity-100 group-hover:translate-x-1.5 transition-all duration-300">
                →
              </span>
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── Public export ─────────────────────────────────────────────────────────────

export function BackgroundPaths({
  title = "Background Paths",
  onCtaClick,
}: {
  title?: string;
  onCtaClick?: () => void;
}) {
  const words = title.split(" ").filter(Boolean);
  const isAmbient = words.length === 0;

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-transparent">
      <div className="absolute inset-0">
        <FloatingPathsCSS position={1} />
        <FloatingPathsCSS position={-1} />
      </div>

      {!isAmbient && (
        <HeroContent words={words} onCtaClick={onCtaClick} />
      )}
    </div>
  );
}
