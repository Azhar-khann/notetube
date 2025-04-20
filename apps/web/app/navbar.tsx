"use client"

import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { SignedOut, SignInButton, SignUpButton } from '@clerk/nextjs'

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="mt-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Link href={'/'}>
                <span className="text-lg sm:text-xl font-bold text-black">Notetube</span>
              </Link>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:block">
            <div className="ml-4 xl:ml-10 flex items-center space-x-2 xl:space-x-4">
              <Link 
                href="/#Whatisnotetube" 
                className="text-gray-700 hover:text-gray-400 px-2 lg:px-3 py-2 rounded-md text-sm lg:text-md xl:text-[16px] font-medium whitespace-nowrap"
              >
                What is Notetube?
              </Link>
              <Link 
                href="/#features" 
                className="text-gray-700 hover:text-gray-400 px-2 lg:px-3 py-2 rounded-md text-sm lg:text-md xl:text-[16px] font-medium"
              >
                Features
              </Link>
              <Link 
                href="/#howitworks" 
                className="text-gray-700 hover:text-gray-400 px-2 lg:px-3 py-2 rounded-md text-sm lg:text-md xl:text-[16px] font-medium"
              >
                How it works
              </Link>
              <Link 
                href="/pricing" 
                className="text-gray-700 hover:text-gray-400 px-2 lg:px-3 py-2 rounded-md text-sm lg:text-md xl:text-[16px] font-medium"
              >
                Pricing
              </Link>
            </div>
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden lg:flex items-center space-x-2 xl:space-x-4">
            <SignedOut>
              <SignInButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button className="bg-white text-gray-700 px-3 lg:px-4 py-1.5 lg:py-2 rounded-md text-sm font-medium border border-gray-950 hover:bg-gray-100 transition-colors">
                  Login
                </button>
              </SignInButton>
            </SignedOut>

            <SignedOut>
              <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button className="bg-gray-900 text-white px-3 lg:px-4 py-1.5 lg:py-2 rounded-md text-sm font-medium hover:bg-gray-700 transition-colors">
                  Get Started
                </button>
              </SignUpButton>
            </SignedOut>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-gray-500 transition-colors"
              aria-controls="mobile-menu"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              {!isOpen ? (
                <Menu className="block h-6 w-6" aria-hidden="true" />
              ) : (
                <X className="block h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="lg:hidden  w-full bg-white border-b border-gray-200" id="mobile-menu">
          <div className="px-4 pt-2 pb-3 space-y-2">
            <Link 
              href="#Whatisnotetube" 
              className="block text-gray-700 hover:text-gray-400 hover:bg-gray-50 px-3 py-2 rounded-md text-base font-medium transition-colors"
              onClick={() => setIsOpen(false)}
            >
              What is Notetube?
            </Link>
            <Link 
              href="#features" 
              className="block text-gray-700 hover:text-gray-400 hover:bg-gray-50 px-3 py-2 rounded-md text-base font-medium transition-colors"
              onClick={() => setIsOpen(false)}
            >
              Features
            </Link>
            <Link 
              href="#howitworks" 
              className="block text-gray-700 hover:text-gray-400 hover:bg-gray-50 px-3 py-2 rounded-md text-base font-medium transition-colors"
              onClick={() => setIsOpen(false)}
            >
              How it works
            </Link>
            <Link 
              href="/pricing" 
              className="block text-gray-700 hover:text-gray-400 hover:bg-gray-50 px-3 py-2 rounded-md text-base font-medium transition-colors"
              onClick={() => setIsOpen(false)}
            >
              Pricing
            </Link>
          </div>
          
          <div className="pt-4 pb-3 border-t border-gray-200">
            <div className="flex flex-col gap-3 px-4">
              <SignedOut>
                <SignInButton forceRedirectUrl={'/authcallback?plan=free'}>
                  <button className="w-full bg-white text-gray-700 px-4 py-2 rounded-md text-sm font-medium border border-gray-950 hover:bg-gray-100 transition-colors">
                    Login
                  </button>
                </SignInButton>
              </SignedOut>
              <SignedOut>
                <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                  <button className="w-full bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700 transition-colors">
                    Get Started
                  </button>
                </SignUpButton>
              </SignedOut>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;