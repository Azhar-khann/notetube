'use client'

interface LearningActivityItem {
  created_at: string;
}
// Helper for date formatting
const formatLocalDate = (date: Date): string => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

interface LearningActivityProps {
  learningActivity: LearningActivityItem[] | undefined;
  isLoading: boolean;
}

export const LearningActivity = ({ learningActivity, isLoading }: LearningActivityProps) => {
  return (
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
      
      {isLoading ? (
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
            // Process learning activity data
            const activityDates = learningActivity?.map(item => {
              const date = new Date(item.created_at);
              return formatLocalDate(date);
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
            
            // Calculate day of week the month starts
            const startDay = firstDayOfMonth.getDay();
            
            // Build days of month array
            const monthDays = [];
            
            // Add empty cells for days before the first day of the month
            for (let i = 0; i < startDay; i++) {
              monthDays.push({ date: null, hasActivity: false });
            }
            
            // Add all days of the month
            for (let i = 1; i <= daysInMonth; i++) {
              const date = new Date(currentYear, currentMonth, i);
              const dateString = formatLocalDate(date);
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
  );
};