"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";
import { DEMO_MODE, PRIMARY_CTA_LABEL, REPO_URL } from "@/lib/demo";

export function CTASection() {
  return (
    <AnimatedSection className="py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className=" rounded-xl px-8 py-14 text-center">
          <h2 className="text-2xl lg:text-3xl font-serif text-gray-700 mb-4">Stop watching. Start learning.</h2>
          <p className="text-stone-500/75 mb-6 max-w-lg mx-auto">
            {DEMO_MODE
              ? "Notetube is free and open source. The demo is read-only: browse 15 processed videos and take their quizzes. To add your own videos and use the chat, run it yourself."
              : "Free and open source. Paste a YouTube link to make your first lesson."}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/dashboard" className="inline-flex items-center justify-center gap-2 text-white px-6 py-3 rounded-3xl text-sm" style={{ backgroundColor: COLORS.button }}>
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
          </div>
          <p className="text-stone-500 text-sm mt-4">MIT licensed.</p>
        </div>
      </div>
    </AnimatedSection>
  );
}
