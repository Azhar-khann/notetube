'use client'
import { useRouter } from 'next/navigation';
import { collection } from "@/lib/apicalls";

interface PinnedCollectionProps {
  collections: collection[] | undefined;
}

export const PinnedCollection = ({ collections }: PinnedCollectionProps) => {
  const router = useRouter();
  
  const pinnedCollection = collections?.find(collection => collection.pinned);
  const hasPinnedCollection = collections?.some(collection => collection.pinned) || false;
  
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
          <h3 className="font-medium">Pinned Collection</h3>
        </div>
      </div>
      
      {hasPinnedCollection ? (
        <div 
          className="cursor-pointer hover:bg-gray-50 p-3 rounded-md transition-colors border border-gray-100"
          onClick={() => {
            if (pinnedCollection) {
              router.push(`/dashboard/${pinnedCollection.id}`);
            }
          }}
        >
          {pinnedCollection && (
            <>
              <h4 className="font-medium truncate">{pinnedCollection.title}</h4>
              
              {pinnedCollection.description && (
                <div className="text-xs text-gray-600 mt-1 line-clamp-2 overflow-hidden">
                  {pinnedCollection.description}
                </div>
              )}
              
              <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Created {new Date(pinnedCollection.created_at).toLocaleDateString()}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="text-center text-gray-400 text-sm py-4">
          Pin a collection for quick access
        </div>
      )}
    </div>
  );
};