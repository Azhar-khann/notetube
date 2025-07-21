'use client'
import { AddCollection } from "./addCollection";
import { CollectionList } from './collectionList';
import { BookOpen } from "lucide-react";
import { fetchUser, fetchCollections, fetchLearningActivity, fetchPaginatedCollections, PaginatedCollectionsResponse } from '@/lib/apicalls';
import UpgradeBanner from "@/app/components/UpgradeBanner";
import { EmptySearchResults } from "@/app/components/EmptySearchResults";
import { LimitReachedButton } from "@/app/components/LimitReachedButton";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import DashboardLoading from "@/app/components/DashboardLoading";
import { Pagination } from "@/app/components/Pagination";
import { useState, useEffect } from 'react';
import { collection } from "@/lib/apicalls";
import { LearningGoal } from './learningGoal';
import { useUser } from '@clerk/nextjs';
import { OnboardingBanner } from "./onboarding/ui/OnboardingBanner";
// Import widget components
import { QuickStats } from './widgets/QuickStats';  
import { PinnedCollection } from './widgets/PinnedCollection';
import { LearningActivity } from './widgets/LearningActivity';
import { Topics } from './widgets/Topics';
import { MobileWarningModal } from "./mobileWarningModal";

export default function Dashboard() {

    // Get user public metadata and check if user needs onboarding
    const { user: currentUser } = useUser();
    const showOnboarding = !currentUser?.publicMetadata?.onboardingComplete;

    // UI state
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('recent');
    const [viewType, setViewType] = useState('grid'); // 'grid' or 'list'
    const [hasEmptySearchResults, setHasEmptySearchResults] = useState(false);
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8

    
    const queryClient = useQueryClient();

    // Fetch user data
    const { data: user, isLoading: userLoading } = useQuery({
        queryKey: ['user'],
        queryFn: fetchUser,
    });
    
    // Fetch all collections for widgets (pinned collections, topics)
    const { data: allCollections } = useQuery<collection[]>({
        queryKey: ['collections', 'all'],
        queryFn: fetchCollections,
    });
    
    // Fetch paginated collections with search and sort
    const { data: paginatedData, isLoading: collectionsLoading } = useQuery<PaginatedCollectionsResponse>({
        queryKey: ['collections', 'paginated', currentPage, itemsPerPage, searchTerm, sortBy],
        queryFn: () => fetchPaginatedCollections(currentPage, itemsPerPage, searchTerm, sortBy),

    });

    // Extract collections for easier use
    const collections = paginatedData?.collections || [];
    
    
    // Fetch learning activity data
    const { data: learningActivity, isLoading: learningActivityLoading } = useQuery({
        queryKey: ['learning-activity'],
        queryFn: fetchLearningActivity,
    });
    
    // Reset to page 1 when search or sort changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, sortBy]);

    // Handle empty search results
    useEffect(() => {
        if (paginatedData) {
            setHasEmptySearchResults(searchTerm !== '' && paginatedData.collections.length === 0);
        }
    }, [paginatedData, searchTerm]);
    
    // Prefetch next page for smoother UX
    useEffect(() => {
        if (paginatedData?.hasMore) {
        queryClient.prefetchQuery({
            queryKey: ['collections', 'paginated', currentPage + 1, itemsPerPage, searchTerm, sortBy],
            queryFn: () => fetchPaginatedCollections(currentPage + 1, itemsPerPage, searchTerm, sortBy)
        });
        }
    }, [currentPage, itemsPerPage, searchTerm, sortBy, paginatedData?.hasMore, queryClient]);
    
    if (userLoading || !user) return <DashboardLoading/>
    const { subscription, status, collectionCount} = user;

    return (

        <>
        <MobileWarningModal />
        
        {/* Main Dashboard Layout */}
        <div className="max-w-7xl 2xl:max-w-[85%] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
        {/* Dashboard Header */}
        <div className="mb-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
                <BookOpen className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Learning Library</h1>
                <p className="text-sm text-gray-500 mt-1 hidden sm:block">
                    Organize and access your YouTube learning materials
                </p>
                </div>
            </div>
            
            <div className="flex items-center gap-5">
                {/* Functional Search */}
                <div className="relative hidden md:block group">
                <input 
                type="text"
                    onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        // Only set searchTerm (triggering the search) when Enter is pressed
                        setSearchTerm(e.currentTarget.value);
                        e.preventDefault();
                    } else if (e.key === 'Escape') {
                        // Clear search on Escape
                        e.currentTarget.value = '';
                        setSearchTerm('');
                    }
                    }}
                    placeholder="Search collections..."
                    className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64 transition-all duration-200 group-hover:border-gray-300"
                />
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400 absolute left-3 top-2.5 group-hover:text-gray-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                </div>
                
                {/* Add collection Button */}
                <div>
                {((subscription === 'free' && collectionCount >= 1) || 
                    (subscription === 'pro' && status === 'inactive' && collectionCount >= 1)) ? (
                    <LimitReachedButton subscription={subscription} type="collection"/>
                ) : (
                    <AddCollection />
                )}
                </div>
            </div>
            </div>
        </div>

        {/* Onboarding Banner - only show if not completed */}
        {showOnboarding && <OnboardingBanner />}
        
        <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-800">Learning Dashboard</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Widget Components */}
            <QuickStats 
                collectionCount={user.collectionCount} 
                videoCount={user.videoCount || 0} 
            />
            
            <PinnedCollection collections={allCollections} />
            
            <LearningActivity 
                learningActivity={learningActivity} 
                isLoading={learningActivityLoading} 
            />

            <Topics collections={allCollections} />
            </div>
            
            {/* Current Learning Goal */}
            <LearningGoal />
        </div>
        
        {/* All Collections with filtering and pagination */}
        <div>
            <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
                <h2 className="text-lg font-medium text-gray-800">All Collections</h2>
                <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                {paginatedData?.total || 0}
                </span>
            </div>
            
            <div className="flex items-center gap-3">
                {/* Sort options */}
                <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 pr-8 appearance-none bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                <option value="recent">Recent</option>
                <option value="a-z">A-Z</option>
                <option value="z-a">Z-A</option>
                <option value="oldest">Oldest</option>
                </select>
                
                {/* View options */}
                <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                <button 
                    onClick={() => setViewType('grid')}
                    className={`p-1.5 rounded ${viewType === 'grid' ? 'bg-white text-gray-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                </button>
                <button 
                    onClick={() => setViewType('list')}
                    className={`p-1.5 rounded ${viewType === 'list' ? 'bg-white text-gray-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>
                </div>
            </div>
            </div>
            
            {/* Collection list with empty search results handling */}
            <div className="animate-fade-in">
            {hasEmptySearchResults ? (
                <EmptySearchResults 
                searchTerm={searchTerm}
                onClearSearch={() => setSearchTerm('')}
                />
            ) : (
                <>
                <CollectionList
                    collections={collections} 
                    viewType={viewType as 'grid' | 'list'}
                    isLoading={collectionsLoading}
                />
                
                
                {paginatedData && paginatedData.total > 0 && (
                    <div className="mt-16">
                        <Pagination
                    currentPage={currentPage}
                    totalPages={paginatedData.totalPages}
                    hasMore={paginatedData.hasMore}
                    onPageChange={setCurrentPage}
                    />
                    </div>
                )}
                
                </>
            )}
            </div>
        </div>
        
        {subscription.toLowerCase() === 'free' && collectionCount >= 1 &&
            <div className="mt-12">
            <UpgradeBanner type="collection" limit={1}/>
            </div>
        }
        </div>

        </>
        
    );
}