'use client'
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@clerk/nextjs';
import { ChevronLeft } from 'lucide-react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import { BookOpen, FileText, PenTool, Brain } from 'lucide-react';
import { IconNotes } from '@tabler/icons-react';
import { fetchCollection, fetchCollectionVideos } from './apiCalls';

const TABS = [
  { id: 'readings', label: 'Readings', icon: FileText },
  { id: 'quiz', label: 'Quiz', icon: Brain },
  { id: 'lesson', label: 'Lesson', icon: BookOpen },
  { id: 'breakdown', label: 'Breakdown', icon: IconNotes },
  { id: 'notes', label: 'Notes', icon: PenTool },
];

interface CollectionWrapperProps {
  children: React.ReactNode;
}

export default function NavigationWrapper({ children }: CollectionWrapperProps) {
  const params = useParams();
  const pathname = usePathname();
  const { getToken } = useAuth();
  const collectionId = params.collectionId as string;
  
  // Check if we're on the collection page (no video)
  const isCollectionPage = pathname === `/collection/${collectionId}`;
  const isLessonRoute = pathname === `/collection/${params.collectionId}/video/${params.videoId}`;
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Fetch collection metadata
  const { data: collection, isLoading: isLoadingCollection } = useQuery({
    queryKey: ['collection', collectionId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchCollection(token, collectionId);
    },
    enabled: !!collectionId,
  });

  // Fetch collection videos only if NOT on collection page
  const { data: videosData, isLoading: isLoadingVideos } = useQuery({
    queryKey: ['collection-videos', collectionId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchCollectionVideos(token, collectionId);
    },
    enabled: !!collectionId && !isCollectionPage,
  });

  const isLoading = isLoadingCollection || (!isCollectionPage && isLoadingVideos);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600">Failed to load collection</p>
        </div>
      </div>
    );
  }

  // If on collection page, show simple back button layout
  if (isCollectionPage) {
    return (
      <div className="w-full min-h-screen">
        <div className="px-4 sm:px-6 py-3 sm:py-4">
          <Link
            href="/learnings"
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-stone-200/75 transition-all"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            Back
          </Link>
        </div>
        {children}
      </div>
    );
  }

  // Otherwise show full sidebar and top bar layout
  if (!videosData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-600">Failed to load videos</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${isLessonRoute ? 'overflow-y-hidden' : 'overflow-y-auto'} h-screen`}>
      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <Sidebar
        collection={collection}
        videos={videosData.videos}
        expanded={sidebarExpanded}
        setExpanded={setSidebarExpanded}
        mobileSidebarOpen={mobileSidebarOpen}
        setMobileSidebarOpen={setMobileSidebarOpen}
      />

      <div className={`transition-all duration-300 ${sidebarExpanded ? 'lg:ml-72' : 'lg:ml-16'}`}>
        <TopBar
          videos={videosData.videos}
          tabs={TABS}
          setMobileSidebarOpen={setMobileSidebarOpen}
          currentVideoProcessed={videosData.videos.find(v => v.id === params.videoId)?.processed ?? true}
        />

        <div className="px-4 sm:px-6 lg:pl-8 py-6 sm:py-8 lg:py-10 space-y-6 sm:space-y-8 lg:space-y-10 ">
          {children}
        </div>
      </div>
    </div>
  );
}