'use client'
import React from 'react';
import { Mail, Calendar, AlertCircle, PlayCircle, Flame, Github } from 'lucide-react';
import { IconUser } from '@tabler/icons-react';
import { formatDate } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { fetchUserProfile } from './apiCalls';

export default function ProfileComponent() {
    // Fetch user profile
    const { data: user, isLoading, error } = useQuery({
        queryKey: ['userProfile'],
        queryFn: () => fetchUserProfile(),
    });

    if (isLoading) {
        return (
            <div className="min-h-screen p-4 sm:p-6 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
                    
                </div>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="min-h-screen p-4 sm:p-6 flex items-center justify-center">
                <div className="text-center">
                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                    <p className="text-gray-600">Failed to load profile. Please try again.</p>
                </div>
            </div>
        );
    }

    const displayUser = user;



    return (
        <div className="min-h-screen p-4 sm:p-6 ">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="flex items-start sm:items-center justify-between mb-4 sm:mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <IconUser className="inline-block text-gray-600 h-7 w-7 sm:h-9 sm:w-9 mb-2 sm:mb-3" strokeWidth={0} fill='currentColor'/>
                            <h1 className="text-2xl font-medium mb-2" style={{color: 'rgb(91 91 91)'}}>My Profile</h1>
                        </div>
                        <p className="text-xs sm:text-sm md:text-base text-gray-600">Your account and learning activity.</p>
                    </div>
                </div>

                {/* Divider Line */}
                <hr className="mb-6 sm:mb-8 md:mb-10 mt-4 sm:mt-6 md:mt-8 border-t border-gray-200" />

                {/* Main Layout - Two Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8">
                    
                    {/* Left Column - Profile Info */}
                    {/* Account Details */}
                    <div className="p-4 sm:p-6 md:p-8  rounded-xl sm:rounded-2xl ">
                        <h3 className="text-lg sm:text-xl font-medium text-gray-600 mb-4 sm:mb-6">Account Details</h3>
                        
                        <div className="space-y-3 sm:space-y-4">
                            {displayUser.email && (
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-3 border-b border-gray-100 last:border-b-0 gap-1 sm:gap-0">
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-500 flex-shrink-0" strokeWidth={2.5} />
                                        <span className="text-xs sm:text-sm text-gray-600">Email Address</span>
                                    </div>
                                    <span className="text-xs sm:text-sm font-medium text-black break-all sm:break-normal ml-6 sm:ml-0">{displayUser.email}</span>
                                </div>
                            )}

                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-3 border-b border-gray-100 last:border-b-0 gap-1 sm:gap-0">
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gray-500 flex-shrink-0" strokeWidth={2.5} />
                                    <span className="text-xs sm:text-sm text-gray-600">Member Since</span>
                                </div>
                                <span className="text-xs sm:text-sm font-medium text-black ml-6 sm:ml-0">{formatDate(displayUser.created_at)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Learning Activity */}
                    <div className="p-4 sm:p-6 md:p-8 rounded-xl sm:rounded-2xl">
                        <h3 className="text-lg sm:text-xl font-medium text-gray-600 mb-4 sm:mb-6">Learning Activity</h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <PlayCircle className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
                                </div>
                                <div>
                                    <div className="text-[10px] sm:text-xs uppercase tracking-wider text-gray-500">Videos Added</div>
                                    <div className="text-base sm:text-lg font-medium text-black">{displayUser.videosAdded ?? 0}</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
                                </div>
                                <div>
                                    <div className="text-[10px] sm:text-xs uppercase tracking-wider text-gray-500">Current Streak</div>
                                    <div className="text-base sm:text-lg font-medium text-black">{displayUser.streak ?? 0} {displayUser.streak === 1 ? 'day' : 'days'}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Feedback */}
                <div className="mt-8 sm:mt-12 p-4 sm:p-6 md:p-8">
                    <p className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
                        <Github className="h-4 w-4 text-gray-500 flex-shrink-0" />
                        <span>
                            Found a bug or have an idea?{' '}
                            <a
                                href="https://github.com/Azhar-khann/notetube/issues"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-orange-600 hover:underline"
                            >
                                Open an issue on GitHub
                            </a>
                        </span>
                    </p>
                </div>
            </div>
        </div>
    );
}