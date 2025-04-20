'use client'
import { AddCollection } from "./addCollection";
import { CollectionList } from './collectionList';
import { BookOpen } from "lucide-react";
import { fetchUser, fetchCollections,fetchLearningActivity } from '@/lib/apicalls';
import UpgradeBanner from "@/app/components/UpgradeBanner";
import { LimitReachedButton } from "@/app/components/limitReachedButton";
import { useQuery } from "@tanstack/react-query";
import DashboardLoading from "@/app/components/dashboardLoading";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection } from "@/lib/apicalls";
import { LearningGoal } from './learningGoal';


// Helper function for safe date parsing
const getDate = (dateStr: string | undefined): Date => {
  if (!dateStr) return new Date(0);
  return new Date(dateStr);
};

// Add this helper at the top of your component or outside it
const formatLocalDate = (date: Date): string => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
 
export default function Dashboard() {

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [viewType, setViewType] = useState('grid'); // 'grid' or 'list'
  const [filteredcollections, setFilteredcollections] = useState<collection[]>([]);
  const [hasEmptySearchResults, setHasEmptySearchResults] = useState(false);
  const [topicsExpanded, setTopicsExpanded] = useState(false);
  const router = useRouter();
  

  // Fetch user data
  const { data: user, isLoading: userLoading } = useQuery({
      queryKey: ['user'],
      queryFn: () => fetchUser(),
  });
  
  // Fetch collections data
  const { data: collections, isLoading: collectionsLoading } = useQuery<collection[]>({
      queryKey: ['collections'],
      queryFn: () => fetchCollections(),
  });

  // Fetch learning activity data
  const { data: learningActivity, isLoading: learningActivityLoading } = useQuery({
    queryKey: ['learning-activity'],
    queryFn: fetchLearningActivity,
  });
  
  
  // Filter and sort collections when data changes - fixed date comparisons
  useEffect(() => {
    if (!collections) return;
    
    let result = [...collections];
    
    // Apply search filter
    if (searchTerm) {
      result = result.filter(collection => 
        collection.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (collection.description && collection.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    const hasSearchWithNoResults = Boolean(searchTerm && result.length === 0);
  
   // Set state for empty search results
   setHasEmptySearchResults(hasSearchWithNoResults);
    
    // Apply sorting with safe date comparisons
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
      case 'oldest':
        result.sort((a, b) => getDate(a.created_at).getTime() - getDate(b.created_at).getTime());
        break;
      default:
        break;
    }
    
    setFilteredcollections(result);
  }, [collections, searchTerm, sortBy]);
  
 
  
  
  if (userLoading || !user) return <DashboardLoading/>
  const { subscription, status, collectionCount} = user;

  return (
    <div className="max-w-7xl 2xl:max-w-[85%] mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
      {/* Dashboard Header */}
      <div className="mb-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow-sm">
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
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search collections..."
                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64 transition-all duration-200 group-hover:border-gray-300"
              />
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400 absolute left-3 top-2.5 group-hover:text-gray-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            
            {/* Add collection Button */}
            <div >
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
      

      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-800">Learning Dashboard</h2>
        </div>
        
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Quick Stats Section */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-5 border border-blue-100">
                <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                </div>
                <h3 className="font-medium">Learning Stats</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                <div className="bg-white bg-opacity-70 p-3 rounded-lg">
                    <div className="text-2xl font-bold text-gray-800">{filteredcollections.length}</div>
                    <div className="text-sm text-gray-500">Collections</div>
                </div>
                <div className="bg-white bg-opacity-70 p-3 rounded-lg">
                    <div className="text-2xl font-bold text-gray-800">
                    
                        {user.videocount || 0}
                    
                    </div>
                    <div className="text-sm text-gray-500">Total Videos</div>
                </div>
                </div>
            </div>
    
            {/* Pinned Collections */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    <h3 className="font-medium">Pinned Collection</h3>
                </div>
                </div>
                
                {collections && collections.filter(collection => collection.pinned).length > 0 ? (
                <div 
                    className="cursor-pointer hover:bg-gray-50 p-3 rounded-md transition-colors border border-gray-100"
                    onClick={() => {
                    const pinnedcollection = collections.find(collection => collection.pinned);
                    if (pinnedcollection) {
                        router.push(`/dashboard/${pinnedcollection.id}`);
                    }
                    }}
                >
                    {(() => {
                    const pinnedcollection = collections.find(collection => collection.pinned);
                    return pinnedcollection ? (
                        <>
                        <h4 className="font-medium truncate">{pinnedcollection.title}</h4>
                        
                        {/* Add description if it exists */}
                        {pinnedcollection.description && (
                            <div className="text-xs text-gray-600 mt-1 line-clamp-2 overflow-hidden">
                            {pinnedcollection.description}
                            </div>
                        )}
                        
                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            Created {new Date(pinnedcollection.created_at).toLocaleDateString()}
                        </div>
                        </>
                    ) : null;
                    })()}
                </div>
                ) : (
                <div className="text-center text-gray-400 text-sm py-4">
                    Pin a collection for quick access
                </div>
                )}
            </div>
    

            {/* Monthly Learning Activity */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 row-span-2">
                <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-100 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    </div>
                    <h3 className="font-medium">Learning Activity</h3>
                </div>
                <div className="text-sm font-medium">{new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}</div>
                </div>
                
                {learningActivityLoading ? (
                <div className="animate-fade-in space-y-3">
                    <div className="grid grid-cols-7 gap-1.5 mb-2">
                    {[...Array(7)].map((_, i) => (
                        <div key={i} className="h-5 bg-gray-200 rounded"></div>
                    ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                    {[...Array(35)].map((_, i) => (
                        <div key={i} className="h-8 bg-gray-200 rounded-sm"></div>
                    ))}
                    </div>
                </div>
                ) : (
                <>
                    {(() => {
                    // Process learning activity data - Simplified for direct date handling
                    const activityDates = learningActivity?.map(item => {
                        const date = new Date(item.created_at);
                        return formatLocalDate(date); // Use our local date formatter instead of toISOString()
                    }) || [];
                    
                    // Count unique learning days
                    const uniqueDays = new Set(activityDates).size;
                    
                    // Get current month data
                    const today = new Date();
                    const currentMonth = today.getMonth();
                    const currentYear = today.getFullYear();
                    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
                    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
                    const daysInMonth = lastDayOfMonth.getDate();
                    
                    // Calculate day of week the month starts (0 = Sunday, 1 = Monday, etc)
                    const startDay = firstDayOfMonth.getDay();
                    
                    // Build days of month array
                    const monthDays = [];
                    
                    // Add empty cells for days before the first day of the month
                    for (let i = 0; i < startDay; i++) {
                        monthDays.push({ date: null, hasActivity: false });
                    }
                    
                    // Add all days of the month - Simple date comparison
                    for (let i = 1; i <= daysInMonth; i++) {
                        const date = new Date(currentYear, currentMonth, i);
                        const dateString = formatLocalDate(date); // Use our local date formatter here too
                        const hasActivity = activityDates.includes(dateString);
                        monthDays.push({ date: i, dateString, hasActivity });
                    }
                    
                    // Calculate active days this month
                    const activeDaysThisMonth = monthDays.filter(d => d.date && d.hasActivity).length;
                    const percentActive = Math.round((activeDaysThisMonth / daysInMonth) * 100);
                    
                    return (
                        <>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                            <div className="flex items-center gap-2">
                            <span className="text-xl font-bold text-gray-800">{uniqueDays}</span>
                            <span className="text-sm text-gray-500">days of learning activity</span>
                            </div>
                            <div className="text-xs bg-indigo-50 text-indigo-700 py-1 px-2 rounded font-medium">
                            {activeDaysThisMonth} days active this month ({percentActive}%)
                            </div>
                        </div>
                        
                        {/* Day of week header */}
                        <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                            <div key={i} className="text-xs text-gray-400 font-medium">{day}</div>
                            ))}
                        </div>
                        
                            {/* Month days grid */}
                        <div className="grid grid-cols-7 gap-1.5">
                            {monthDays.map((day, i) => (
                            <div 
                                key={i} 
                                className={`h-8 rounded-sm flex items-center justify-center ${
                                !day.date 
                                    ? 'bg-transparent' 
                                    : day.hasActivity 
                                    ? 'bg-green-500 text-white ring-2 ring-green-500' 
                                    : 'bg-gray-100 text-gray-500'
                                }`}
                                title={day.date 
                                ? `${new Date(day.dateString).toLocaleDateString()}: ${day.hasActivity ? 'Active' : 'No activity'}`
                                : ''
                                }
                            >
                                {day.date ? (
                                <span className="text-xs">{day.date}</span>
                                ) : null}
                            </div>
                            ))}
                        </div>
                        
                        {/* Activity stats */}
                        <div className="mt-4 pt-3 border-t">
                            <div className="text-sm text-gray-600">
                            {percentActive >= 50 ? (
                                <span className="font-medium text-indigo-600">Great learning month!</span>
                            ) : activeDaysThisMonth > 0 ? (
                                <span className="font-medium text-amber-600">Keep building your learning habit!</span>
                            ) : (
                                <span className="font-medium text-gray-600">Start your learning journey!</span>
                            )}
                            
                            </div>
                        </div>
                        </>
                    );
                    })()}
                </>
                )}
            </div>




            {/* Topics  */}
                <div className="mt-6 bg-white rounded-lg border border-gray-200 shadow-sm p-5 md:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-1.5 bg-teal-100 rounded-full">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                </svg>
                            </div>
                            <h3 className="font-medium">Topics You&apos;re Learning</h3>
                        </div>
                        
                        {collections && collections.length > 6 && (
                            <button 
                                onClick={() => setTopicsExpanded(!topicsExpanded)}
                                className="text-xs text-blue-500 hover:text-blue-800 font-medium flex items-center gap-1"
                            >
                                {topicsExpanded ? 'Show less' : 'Show more'}
                                <svg 
                                    xmlns="http://www.w3.org/2000/svg" 
                                    className={`h-3 w-3 transition-transform ${topicsExpanded ? 'rotate-180' : ''}`} 
                                    viewBox="0 0 20 20" 
                                    fill="currentColor"
                                >
                                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                        )}
                    </div>
                    
                    <div className="flex flex-wrap gap-2 mb-3">
                        {collections && collections.length > 0 ? (
                            (topicsExpanded ? collections : collections.slice(0, 6)).map((collection, index) => {
                                // Cycle through different color styles
                                const colorStyles = [
                                    { bg: "bg-teal-50", text: "text-teal-700" },
                                    { bg: "bg-blue-50", text: "text-blue-700" },
                                    { bg: "bg-amber-50", text: "text-amber-700" },
                                    { bg: "bg-purple-50", text: "text-purple-700" },
                                    { bg: "bg-green-50", text: "text-green-700" },
                                    { bg: "bg-indigo-50", text: "text-indigo-700" }
                                ];
                                
                                const colorIndex = index % colorStyles.length;
                                const { bg, text } = colorStyles[colorIndex];
                                
                                return (
                                    <span 
                                        key={collection.id} 
                                        className={`px-3 py-1 ${bg} ${text} text-xs font-medium rounded-full cursor-pointer hover:opacity-90 transition-opacity`}
                                        onClick={() => router.push(`/dashboard/${collection.id}`)}
                                    >
                                        {collection.title} ({collection.videocount} {collection.videocount === 1 ? 'video' : 'videos'})
                                    </span>
                                );
                            })
                        ) : (
                            <p className="text-gray-500 text-sm italic">No videos in your collections yet</p>
                        )}
                    </div>
                    
                    {!topicsExpanded && collections && collections.length > 6 && (
                        <div className="text-xs text-gray-500 mt-1">
                            +{collections.length - 6} more collections
                        </div>
                    )}
                </div>

            </div>
            
                {/* Current Learning Goal */}
                <LearningGoal />
        </div>
      
      
      
      {/* All Collections with filtering */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-medium text-gray-800">All Collections</h2>
            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
              {filteredcollections.length || 0}
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Working Sort options */}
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
            
            {/* Working View options */}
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
        
        {/* Pass filtered collections and view type to collectionList */}
        <div className="animate-fade-in">
          {hasEmptySearchResults ? (
            <div className="py-10 px-4 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No matching collections found</h3>
              <p className="text-gray-500 mb-6">
                No collections match your search term &ldquo;<span className="font-medium">{searchTerm}</span>&rdquo;.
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
            <CollectionList
              collections={filteredcollections} 
              viewType={viewType as 'grid' | 'list'}
              isLoading={collectionsLoading}
            />
          )}
        </div>
      </div>
      
      {subscription.toLowerCase() === 'free' && collectionCount >= 1 &&
        <div className="mt-12">
          <UpgradeBanner type="collection" limit={1}/>
        </div>
      }
      
    </div>
  );
}