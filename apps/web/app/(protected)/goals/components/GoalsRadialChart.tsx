'use client'

import { useMemo } from 'react';
import { RadialBarChart, RadialBar, Tooltip, ResponsiveContainer, PolarAngleAxis } from 'recharts';
import { Goal, GoalProgressData } from '../types';

interface GoalsRadialChartProps {
  goals: Goal[];
}

// Helper function to truncate text
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

const MIN_BARS = 10;
const EMPTY_BAR_COLOR = '#E5E7EB'; // gray-200

// Transform goals data for the chart - pads to 10 bars only if goals < 10
function transformGoalsForChart(goals: Goal[]): (GoalProgressData & { isEmpty?: boolean })[] {
  const goalData = goals.map((goal) => ({
    name: truncateText(goal.title, 60),
    progress: goal.completed ? 100 : goal.progressPercentage,
    fill: goal.color,
    totalVideos: goal.totalVideos,
    completedVideos: goal.completedVideos,
    goalId: goal.id,
    isEmpty: false,
  }));

  // Only pad with empty gray bars if we have fewer than 10 goals
  if (goalData.length < MIN_BARS) {
    const emptyBarsCount = MIN_BARS - goalData.length;
    for (let i = 0; i < emptyBarsCount; i++) {
      goalData.push({
        name: '',
        progress: 0,
        fill: EMPTY_BAR_COLOR,
        totalVideos: 0,
        completedVideos: 0,
        goalId: `empty-${i}`,
        isEmpty: true,
      });
    }
  }

  return goalData;
}

export default function GoalsRadialChart({ goals }: GoalsRadialChartProps) {
  const chartData = useMemo(() => transformGoalsForChart(goals), [goals]);

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-2xl">
        <div className="p-4 sm:p-6">
          <ResponsiveContainer width="100%" height={320}>
            <RadialBarChart
              cx="50%"
              cy="50%"
              innerRadius="15%"
              outerRadius="85%"
              data={chartData}
              startAngle={90}
              endAngle={-270}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
              <RadialBar
                background
                dataKey="progress"
                barSize={12}
                cornerRadius={5}
                label={false}
                isAnimationActive={true}
                animationBegin={0}
                animationDuration={800}
                animationEasing="linear"
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;

                  const data = payload[0].payload as GoalProgressData & { isEmpty?: boolean };

                  // Don't show tooltip for empty bars
                  if (data.isEmpty) return null;

                  return (
                    <div className="bg-gray-800 p-3 border-none rounded-lg shadow-lg">
                      <p className="font-medium text-white text-xs mb-1">
                        {data.name}
                      </p>
                      <p className="text-xs text-gray-300">
                        {data.completedVideos}/{data.totalVideos} videos completed
                      </p>
                      <p className="text-xs text-green-400 font-medium mt-1">
                        {data.progress}% complete
                      </p>
                    </div>
                  );
                }}
              />
            </RadialBarChart>
          </ResponsiveContainer>

          {/* Legend - only show real goals */}
          <div className="mt-4 max-h-32 overflow-y-auto">
            <div className="grid grid-cols-1 gap-2">
              {chartData
                .filter((item) => !item.isEmpty)
                .map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: item.fill }}
                      />
                      <span className="text-gray-700 font-medium truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-gray-600 font-semibold ml-2 flex-shrink-0">
                      {item.progress}%
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
