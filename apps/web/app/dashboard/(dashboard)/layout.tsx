import { Sidebar_customized } from "../../components/SidebarCustomized";
import { cn } from "@/lib/utils";
import { Toaster } from "../../external/components/toaster";
import { UserProvider } from "@/app/context/userContext";


export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
        <div className={cn(
            "flex bg-[#fffbf362] dark:bg-neutral-800 w-full min-h-screen border border-neutral-200 dark:border-neutral-700"
        )}>
            {/* Sidebar: Scrolls with page */}
            <div className="ml-24">
            <Sidebar_customized />
            </div>

            {/* Right Content Area: Natural scroll */}
            <div className="flex-1">
            <div className="p-2 md:p-10  min-h-screen ">
                {children}
            </div>
            </div>
        </div>

        <Toaster />
    </UserProvider>
    
  );
}