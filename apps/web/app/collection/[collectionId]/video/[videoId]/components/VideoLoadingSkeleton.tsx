export default function VideoLoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            <div className="h-8 bg-stone-200 rounded-lg w-3/4 "></div>
            <div className="flex items-center gap-2">
              <div className="h-5 bg-stone-200 rounded-full w-16 "></div>
              <div className="h-5 bg-stone-200 rounded-full w-24 "></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 bg-stone-200 rounded w-full "></div>
              <div className="h-4 bg-stone-200 rounded w-5/6 "></div>
            </div>
          </div>
          <div className="flex flex-col items-center ml-6">
            <div className="h-4 bg-stone-200 rounded w-10 mb-2 "></div>
            <div className="flex flex-col gap-1 w-8">
              <div className="h-2 bg-stone-200 rounded-full "></div>
              <div className="h-2 bg-stone-200 rounded-full "></div>
              <div className="h-2 bg-stone-200 rounded-full "></div>
              <div className="h-2 bg-stone-200 rounded-full "></div>
            </div>
            <div className="h-3 bg-stone-200 rounded w-16 mt-2 "></div>
          </div>
        </div>

        {/* Video Player Skeleton */}
        <div className="aspect-video rounded-xl bg-gray-900 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 border-4 border-gray-700 border-t-gray-500 rounded-full animate-spin mx-auto"></div>
            <div className="text-gray-400 text-sm font-medium">Processing video...</div>
            <div className="text-gray-500 text-xs">This may take a moment</div>
          </div>
        </div>
      </div>

      {/* Tabs Skeleton */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-10 bg-stone-200 rounded-full w-32 "></div>
            <div className="h-10 bg-stone-200 rounded-full w-28 "></div>
          </div>
          <div className="h-10 bg-stone-200 rounded-full w-28 "></div>
        </div>
        <div className="space-y-3 p-4">
          <div className="h-20 bg-stone-200 rounded-lg "></div>
          <div className="h-20 bg-stone-200 rounded-lg "></div>
          <div className="h-20 bg-stone-200 rounded-lg "></div>
        </div>
      </div>
    </div>
  );
}
