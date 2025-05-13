'use client'
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection } from "@/lib/apicalls";

interface TopicsProps {
  collections: collection[] | undefined;
}

export const Topics = ({ collections }: TopicsProps) => {
  const [topicsExpanded, setTopicsExpanded] = useState(false);
  const router = useRouter();
  
  // Determine if we have collections and if there are more than 8
  const hasCollections = collections && collections.length > 0;
  const hasMoreThanLimit = collections && collections.length > 8;
  
  return (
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
        
        {hasMoreThanLimit && (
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
        {hasCollections ? (
          (topicsExpanded ? collections : collections.slice(0, 8)).map((collection, index) => {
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
                {collection.title.length > 35 ? 
                `${collection.title.slice(0, 25)}...${collection.title.slice(-5)}`
                : collection.title} 
                ({collection.videocount} 
                {collection.videocount === 1 ? 'video' : 'videos'})
              </span>
            );
          })
        ) : (
          <p className="text-gray-500 text-sm italic">No videos in your collections yet</p>
        )}
      </div>
      
      {!topicsExpanded && hasMoreThanLimit && (
        <div className="text-xs text-gray-500 mt-1">
          +{collections!.length - 8} more collections 
        </div>
      )}
    </div>
  );
};