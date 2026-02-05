'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Target, User, LogOut, Home, BookOpen, Book, Menu, X, Loader2, Map } from 'lucide-react';
import { useClerk, useAuth } from '@clerk/nextjs';
import { useQuery } from '@tanstack/react-query';

interface UserData {
  id: string;
  clerkId: string;
  firstName: string;
  lastName: string;
  email: string;
  created_at: string;
  subscription: 'free' | 'pro';
  status: string;
  lemonsqueezy_customer_id: string;
  videosAdded?: number;
  streak: number; 
}

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

export function Sidebar_customized() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { signOut } = useClerk();
  const { getToken } = useAuth();

  // Fetch user data
  const { data: userData, isLoading: isLoadingUser } = useQuery<UserData>({
    queryKey: ['userData'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      
      const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
      const res = await fetch(`${baseUrl}/user`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to fetch user data');
      }

      return res.json();
    },
  });

  // Fetch notifications to get unread count
  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      
      const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
      const res = await fetch(`${baseUrl}/notifications`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to fetch notifications');
      }

      return res.json();
    },
  });

  // Count unread notifications
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Compute display values from fetched data
  const displayName = userData 
    ? `${userData.firstName} ${userData.lastName}`.trim() || 'User'
    : 'User';
  
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut({ redirectUrl: '/' });
    } catch (error) {
      console.error('Logout failed:', error);
      setIsLoggingOut(false);
    }
    setIsMobileMenuOpen(false);
  };

  const menuItems = [
    {
      href: '/dashboard',
      label: 'My dashboard',
      icon: Home,
    },
    {
      href: '/library',
      label: 'My Library',
      icon: Book,
    },
    {
      href: '/roadmap',
      label: 'My roadmap',
      icon: Map,
    },
    {
      href: '/goals',
      label: 'My goals',
      icon: Target,
    }
  ];

  const profileItems = [
    {
      href: '/profile',
      label: 'Profile',
      icon: User,
    },
    {
      href: '/guide',
      label: 'Guide',
      icon: BookOpen,
      disabled: true,
    },
    {
      href: '/logout',
      label: 'Logout',
      icon: LogOut,
    }
  ];

  const SidebarContent = () => (
    <div className="flex flex-col gap-2.5 w-64 p-8  min-h-screen antialiased font-medium text-base md:text-lg" style={{ fontFamily: 'Avenir, Helvetica, sans-serif' }}>
      
      {/* Logo Section */}
      <h1 className='text-xl md:text-2xl font-extrabold text-gray-800 mx-auto my-2 md:my-4'>Note<span className='text-amber-600'>tube.</span></h1>

      {/* Profile Section */}
      <div className="flex flex-col items-center mb-3 md:mb-4">
        
        <div className="w-16 h-16 md:w-20 md:h-20 rounded-full mb-2 md:mb-3 bg-gray-800 flex items-center justify-center">
          <span className="text-white text-xl md:text-2xl font-bold">
            {displayName.split(' ').map(n => n[0]).filter(Boolean).join('').toUpperCase()}
          </span>
        </div>
        
        
        {isLoadingUser ? (
          <>
            <div className="h-2 w-24 bg-gray-200  rounded mb-2" />
            <div className="h-2 w-20 bg-gray-200  rounded" />
          </>
        ) : (
          <>
            <h3 className="text-sm md:text-base mb-1 text-gray-500">
              {displayName}
            </h3>
            <p className="text-sm md:text-base mb-0 text-green-800 opacity-70">
              ✓ {userData?.streak} day streak
            </p>
            
          </>
        )}
      </div>

      {/* Notification Item */}
      <div className="mb-2 md:mb-3">
        <Link 
          href="/notifications"
          onClick={() => setIsMobileMenuOpen(false)}
          className={`flex items-center justify-between px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 ${
            pathname === '/notifications' 
              ? 'bg-[#e9e4d9] text-gray-800' 
              : 'bg-transparent text-gray-500'
          }`}
        >
          <div className="flex items-center">
            {pathname === '/notifications' ? (
              <Bell size={17} fill='black' strokeWidth={pathname === '/notifications' ? 2 : 2.5} className="mr-2 md:mr-3" />
            ) : (
              <Bell size={17} className="mr-2 md:mr-3" />
            )}
            <span>Notifications</span>
          </div>
          {unreadCount > 0 && (
            <span className="bg-amber-100  text-amber-600 text-xs font-semibold px-2 py-0.5 rounded-full min-w-[20px] text-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
      </div>

      {/* Divider Line */}
      <hr className="mb-2 md:mb-3 border-t border-gray-200" />

      {/* Navigation Section */}
      <nav className="flex-1">
        <ul className="list-none p-0 m-0 flex flex-col gap-2 md:gap-4">
          
          {menuItems.map((item) => {
            const isActive = item.href === '/roadmap' 
              ? pathname === item.href || pathname.startsWith('/roadmap/')
              : pathname === item.href;
            
            return (
              <li key={item.href}>
                <Link 
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 ${
                    isActive 
                      ? 'bg-[#e9e4d9] text-gray-800' 
                      : 'bg-transparent text-gray-500'
                  }`}
                >
                  <item.icon size={17} fill={isActive ? "black" : 'white'} strokeWidth={isActive ? 0 : 2.5} className="mr-2 md:mr-3" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
          
          {/* Divider Line */}
          <hr className="mb-1 border-t border-gray-200" />
          
          {profileItems.map((item) => {
            const isActive = pathname === item.href;
            const isDisabled = item.disabled;
            const isLogout = item.label === 'Logout';

            return (
              <li key={item.href}>
                {isDisabled ? (
                  <div
                    className="flex items-center justify-between px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base cursor-not-allowed opacity-50"
                  >
                    <div className="flex items-center">
                      <item.icon size={17} fill="white" strokeWidth={2.5} className="mr-2 md:mr-3 text-gray-400" />
                      <span className="text-gray-400">{item.label}</span>
                    </div>
                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-semibold">
                      Soon
                    </span>
                  </div>
                ) : isLogout ? (
                  <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className={`flex items-center px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 bg-transparent text-gray-500 w-full text-left ${
                      isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {isLoggingOut ? (
                      <Loader2 size={17} className="mr-2 md:mr-3 animate-spin" />
                    ) : (
                      <item.icon size={17} fill="white" strokeWidth={2.5} className="mr-2 md:mr-3" />
                    )}
                    <span>{isLoggingOut ? 'Logging out...' : item.label}</span>
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center px-4 md:px-5 py-2 md:py-2.5 rounded-full text-sm md:text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 ${
                      isActive
                        ? 'bg-[#e9e4d9] text-gray-800'
                        : 'bg-transparent text-gray-500'
                    }`}
                  >
                    <item.icon size={17} fill={isActive ? '#000' : 'white'} strokeWidth={isActive ? 0 : 2.5} className="mr-2 md:mr-3" />
                    <span>{item.label}</span>
                  </Link>
                )}
              </li>
            );
          })}
          
        </ul>
      </nav>
    </div>
  );

  return (
    <>
      {/* Mobile Header with Hamburger Menu */}
      <div className="md:hidden  top-0 left-0 right-0 z-50  px-4 py-3 flex items-center justify-between">
        <h1 className='text-xl font-extrabold text-gray-800'>Note<span className='text-amber-600'>tube.</span></h1>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-lg hover:bg-gray-100"
          aria-label="Toggle menu"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button> 
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <div className={`md:hidden fixed top-0 left-0 h-full w-64 bg-[#f9f5ed] z-50 transform transition-transform duration-300 ease-in-out overflow-y-auto ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <SidebarContent />
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden md:block w-full h-full ">
        <SidebarContent />
      </div>
    </>
  );
}

export default Sidebar_customized;