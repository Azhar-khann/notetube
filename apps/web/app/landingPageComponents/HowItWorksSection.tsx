"use client";

import { Link2, FolderOpen, TrendingUp, ArrowRight, Brain } from "lucide-react";
import Link from "next/link";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";
import { DEMO_MODE, PRIMARY_CTA_LABEL } from "@/lib/demo";

export function HowItWorksSection() {
  const steps = [
    {
      icon: Link2,
      title: "Paste a YouTube link",
      desc: "Drop in a video or playlist and it becomes a lesson.",
    },
    {
      icon: FolderOpen,
      title: "Organize into collections",
      desc: "Group videos by subject, course, or learning goal.",
    },
    {
      icon: Brain,
      title: "Learn with AI tools",
      desc: "Get breakdowns, quizzes, and timestamped notes.",
    },
    {
      icon: TrendingUp,
      title: "Track your progress",
      desc: "Set goals, build streaks, see your growth.",
    },
  ];

  return (
    <AnimatedSection id="how-it-works" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-10 sm:mb-12 lg:mb-16 text-center">
          <p
            className="text-xs sm:text-sm font-medium mb-2 sm:mb-3"
            style={{ color: COLORS.button }}
          >
            Simple workflow
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-stone-900">
            How it works
          </h2>
        </div>

        {/* Steps - Desktop */}
        <div className="hidden md:block relative">
          {/* Connecting line */}
          <div className="absolute top-16 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-stone-200 to-transparent" />

          <div className="grid md:grid-cols-4 gap-6 lg:gap-8">
            {steps.map((step, i) => (
              <div key={i} className="relative group">
                {/* Step number badge */}
                <div className="relative mx-auto w-fit mb-6">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 "
                    
                  >
                    <step.icon
                      className="w-5 h-5"
                      style={{ color: COLORS.button }}
                    />
                  </div>
                  {/* Step number */}
                  <span
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
                    style={{ backgroundColor: COLORS.button }}
                  >
                    {i + 1}
                  </span>
                </div>

                {/* Content */}
                <div className="text-center">
                  <h3 className="font-semibold text-stone-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-stone-500 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Steps - Mobile */}
        <div className="md:hidden space-y-6">
          {steps.map((step, i) => (
            <div key={i} className="flex gap-4">
              {/* Left side - icon and line */}
              <div className="flex flex-col items-center">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 relative"
                  style={{ backgroundColor: `${COLORS.button}15` }}
                >
                  <step.icon
                    className="w-4 h-4"
                    style={{ color: COLORS.button }}
                  />
                  <span
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-white"
                    style={{ backgroundColor: COLORS.button }}
                  >
                    {i + 1}
                  </span>
                </div>
                {/* Connecting line */}
                {i < steps.length - 1 && (
                  <div className="w-px flex-1 bg-stone-200 my-2" />
                )}
              </div>

              {/* Right side - content */}
              <div className="flex-1 pb-6">
                <h3 className="font-semibold text-stone-900 mb-1">
                  {step.title}
                </h3>
                <p className="text-sm text-stone-500 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Optional CTA */}
        <div className="mt-10 sm:mt-12 lg:mt-16 text-center">
          <p className="text-sm text-stone-500 mb-4">
            {DEMO_MODE
              ? "Browse real lessons in the read-only demo, or run your own copy."
              : "Paste a YouTube link to make your first lesson."}
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-sm font-medium transition-all duration-300 hover:shadow-lg hover:scale-105"
            style={{ backgroundColor: COLORS.button }}
          >
            {PRIMARY_CTA_LABEL}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </AnimatedSection>
  );
}