'use client'

interface QuickStatsProps {
  collectionCount: number;
  videoCount: number;
}

export const QuickStats = ({ collectionCount, videoCount }: QuickStatsProps) => {
  return (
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
          <div className="text-2xl font-bold text-gray-800">{collectionCount}</div>
          <div className="text-sm text-gray-500">Collections</div>
        </div>
        <div className="bg-white bg-opacity-70 p-3 rounded-lg">
          <div className="text-2xl font-bold text-gray-800">{videoCount || 0}</div>
          <div className="text-sm text-gray-500">Total Videos</div>
        </div>
      </div>
    </div>
  );
};