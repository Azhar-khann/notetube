'use client'
import { AddVideo } from './addVideo';
import { VideoList } from './videosList';
import { fetchCollection, fetchUser, fetchPaginatedVideos, PaginatedVideosResponse, Video } from '@/lib/apicalls';
import UpgradeBanner from "@/app/components/UpgradeBanner";
import { LimitReachedButton } from "@/app/components/LimitReachedButton";
import { LibrarySquare, Search, Grid, List, ArrowLeft } from 'lucide-react';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from 'next/navigation';
import DashboardLoading from "@/app/components/DashboardLoading";
import { Pagination } from "@/app/components/Pagination";
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/app/external/components/button';
import NotesCard from './NotesCard';
import { PinnedVideo } from './widgets/PinnedVideo';
import { QuizResults } from './widgets/QuizResults';
import { EmptySearchResults } from '@/app/components/EmptySearchResults';

export default function Videos() {
    // UI state
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('recent');
    const [viewType, setViewType] = useState('grid');
    const [hasEmptySearchResults, setHasEmptySearchResults] = useState(false);
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 12;
    
    const router = useRouter();
    const queryClient = useQueryClient();  
    const { collectionId } = useParams() as { collectionId: string };

    // Fetch user data
    const { data: user } = useQuery({
        queryKey: ['user'],
        queryFn: fetchUser,
    });

    // Fetch collection data
    const { data: collection } = useQuery({
        queryKey: ['collection', collectionId],
        queryFn: () => fetchCollection(collectionId),
        enabled: !!collectionId
    });

    // Fetch paginated videos with search and sort
    const { data: paginatedData, isLoading: videosLoading } = useQuery<PaginatedVideosResponse>({
        queryKey: ['videos', 'paginated', collectionId, currentPage, itemsPerPage, searchTerm, sortBy],
        queryFn: () => fetchPaginatedVideos(collectionId, currentPage, itemsPerPage, searchTerm, sortBy),
        enabled: !!collectionId
    });

    // Extract videos for easier use
    const videos = paginatedData?.videos || [];

    // Get pinned video directly from the API response
    const pinnedVideo = paginatedData?.pinnedVideo || null;

    // Calculate quiz stats
    const getQuizStats = () => {
        if (!collection) return { average: 0, completed: 0 };
        const { quiz } = collection;
        // Calculate the average score percentage
        const average = quiz.totalQuestionsSubmitted > 0 
            ? Math.round((quiz.totalScore / quiz.totalQuestionsSubmitted) * 100) 
            : 0;
        
        return {average, completed: quiz.totalSubmittedQuizzes};
    };
    
    // Reset to page 1 when search or sort changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, sortBy]);

    // Handle empty search results
    useEffect(() => {
        if (paginatedData) {
            setHasEmptySearchResults(searchTerm !== '' && paginatedData.videos.length === 0);
        }
    }, [paginatedData, searchTerm]);
    
    // Prefetch next page for smoother UX
    useEffect(() => {
        if (paginatedData?.hasMore) {
            queryClient.prefetchQuery({
                queryKey: ['videos', 'paginated', collectionId, currentPage + 1, itemsPerPage, searchTerm, sortBy],
                queryFn: () => fetchPaginatedVideos(collectionId, currentPage + 1, itemsPerPage, searchTerm, sortBy)
            });
        }
    }, [currentPage, itemsPerPage, searchTerm, sortBy, paginatedData?.hasMore, queryClient, collectionId]);

    if (!user || !collection) return <DashboardLoading/>
    
    const { subscription, status, videoCount} = user;
    const title = collection?.title || 'Untitled';
    const truncatedTitle = title.length > 30 ? `${title.slice(0, 22)} .... ${title.slice(-5)}` : title;
    const description = collection?.description || '';
    const truncatedDescription = description.length > 50 ? `${description.slice(0, 50)} .... ${description.slice(-10)}`: description;
    
    const quizStats = getQuizStats();

    return (
        <div className="max-w-7xl 2xl:max-w-[85%] mx-auto">
            {/* Header Section */}
            <div className='mt-6 md:mt-0 mb-8'>
                <div className="flex items-center mb-4">
                    <Button 
                        variant="ghost" 
                        size="sm"
                        className="flex items-center gap-1 text-gray-600 hover:text-gray-950 bg-gray-100 -ml-2 mr-2" 
                        onClick={() => router.push('/dashboard')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                    </Button>
                    <div className="h-4 w-px bg-gray-300 mx-2"></div>
                    <span className="text-sm text-gray-500">Collections</span>
                </div>
                
                <div className="flex flex-wrap justify-between items-center gap-y-6">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <LibrarySquare className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-blue-700" />
                        <div>
                            <h1 className="text-xl sm:text-3xl md:text-4xl font-semibold">{truncatedTitle}</h1>
                            {collection.description && (
                                <p className="text-gray-500 mt-1">{truncatedDescription}</p>
                            )}
                        </div>
                    </div>

                    {/* Add video button*/}
                    <div className="flex items-center gap-3">
                        <div className="relative group">
                            <input
                                type="text"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        // Only set searchTerm when Enter is pressed
                                        setSearchTerm(e.currentTarget.value);
                                        e.preventDefault();
                                    } else if (e.key === 'Escape') {
                                        // Clear search on Escape
                                        e.currentTarget.value = '';
                                        setSearchTerm('');
                                    }
                                }}
                                placeholder="Search videos..."
                                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-48 md:w-64 transition-all duration-200 group-hover:border-gray-300"
                            />
                            <Search className="h-4 w-4 text-gray-400 absolute left-3 top-2.5 group-hover:text-gray-500 transition-colors" />
                        </div>

                        {((subscription === 'free' && videoCount >= 1) || 
                        (subscription === 'pro' && status === 'inactive' && videoCount >= 1)) ? (
                            <LimitReachedButton subscription={subscription} type="video"/>
                        ) : (
                            <AddVideo />
                        )}
                    </div>
                </div>
            </div>
            
            {/* Dashboard Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {/* Use the widget components */}
                <PinnedVideo pinnedVideo={pinnedVideo} collectionId={collectionId} />
                
                <NotesCard 
                    collectionId={collectionId}
                    notes={collection.collectionNotes || ""}
                />
                
                <QuizResults 
                    quizStats={quizStats} 
                    totalVideos={paginatedData?.total || 0} 
                />
            </div>
                
            {/* Videos Filtering Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h3 className="text-lg font-medium flex items-center gap-2">
                    All Videos
                    <span className="bg-purple-50 text-gray-600 text-xs px-2 py-1 rounded-full">
                        {paginatedData?.total || 0}
                    </span>
                </h3>
                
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
                        <option value="quiz-score">Quiz Score</option>
                    </select>
                    
                    {/* View options */}
                    <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                        <button 
                            onClick={() => setViewType('grid')}
                            className={cn(
                                "p-1.5 rounded",
                                viewType === 'grid' ? 'bg-white text-gray-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                            )}
                            aria-label="Grid view"
                        >
                            <Grid className="h-4 w-4" />
                        </button>
                        <button 
                            onClick={() => setViewType('list')}
                            className={cn(
                                "p-1.5 rounded",
                                viewType === 'list' ? 'bg-white text-gray-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'
                            )}
                            aria-label="List view"
                        >
                            <List className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>
                
            {/* Video List with filtered videos and view type */}
            <div>
                {hasEmptySearchResults ? (
                    <EmptySearchResults 
                        searchTerm={searchTerm}
                        onClearSearch={() => setSearchTerm('')}
                    />
                ) : (
                    <>
                        <VideoList 
                            videos={videos} 
                            viewType={viewType as 'grid' | 'list'}
                            isLoading={videosLoading}
                        />
                        
                        {/* Pagination Controls */}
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
            
            {/* Upgrade Banner if subscription on free */}
            {subscription.toLowerCase() === 'free' && videoCount >= 1 && (
                <div className="mt-12">
                    <UpgradeBanner type="video" limit={1}/>
                </div>
            )}
        </div>
    )
}

