'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, BookmarkPlus, Target, User, LogOut,Home, GlassesIcon } from 'lucide-react';

interface SidebarProps {
  userName?: string;
  userImage?: string;
  status?: string;
}

export function Sidebar_customized({userName = "Funny Ford",status = "4 day streak"}: SidebarProps) {
  const pathname = usePathname();

  const menuItems = [
    {
      href: '/dashboard',
      label: 'My dashboard',
      icon: Home,
    },
    {
      href: '/dashboard/collections',
      label: 'My collections',
      icon: BookmarkPlus,
    },
    {
      href: '/dashboard/goals',
      label: 'My goals',
      icon: Target,
    },
    {
      href: '/dashboard/nerds',
      label: 'My nerds',
      icon: GlassesIcon,
    }
  ];

  const profileItems = [
    {
      href: '/dashboard/profile',
      label: 'My profile',
      icon: User,
    },
    {
      href: '/logout',
      label: 'Logout',
      icon: LogOut,
    }
  ];

  return (
    <div className="flex flex-col gap-2.5 w-64  p-8 antialiased font-medium text-lg min-h-screen" style={{ fontFamily: 'Avenir, Helvetica, sans-serif' }} >
      
        {/* Logo Section */}
        <h1 className='text-2xl font-extrabold text-gray-800 mx-auto my-4'>Note<span className='text-amber-600'>tube.</span></h1>

      {/* Profile Section */}
      <div className="flex flex-col items-center mb-6">
        <div className="w-20 h-20 rounded-full mb-3 bg-gray-800 flex items-center justify-center">
          <span className="text-white text-2xl font-bold">
            {userName.split(' ').map(n => n[0]).join('')}
          </span>
        </div>
        <h3 className="text-base mb-1 text-gray-500">
          {userName}
        </h3>
        <p className="text-base mb-4 text-green-800 opacity-70">
          ✓ {status}
        </p>
        
        {/* View Map Button */}
        <button className="flex items-center justify-center px-4 py-2 bg-transparent border border-amber-600 rounded-full text-base text-amber-600 cursor-pointer transition-all duration-0 hover:bg-[#c19651] hover:text-white hover:border-transparent">
          VIEW MAP
        </button>
      </div>

      {/* Notification Item */}
      <div className="mb-3">
        <Link 
          href="/dashboard/notifications"
          className={`flex items-center px-5 py-2.5 rounded-full text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 ${
            pathname === '/dashboard/notifications' 
              ? 'bg-[#e9e4d9] text-gray-800' 
              : 'bg-transparent text-gray-500'
          }`}
        >
          {pathname === '/dashboard/notifications' ? (
            <Bell size={17} fill='black' strokeWidth={pathname === '/dashboard/notifications' ? 2 : 2.5} className="mr-3" />
          ) : (
            <Bell size={17} className="mr-3" />
          )}
          <span>Notifications</span>
        </Link>
      </div>

      {/* Divider Line */}
      <hr className="mb-3 border-t border-gray-200" />

      {/* Navigation Section */}
      <nav className="flex-1">
        <ul className="list-none p-0 m-0 flex flex-col gap-4">
          
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            
            return (
              <li key={item.href}>
                <Link 
                  href={item.href}
                  className={`flex items-center px-5 py-2.5 rounded-full text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 ${
                    isActive 
                      ? 'bg-[#e9e4d9] text-gray-800' 
                      : 'bg-transparent text-gray-500'
                  }`}
                >
                  <item.icon size={17} fill={isActive ? "black" : 'white'} strokeWidth={isActive ? 0 : 2.5} className="mr-3" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
          
          {/* Divider Line */}
          <hr className="mb-1 border-t border-gray-200" />
          
          {profileItems.map((item) => {
            const isActive = pathname === item.href;
            
            return (
              <li key={item.href}>
                <Link 
                  href={item.href}
                  className={`flex items-center px-5 py-2.5 rounded-full text-base no-underline cursor-pointer transition-all duration-0 hover:bg-[#ffeabc] hover:text-slate-700 ${
                    isActive 
                      ? 'bg-[#e9e4d9] text-gray-800' 
                      : 'bg-transparent text-gray-500'
                  }`}
                >
                  <item.icon size={17} fill={isActive ? '#000' : 'white'} strokeWidth={isActive ? 0 : 2.5} className="mr-3" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
          
        </ul>
      </nav>
      
      {/* Bottom Section */}
      <div className="p-4 bg-[#ffeabc] rounded-lg">
        <h4 className="text-base mb-1 text-gray-600 font-bold">
          Know a nerd?
        </h4>
        <p className="text-xs text-gray-500 m-0">
          Invite them for early access!
        </p>
      </div>
    </div>
  );
}

export default Sidebar_customized;