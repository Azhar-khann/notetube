"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function CTASection() {
  return (
    <AnimatedSection className="py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className=" rounded-xl px-8 py-14 text-center">
          <h2 className="text-2xl lg:text-3xl font-serif text-gray-700 mb-4">Stop watching. Start learning.</h2>
          <p className="text-stone-500/75 mb-6 max-w-lg mx-auto">
            Join learners transforming YouTube from a distraction into their most powerful learning tool.
          </p>
          <Link href="/dashboard" className="inline-flex items-center justify-center gap-2 text-white px-6 py-3 rounded-3xl text-sm" style={{ backgroundColor: COLORS.button }}>
            Open Notetube
            <ArrowRight className="w-4 h-4" />
          </Link>
          <p className="text-stone-500 text-sm mt-4">Free and open source.</p>
        </div>
      </div>
    </AnimatedSection>
  );
}
