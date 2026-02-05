"use client";

import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { SignedOut, SignInButton, SignUpButton } from '@clerk/nextjs';
import { COLORS } from "./constants";

// Navigation
export function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-[#f9f5ed]/95 backdrop-blur-sm border-b border-stone-200/60"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          <a href="#" className="flex items-center">
            <span className="text-xl font-semibold text-stone-800">Note</span>
            <span className="text-xl font-semibold" style={{ color: COLORS.button }}>tube.</span>
          </a>

          <div className="hidden md:flex items-center gap-8">
            {["Features", "How it works", "Pricing"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(/\s/g, "-")}`}
                className="text-stone-600 hover:text-stone-900 transition-colors text-sm"
              >
                {item}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <SignedOut>
              <SignInButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button className="text-stone-600 hover:text-stone-900 transition-colors text-sm px-4 py-2">
                  Log in
                </button>
              </SignInButton>
            </SignedOut>
            <SignedOut>
              <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button
                  className="text-white px-4 py-2 rounded-3xl text-sm transition-colors hover:opacity-90"
                  style={{ backgroundColor: COLORS.button }}
                >
                  Get Started
                </button>
              </SignUpButton>
            </SignedOut>
          </div>

          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-2 text-stone-700">
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden bg-[#f9f5ed] border-t border-stone-200 px-6 py-4 space-y-3">
          {["Features", "How it works", "Pricing"].map((item) => (
            <a key={item} href={`#${item.toLowerCase().replace(/\s/g, "-")}`} className="block text-stone-700 py-2 text-sm">{item}</a>
          ))}
          <div className="pt-3 border-t border-stone-200 space-y-2">
            <SignedOut>
              <SignInButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button className="w-full text-center text-stone-700 py-2 text-sm border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors">
                  Log in
                </button>
              </SignInButton>
            </SignedOut>
            <SignedOut>
              <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button className="w-full text-center text-white py-2.5 rounded-lg text-sm" style={{ backgroundColor: COLORS.button }}>
                  Get Started
                </button>
              </SignUpButton>
            </SignedOut>
          </div>
        </div>
      )}
    </nav>
  );
}
