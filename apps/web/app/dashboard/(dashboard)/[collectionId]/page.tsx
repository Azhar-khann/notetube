'use client'
import { AddVideo } from './addVideo';
import { VideoList } from './videosList';
import { fetchCollection, fetchUser, fetchVideos, Video } from '@/lib/apicalls';
import UpgradeBanner from "@/app/components/UpgradeBanner";
import { LimitReachedButton } from "@/app/components/limitReachedButton";
import { LibrarySquare, PinIcon, Search,  Grid, List, ArrowLeft,GraduationCap } from 'lucide-react';
import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from 'next/navigation';
import DashboardLoading from "@/app/components/dashboardLoading";
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/app/external/components/button';
import NotesCard from './NotesCard'; // Add this import

export default function Videos() {
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('recent');
    const [viewType, setViewType] = useState('grid'); // 'grid' or 'list'
    const [filteredVideos, setFilteredVideos] = useState<Video[]>([]);
    const [hasEmptySearchResults, setHasEmptySearchResults] = useState(false);
    const router = useRouter();

    const { collectionId } = useParams() as { collectionId: string }

    // Fetch user data
    const { data: user } = useQuery({
        queryKey: ['user'],
        queryFn: () => fetchUser(),
    });

    // Fetch collection data
    const { data: collection } = useQuery({
        queryKey: ['collection'],
        queryFn: () => fetchCollection(collectionId as string),
        enabled: !!collectionId
    });

    // Fetch videos for this collection
    const { data: videos, isLoading: videosLoading } = useQuery({
        queryKey: ['videos'],
        queryFn: () => fetchVideos(collectionId),
        enabled: !!collectionId
    });

    // Calculate quiz stats
    const getQuizStats = () => {
        if (!collection) return { average: 0, completed: 0 };
        const { quiz } = collection;
        // Calculate the average score percentage
        const average = quiz.totalQuestionsSubmitted > 0 
            ? Math.round((quiz.totalScore / quiz.totalQuestionsSubmitted) * 100) 
            : 0;
        
        return {average,completed: quiz.totalSubmittedQuizzes};
    };

    // Filter and sort videos when data changes
    useEffect(() => {
        if (!videos) return;
        
        let result = [...videos];
        
        // Apply search filter
        if (searchTerm) {
            result = result.filter(video => 
                video.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                video.description?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        
        const hasSearchWithNoResults = Boolean(searchTerm && result.length === 0);
        setHasEmptySearchResults(hasSearchWithNoResults);
        
        // Apply sorting
        switch(sortBy) {
            case 'recent':
                result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                break;
            case 'a-z':
                result.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case 'z-a':
                result.sort((a, b) => b.title.localeCompare(a.title));
                break;
            case 'quiz-score':
                // Sort by quiz score (highest first)
                result.sort((a, b) => (b.quiz.score || 0) - (a.quiz.score || 0));
                break;
            default:
                break;
        }
        
        setFilteredVideos(result);
    }, [videos, searchTerm, sortBy]);
    
  

    if (!user || !collection) return <DashboardLoading/>
    const { subscription, status, videoCount} = user;
    const title = collection?.title || 'Untitled';
    const truncatedTitle = title.length > 30 ? `${title.slice(0, 22)} .... ${title.slice(-5)}` : title;
    const description = collection?.description || '';
    const truncatedDescription = description.length > 50 ? `${description.slice(0, 50)} .... ${description.slice(-10)}`: description;
    const pinnedVideo = videos?.find(video => video.pinned);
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
                                <p className="text-gray-500 mt-1">{truncatedDescription }</p>
                            )}
                        </div>
                    </div>

                    {/* Add video button*/}
                    <div className="flex items-center gap-3">
                        <div className="relative group">
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3  gap-4 mb-8">
                
                
                {/* Pinned Video Card */}
                <div className="bg-white rounded-lg border border-amber-200 shadow-sm p-5">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <PinIcon className="h-4 w-4 text-amber-500" />
                            <h3 className="text-sm font-medium">Pinned Video</h3>
                        </div>
                    </div>
                    
                    {pinnedVideo ? (
                        <div 
                            className="cursor-pointer hover:bg-amber-50 p-3 rounded-md transition-colors border border-amber-100"
                            onClick={() => {
                                if (pinnedVideo) {
                                    router.push(`/dashboard/${collectionId}/video/${pinnedVideo.id}`);
                                }
                            }}
                        >
                            <h4 className="font-medium truncate">{pinnedVideo.title}</h4>
                            
                            {pinnedVideo.description && (
                                <div className="text-xs text-gray-600 mt-1 line-clamp-2 overflow-hidden">
                                    {pinnedVideo.description}
                                </div>
                            )}
                            
                            <div className="flex items-center justify-between mt-2">
                                <div className="flex gap-1.5">
                                {pinnedVideo.quiz?.submitted ? (
                                    <span className="bg-amber-50 text-amber-800 text-xs px-1.5 py-0.5 rounded-full">
                                        Quiz Completed
                                    </span>
                                ) : (
                                    <span className="bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">
                                        Quiz Not Started
                                    </span>
                                )}
                                </div>
                                <span className="text-xs text-gray-500">
                                    Added {new Date(pinnedVideo.created_at).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-gray-400 text-sm py-4">
                            Pin a video for quick access
                        </div>
                    )}
                </div>
                
                {/* Notes Card */}
                <NotesCard 
                    collectionId={collectionId}
                    notes={collection.collectionNotes || ""}
                />
                
                {/* Quiz Results Card - Updated Labels */}
                <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-lg p-5 border border-amber-100">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="p-2 bg-amber-100 rounded-full">
                        <GraduationCap className="h-4 w-4 text-amber-600" />
                        </div>
                        <h3 className="text-sm font-medium">Quiz Results</h3>
                    </div>
                    
                    {/* Progress indicator */}
                    <div className="mb-3">
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs text-gray-600">Overall Success Rate</span>
                            <span className="text-xs font-medium">{quizStats.average}%</span>
                        </div>
                        <div className="w-full bg-amber-100 h-2 rounded-full overflow-hidden">
                            <div 
                                className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                                style={{width: `${quizStats.average}%`}}
                            ></div>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white bg-opacity-70 p-3 rounded-lg">
                            <div className="text-2xl font-bold text-gray-800">
                                {quizStats.average}%
                            </div>
                            <div className="text-xs text-gray-500">Success Rate</div>
                            <div className="text-[10px] text-gray-400 mt-1">
                                Total correct answers across all quizzes
                            </div>
                        </div>
                        <div className="bg-white bg-opacity-70 p-3 rounded-lg">
                            <div className="text-2xl font-bold text-gray-800">
                                {collection?.quiz?.totalSubmittedQuizzes || 0}
                            </div>
                            <div className="text-xs text-gray-500">Quizzes Completed</div>
                            <div className="text-[10px] text-gray-400 mt-1">
                                Out of {videos?.length || 0} videos
                            </div>
                        </div>
                    </div>
                </div>
            </div>
                
            {/* Videos Filtering Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h3 className="text-lg font-medium flex items-center gap-2">
                    All Videos
                    <span className="bg-purple-50 text-gray-600 text-xs px-2 py-1 rounded-full">
                        {filteredVideos.length || 0}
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
                    <div className="py-10 px-4 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                            <Search className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No matching videos found</h3>
                        <p className="text-gray-500 mb-6">
                            No videos match your search term &ldquo;<span className="font-medium">{searchTerm}</span>&rdquo;.
                            <br />Try searching with different keywords or clear your search.
                        </p>
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                            Clear Search 
                        </button>
                    </div>
                ) : (
                    <VideoList 
                        videos={filteredVideos} 
                        viewType={viewType as 'grid' | 'list'}
                        isLoading={videosLoading}
                    />
                )}

            </div>
            
            {/* Upgrade Banner if subscription on free */}
            {subscription.toLowerCase() === 'free' && videoCount >= 1 && (
                <div className="">
                    <UpgradeBanner type="video" limit={1}/>
                </div>
            )}
        </div>
    )
}

