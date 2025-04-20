import { Sidebar_customized } from "../../components/sidebar_customized";
import { cn } from "@/lib/utils";
import { Toaster } from "../../external/components/toaster";
import { UserProvider } from "@/app/context/userContext";


export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
        <div className={cn(
            "flex bg-white dark:bg-neutral-800 w-full h-screen border border-neutral-200 dark:border-neutral-700"
        )}>
            {/* Sidebar: Fixed Height */}
            <div className="h-screen bg-neutral-100 dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-700">
            <Sidebar_customized />
            </div>

            {/* Right Content Area: Scrollable */}
            <div className="flex-1 overflow-y-auto">
            <div className="p-2 md:p-10 rounded-tl-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 min-h-screen bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
                {children}
            </div>
            </div>
        </div>

        <Toaster />
    </UserProvider>
    
  );
}



