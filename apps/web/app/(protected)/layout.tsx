import type { Metadata } from "next";
import  Sidebar  from "./components/Sidebar";
import { cn } from "@/lib/utils";
import { Toaster } from "../external/components/toaster";

// Pages here fetch the user's data on the server: render them per request, never at build time.
export const dynamic = 'force-dynamic';
// ...and never serve those fetches from Next's data cache: without an Authorization header
// it would keep the first response for a year, so stats and lists would never update.
export const fetchCache = 'force-no-store';
// This covers a full page load only: navigating inside the app renders just the page, without
// this layout's settings, so each fetch a server component makes also sets cache: 'no-store'.

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};



export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
        <div className={cn(
            "flex flex-col md:flex-row bg-[#f9f5ed73] dark:bg-neutral-800  min-h-screen border border-neutral-200 dark:border-neutral-700"
        )}>
            {/* Sidebar: Hidden on mobile, visible on md+ */}
            <div className="md:w-64 lg:w-72 md:fixed md:left-0 md:top-[var(--demo-banner-h)] md:h-[calc(100vh_-_var(--demo-banner-h))] md:overflow-y-auto xl:ml-4 2xl:ml-24">
              <Sidebar />
            </div>

            {/* Right Content Area: Full width on mobile, offset on desktop */}
            <div className="flex-1 md:ml-64 lg:ml-72 2xl:ml-80  overflow-y-auto">
              <div className="p-4 md:p-6 lg:p-10 min-h-screen">
                {children}
              </div>
            </div>
        </div>

        <Toaster />
    </>
    
    
  );
}