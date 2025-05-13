import { GraduationCap } from 'lucide-react';

interface QuizResultsProps {
  quizStats: {
    average: number;
    completed: number;
  };
  totalVideos: number;
}

export const QuizResults = ({ quizStats, totalVideos }: QuizResultsProps) => {
  return (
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
            {quizStats.completed}
          </div>
          <div className="text-xs text-gray-500">Quizzes Completed</div>
          <div className="text-[10px] text-gray-400 mt-1">
            Out of {totalVideos} videos
          </div>
        </div>
      </div>
    </div>
  );
};