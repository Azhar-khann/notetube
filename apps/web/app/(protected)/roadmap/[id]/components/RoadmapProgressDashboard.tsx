'use client'

import { useMemo } from 'react';
import { RadialBarChart, RadialBar, Tooltip, ResponsiveContainer, PolarAngleAxis } from 'recharts';
import { Target } from 'lucide-react';
import { Roadmap, Topic } from '../types';
import { formatDate } from '@/lib/utils';

interface RoadmapProgressDashboardProps {
  roadmap: Roadmap;
}

// Topic colors
const topicColors = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#14B8A6', '#F97316',
  '#0EA5E9', '#EAB308', '#D946EF', '#84CC16',
];

// Helper function to truncate text
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

// Transform topic data for the chart
interface TopicProgressData {
  name: string;
  progress: number;
  fill: string;
  completedResources: number;
  totalResources: number;
  completedAt?: string;
}

function transformTopicProgress(topics: Topic[], colorMap: Map<string, string>): TopicProgressData[] {
  return topics.map((topic, index) => {
    const completed = topic.resources.filter(r => r.completed).length;
    const total = topic.resources.length;
    // If topic is marked as completed, show 100% regardless of individual resources
    const progress = topic.completed 
      ? 100 
      : (total > 0 ? (completed / total) * 100 : 0);

    // Get the latest completion date from completed resources or topic's completedAt
    let completedAt: string | undefined = topic.completedAt;
    if (!completedAt && completed === total && total > 0) {
      const completedResources = topic.resources
        .filter(r => r.completed && r.completedAt)
        .map(r => new Date(r.completedAt!).getTime());

      if (completedResources.length > 0) {
        const latestDate = Math.max(...completedResources);
        completedAt = new Date(latestDate).toISOString();
      }
    }

    // Get color from stable map (based on initial position) or fallback to current index
    const fill = (topic.id && colorMap.has(topic.id))
      ? colorMap.get(topic.id)!
      : topicColors[index % topicColors.length];

    return {
      name: truncateText(topic.name, 50),
      progress: Math.round(progress),
      fill,
      completedResources: completed,
      totalResources: total,
      completedAt,
    };
  });
}

export default function RoadmapProgressDashboard({ roadmap }: RoadmapProgressDashboardProps) {
  // Create stable color mapping based on initial topic order
  const topicColorMap = useMemo(() => {
    const map = new Map<string, string>();
    roadmap.topics.forEach((topic, index) => {
      if (topic.id && !map.has(topic.id)) {
        map.set(topic.id, topicColors[index % topicColors.length]);
      }
    });
    return map;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roadmap.id]); // Only recreate when roadmap changes

  const chartData = useMemo(() => transformTopicProgress(roadmap.topics, topicColorMap), [roadmap.topics, topicColorMap]);

  // Empty state
  if (chartData.length === 0) {
    return (
      <div className="mb-8 sm:mb-10 md:mb-12">
        <div className="flex justify-center">
          <div className="w-full max-w-2xl">
            <div className="p-4 sm:p-6">
              <h4 className="text-base sm:text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-gray-500" />
                Topic Progress
              </h4>
              <div className="text-center py-12 px-4">
                <div className="text-4xl mb-3 opacity-20">🎯</div>
                <p className="text-sm font-medium text-gray-600">No topics yet</p>
                <p className="text-xs text-gray-500 mt-1">
                  Add topics to start tracking progress
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8 sm:mb-10 md:mb-12">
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
                  isAnimationActive={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;

                    const data = payload[0].payload;

                    return (
                      <div className="bg-gray-800 p-3 border-none rounded-lg shadow-lg">
                        <p className="font-medium text-white text-xs mb-1">
                          {data.name}
                        </p>
                        <p className="text-xs text-gray-300">
                          {data.completedResources}/{data.totalResources} resources
                        </p>
                        <p className="text-xs text-green-400 font-medium mt-1">
                          {data.progress}% complete
                        </p>
                        {data.progress === 100 && data.completedAt && (
                          <p className="text-xs text-blue-400 font-medium mt-1">
                            ✓ Completed {formatDate(data.completedAt)}
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
              </RadialBarChart>
            </ResponsiveContainer>

            {/* Custom Legend */}
            <div className="mt-4 max-h-32 overflow-y-auto">
              <div className="grid grid-cols-1 gap-2">
                {chartData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: item.fill }}
                      />
                      <span className="text-gray-700 font-medium">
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
    </div>
  );
}
