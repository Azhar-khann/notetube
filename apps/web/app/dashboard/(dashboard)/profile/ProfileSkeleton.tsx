import React from 'react';

export default function ProfileSkeleton() {
    return (
        <div className="flex justify-center items-start min-h-screen mt-10 p-4">
            <div className="w-full max-w-xl bg-white rounded-xl shadow-lg border-[1px] border-gray-200 p-7">
                <div className="p-6 animate-fade-in">
                    {/* Header skeleton */}
                    <div className="flex flex-col items-center mb-8">
                        <div className="w-20 h-20 bg-gray-200 rounded-2xl mb-4"></div>
                        <div className="h-6 bg-gray-200 rounded w-32 mb-3"></div>
                        <div className="h-8 bg-gray-200 rounded-full w-24"></div>
                    </div>

                    <div className="h-px bg-gray-200 my-6" />

                    {/* User details skeleton */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                            <div className="flex-1">
                                <div className="h-3 bg-gray-200 rounded w-12 mb-1"></div>
                                <div className="h-4 bg-gray-200 rounded w-48"></div>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                            <div className="flex-1">
                                <div className="h-3 bg-gray-200 rounded w-20 mb-1"></div>
                                <div className="h-4 bg-gray-200 rounded w-24"></div>
                            </div>
                        </div>
                    </div>

                    <div className="h-px bg-gray-200 my-6" />

                    {/* Subscription skeleton */}
                    <div className="bg-gray-50 rounded-lg p-4 mb-6">
                        <div className="h-5 bg-gray-200 rounded w-40 mb-4"></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                                <div className="flex-1">
                                    <div className="h-3 bg-gray-200 rounded w-16 mb-1"></div>
                                    <div className="h-4 bg-gray-200 rounded w-12"></div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gray-200 rounded-lg"></div>
                                <div className="flex-1">
                                    <div className="h-3 bg-gray-200 rounded w-20 mb-1"></div>
                                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Button skeleton */}
                    <div className="h-12 bg-gray-200 rounded-lg w-full"></div>
                </div>
            </div>
        </div>
    );
}