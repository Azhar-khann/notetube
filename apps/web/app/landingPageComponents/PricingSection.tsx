"use client";

import { Check, Sparkles, ArrowRight } from "lucide-react";
import { SignUpButton } from "@clerk/nextjs";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function PricingSection() {
  return (
    <AnimatedSection id="pricing" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-12">
          <p
            className="text-xs sm:text-sm font-medium mb-2 sm:mb-3"
            style={{ color: COLORS.button }}
          >
            Simple pricing
          </p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-stone-900 mb-3 sm:mb-4">
            One plan. Everything included.
          </h2>
          <p className="text-sm sm:text-base text-stone-500">
            Start with a 7-day free trial. Full access, no charge.
          </p>
        </div>

        {/* Main Pricing Card */}
        <div className="relative rounded-2xl sm:rounded-3xl border border-stone-200 overflow-hidden">
          {/* Decorative top accent */}
          <div
            className="h-1 sm:h-1.5 w-full"
            style={{ backgroundColor: COLORS.button }}
          />

          <div className="p-6 sm:p-8 lg:p-10">
            {/* Price display */}
            <div className="text-center mb-8 sm:mb-10">
              <div className="inline-flex items-baseline gap-1">
                <span className="text-5xl sm:text-6xl lg:text-7xl font-medium text-stone-900">
                  $14
                </span>
                <span className="text-lg sm:text-xl text-stone-400 font-medium">
                  /month
                </span>
              </div>
              <p className="text-sm sm:text-base text-stone-500 mt-2">
                7-day free trial, then $14/month. Cancel anytime.
              </p>
            </div>

            {/* Features grid */}
            <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 mb-8 sm:mb-10">
              {[
                "Unlimited videos",
                "Unlimited collections",
                "AI-powered breakdowns",
                "Smart quizzes & flashcards",
                "Timestamped notes",
                "Learning path generator",
                "Goals & streak tracking",
                "Priority support",
              ].map((feature, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 sm:gap-3 text-sm sm:text-base text-stone-700"
                >
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${COLORS.button}15` }}
                  >
                    <Check
                      className="w-3 h-3"
                      style={{ color: COLORS.button }}
                      strokeWidth={3}
                    />
                  </div>
                  {feature}
                </div>
              ))}
            </div>

            {/* CTA Button */}
            <SignUpButton forceRedirectUrl={"/dashboard"}>
              <button
                className="mx-auto px-5 py-3.5 sm:py-4 rounded-full text-white text-sm sm:text-base font-medium flex items-center justify-center gap-2 transition-all duration-300 hover:shadow-lg hover:scale-[1.02]"
                style={{ backgroundColor: COLORS.button }}
              >
                Start your free trial
                <ArrowRight className="w-4 h-4" />
              </button>
            </SignUpButton>
          </div>

          {/* Trial reassurance */}
          <div className="border-t border-stone-100 bg-[#f1ebe0] px-6 sm:px-8 lg:px-10 py-4 sm:py-5">
            <div className="flex items-center justify-center gap-3">
              <Sparkles className="w-4 h-4 text-stone-500 flex-shrink-0" />
              <p className="text-xs sm:text-sm text-stone-500">
                No charge for 7 days. Cancel anytime before your trial ends.
              </p>
            </div>
          </div>
        </div>

        {/* Trust note */}
        <p className="text-center text-xs sm:text-sm text-stone-400 mt-6 sm:mt-8">
          Join 200+ learners already using Notetube
        </p>
      </div>
    </AnimatedSection>
  );
}