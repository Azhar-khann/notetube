import { Skeleton } from '@/app/external/components/skeleton'

export default function DashboardLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
      {/* Header Section Skeleton */}
      <div className="mb-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Skeleton className="w-12 h-12 rounded-xl" /> 
            <div>
              <Skeleton className="h-8 w-[180px] sm:w-[220px] mb-2" /> 
              <Skeleton className="h-4 w-[140px] sm:w-[180px] hidden sm:block" /> 
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-64 rounded-lg hidden md:block" /> 
            <Skeleton className="h-10 w-[120px] rounded-lg" /> 
          </div>
        </div>
      </div>


          
      {/* Recently Accessed Section Skeleton */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-6 w-[140px]" /> 
          <Skeleton className="h-4 w-[60px]" /> 
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={`recent-${i}`} className="bg-white border border-gray-200 rounded-lg shadow-sm p-5">
              <Skeleton className="h-6 w-4/5 mb-2" /> 
              <Skeleton className="h-4 w-full mb-1" /> 
              <Skeleton className="h-4 w-2/3 mb-3" /> 
              <Skeleton className="h-3 w-[100px] mt-3" /> 
            </div>
          ))}
        </div>
      </div>
      
      {/* Learning Goal Skeleton */}
      <div className="mb-10">
        <div className="bg-gradient-to-br from-gray-50 to-gray-50 rounded-lg border border-gray-100 p-5 animate-fade-in">
          <div className="flex justify-between items-start">
            <div className="space-y-3 flex-1">
              <Skeleton className="h-4 w-[180px]" /> 
              <Skeleton className="h-4 w-[220px]" /> 
              <div className="mt-4">
                <Skeleton className="h-3 w-[100px] mb-1.5" /> 
                <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                  <Skeleton className="h-full w-[65%]" /> 
                </div>
              </div>
              
              <div className="space-y-2 mt-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-5 w-5 rounded-full" /> 
                  <Skeleton className="h-4 w-[200px]" /> 
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-5 w-5 rounded-full" /> 
                  <Skeleton className="h-4 w-[180px]" /> 
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-5 w-5 rounded-full" /> 
                  <Skeleton className="h-4 w-[220px]" /> 
                </div>
              </div>
              
              <div className="flex items-center gap-1 mt-4">
                <Skeleton className="h-4 w-4" /> 
                <Skeleton className="h-4 w-[120px]" /> 
              </div>
            </div>
            
            <div className="flex gap-2">
              <Skeleton className="h-8 w-20 rounded" /> 
              <Skeleton className="h-8 w-8 rounded" /> 
            </div>
          </div>
        </div>
      </div>
  
      
      {/* Collections Header Skeleton */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-[120px]" /> 
            <Skeleton className="h-5 w-[30px] rounded-full" /> 
          </div>
          
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-[100px] rounded-md" /> 
            <Skeleton className="h-9 w-[80px] rounded-md" /> 
          </div>
        </div>
      </div>
      
      {/* collection Grid View Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6,7,8].map((i) => (
          <div key={i} className="w-full">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex flex-col space-y-4">
                <Skeleton className="h-32 w-full rounded-lg" /> 
                <Skeleton className="h-6 w-4/5" /> 
                <Skeleton className="h-4 w-full" /> 
                <Skeleton className="h-4 w-3/4" /> 
                <div className="flex justify-between items-center pt-2">
                  <Skeleton className="h-4 w-[80px]" /> 
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-8 rounded" /> 
                    <Skeleton className="h-8 w-8 rounded" /> 
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      
    </div>
  )
}

export function ListLoading() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
      {[1, 2, 3, 4, 5, 6,7,8].map((i) => (
        <div key={i} className="w-full">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex flex-col space-y-4">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <div className="flex justify-between items-center pt-2">
                <Skeleton className="h-4 w-[80px]" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-8 rounded" />
                  <Skeleton className="h-8 w-8 rounded" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Add a separate loading component for just the Learning Goal section
export function LearningGoalLoading() {
  return (
    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg border border-orange-100 p-5 animate-pulse">
      <div className="flex justify-between items-start">
        <div className="space-y-3 flex-1">
          <Skeleton className="h-6 w-[180px]" />
          <Skeleton className="h-4 w-[220px]" />
          <div className="mt-4">
            <Skeleton className="h-3 w-[100px] mb-1.5" />
            <div className="w-full bg-orange-100 h-2.5 rounded-full overflow-hidden">
              <Skeleton className="h-full w-[65%]" />
            </div>
          </div>
          
          <div className="space-y-2 mt-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            ))}
          </div>
          
          <div className="flex items-center gap-1 mt-4">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-[120px]" />
          </div>
        </div>
        
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20 rounded" />
          <Skeleton className="h-8 w-8 rounded" />
        </div>
      </div>
    </div>
  );
}