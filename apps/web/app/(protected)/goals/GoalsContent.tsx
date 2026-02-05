'use client'

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { Target, CirclePlus } from 'lucide-react';
import GoalsRadialChart from './components/GoalsRadialChart';
import GoalCard from './components/GoalCard';
import AddGoal from './components/AddGoal';
import ExpandedGoal from './components/ExpandedGoal';
import EmptyGoalsState from './components/EmptyGoalsState';
import { Goal } from './types';
import { fetchGoals } from './apiCalls';

interface GoalsContentProps {
  initialGoals: Goal[];
}

export default function GoalsContent({ initialGoals }: GoalsContentProps) {
  const { getToken } = useAuth();

  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false);

  // Fetch goals from API with initial data
  const {
    data: goals = [],
    error,
  } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchGoals(token);
    },
    initialData: initialGoals.length > 0 ? initialGoals : undefined,
    staleTime: 1000 * 60 * 5,
  });

  // Get the expanded goal object
  const expandedGoal = useMemo(
    () => goals.find((g) => g.id === expandedGoalId),
    [goals, expandedGoalId]
  );

  const handleExpandGoal = (goalId: string) => {
    setExpandedGoalId(goalId);
  };

  const handleCloseExpanded = () => {
    setExpandedGoalId(null);
  };

  

  // Error state
  if (error) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="text-center">
          <Target className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">Failed to load goals</h3>
          <p className="text-gray-500">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Radial Chart - Top Center - Always show */}
      <div className="mb-10">
        <GoalsRadialChart goals={goals} />
      </div>

      {goals.length > 0 && (
        <>
          {/* Section Header - Your Goals */}
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <button
              onClick={() => setIsAddGoalOpen(true)}
              className="flex items-center gap-1 px-4 py-2 mb-6 button-color text-white rounded-full text-sm font-medium hover:bg-orange-700 transition-colors mx-auto"
            >
              <CirclePlus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Goal</span>
            </button>
            <p className="text-gray-500 text-sm max-w-[34rem] mx-auto sm:text-base mb-6">
              Link videos from your library to goals and track your progress automatically.
            </p>
            <div className="w-16 sm:w-20 md:w-24 mt-2 sm:mt-3 h-0.5 sm:h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full mb-6"></div>
          
          </div>

          {/* Goals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onExpand={() => handleExpandGoal(goal.id)}
              />
            ))}
          </div>
        </>
      )}

      {/* Empty State */}
      {goals.length === 0 && (
        <EmptyGoalsState onCreateGoal={() => setIsAddGoalOpen(true)} />
      )}

      {/* Add Goal Modal */}
      {isAddGoalOpen && (
        <AddGoal onClose={() => setIsAddGoalOpen(false)} />
      )}

      {/* Expanded Goal Modal */}
      {expandedGoal && (
        <ExpandedGoal
          goal={expandedGoal}
          onClose={handleCloseExpanded}
        />
      )}
    </>
  );
}
