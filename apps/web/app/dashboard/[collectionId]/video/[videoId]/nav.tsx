"use client"
import React, { useState,useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import {Breadcrumb,BreadcrumbItem,BreadcrumbLink,BreadcrumbList,BreadcrumbPage,BreadcrumbSeparator,} from "@/app/external/components/breadcrumb"
import { fetchVideo } from '@/lib/apicalls';
import { useQuery } from '@tanstack/react-query';

const Nav = () => {


    const pathname = usePathname();
    const params = useParams();
    const [isOpen, setIsOpen] = useState(false);
    const [activeLink, setActiveLink] = useState(``);
    const videoId = params.videoId === 'undefined' ? undefined: params.videoId as string; 
    const collectionId = params.collectionId === 'undefined' ? undefined : params.collectionId as string;
    const [videoTitle, setVideoTitle] = useState<string>('');

    
    

    useQuery({
        queryKey: ['video'],
        queryFn: async () => {
            const data = await fetchVideo(collectionId! , videoId!);
            const { title } = data;
            const trimVideoTitle = title.length > 15 ? `${title.slice(0, 15)}...${title.slice(-5)}` : title;
            setVideoTitle(trimVideoTitle);
            return data;
        },
        enabled: !!collectionId && !!videoId
    });

    
    const navLinks = [
        { href: `/dashboard/${collectionId}/video/${videoId}/quiz`, label: 'Quiz' },
        { href: `/dashboard/${collectionId}/video/${videoId}`, label: 'Chat' },
        { href: `/dashboard/${collectionId}/video/${videoId}/notes`, label: 'Notes' },
        { href: `/dashboard/${collectionId}/video/${videoId}/summary`, label: 'Summary' }
    ];

    useEffect(() => {
        setActiveLink(pathname)
    }, [pathname]);

    const activeLinkStyle = "font-bold text-black px-3 py-2 rounded-md text-md border border-dashed border-[black] bg-gray-50 text-sm";
    const defaultLinkStyle = "text-black hover:text-gray-500 px-3 py-2 rounded-md text-md font-medium text-sm";

    return (
        <nav className="bg-white mt-4">
            <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
                {/* Replace the current flex layout with grid */}
                <div className="grid grid-cols-3 h-16">
                    {/* Left column: Breadcrumb */}
                    <div className="flex items-center">
                        <Breadcrumb className="hidden xl:block">
                            <BreadcrumbList>
                                <BreadcrumbItem>
                                    <BreadcrumbLink href="/dashboard">Home</BreadcrumbLink>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator />
                                <BreadcrumbItem>
                                    <BreadcrumbLink href={`/dashboard/${collectionId}`}>Videos</BreadcrumbLink>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator />
                                <BreadcrumbItem className="min-w-40">
                                    <BreadcrumbPage>{videoTitle}</BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                    </div>

                    {/* Center column: Navigation links */}
                    <div className="flex items-center justify-center">
                        <div className="hidden md:flex gap-14">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setActiveLink(link.href)}
                                    className={activeLink === link.href ? activeLinkStyle : defaultLinkStyle}>
                                    {link.label}
                                </Link>
                            ))}
                        </div>

                        {/* Mobile menu button */}
                        <div className="md:hidden flex justify-end">
                            <button
                                onClick={() => setIsOpen(!isOpen)}
                                type="button"
                                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-indigo-600 hover:bg-indigo-100 focus:outline-none"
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

                    {/* Right column: Empty space */}
                    <div className="hidden md:block"></div>
                </div>
            </div>

            {/* Mobile menu (unchanged) */}
            {isOpen && (
                <div className="md:hidden" id="mobile-menu">
                    <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                onClick={() => setActiveLink(link.href)}
                                className={`block ${activeLink === link.href ? activeLinkStyle : defaultLinkStyle}`}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Nav;
