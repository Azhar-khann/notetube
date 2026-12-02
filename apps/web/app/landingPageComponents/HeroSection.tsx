"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { COLORS } from "./constants";
import { PRIMARY_CTA_LABEL, REPO_URL } from "@/lib/demo";
import { DashboardPreview } from "./DashboardPreview";

// Marker underline component with hand-drawn SVG
function MarkerUnderline({ 
  color = COLORS.button, 
  delay = 0.5,
  className = "" 
}: { 
  color?: string; 
  delay?: number;
  className?: string;
}) {
  return (
    <motion.svg
      className={`absolute -bottom-1 sm:-bottom-2 left-0 w-full h-3 sm:h-4 ${className}`}
      viewBox="0 0 200 12"
      preserveAspectRatio="none"
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 0.8, delay, ease: "easeOut" }}
    >
      <motion.path
        d="M2 8 Q 30 4, 60 7 T 120 6 T 180 8 Q 195 9, 198 7"
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, delay, ease: "easeOut" }}
      />
    </motion.svg>
  );
}

// Alternative: Thicker highlighter style
function HighlighterMark({ 
  color = COLORS.button, 
  delay = 0.5,
  className = "" 
}: { 
  color?: string; 
  delay?: number;
  className?: string;
}) {
  return (
    <motion.span
      className={`absolute -bottom-0.5 left-0 right-0 h-3 sm:h-4 -z-10 ${className}`}
      style={{ backgroundColor: `${color}25` }}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
    />
  );
}

export function HeroSection() {
  return (
    <section className="pt-28 pb-16 lg:pt-36 lg:pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-serif font-normal text-stone-900 leading-[1.1] mb-5 sm:mb-6"
          >
            Turn YouTube into
            <br />
            <span className="relative inline-block italic" style={{ color: COLORS.button }}>
              Your Learning Powerhouse
              <MarkerUnderline delay={0.6} />
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-base sm:text-lg text-gray-600 leading-relaxed mb-6 sm:mb-8 max-w-2xl"
          >
            Stop passive watching. Start{" "}
            <span className="relative inline-block">
              active learning
              <HighlighterMark delay={0.8} />
            </span>
            . Notetube turns a YouTube video or playlist into a lesson: chapters, an AI
            breakdown, quizzes, readings and a tutor chat grounded in the transcript. Free,
            open source, and it runs on your machine with your own OpenAI key.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 text-white px-6 py-3 rounded-3xl text-sm transition-all duration-300 hover:shadow-lg hover:scale-105"
              style={{ backgroundColor: COLORS.button }}
            >
              {PRIMARY_CTA_LABEL}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 text-stone-700 px-6 py-3 rounded-lg text-sm border border-stone-300 hover:border-stone-400 transition-colors"
            >
              View on GitHub
            </a>
          </motion.div>

            <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-stone-500"
            >
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
              <span>Free and open source (MIT)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
              <span>No account needed</span>
            </div>
            </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-12 sm:mt-16"
        >
          <DashboardPreview />
        </motion.div>
      </div>
    </section>
  );
}