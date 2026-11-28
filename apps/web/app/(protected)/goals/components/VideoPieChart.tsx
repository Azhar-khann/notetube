'use client'

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { VIDEO_PROGRESS_COLORS } from '../types';

interface VideoPieChartProps {
  watchProgress: number;  // in seconds
  duration: number;       // in seconds
  size?: number;          // chart size in pixels
  completed?: boolean;    // if true, show 100% filled chart
}

// Sequential fill colors (blue -> orange -> yellow -> green)
const COLORS = [
  VIDEO_PROGRESS_COLORS.blue,
  VIDEO_PROGRESS_COLORS.orange,
  VIDEO_PROGRESS_COLORS.yellow,
  VIDEO_PROGRESS_COLORS.green,
];

export default function VideoPieChart({
  watchProgress,
  duration,
  size = 40,
  completed = false,
}: VideoPieChartProps) {
  // If completed, show 100%; otherwise calculate from progress
  const percentage = completed ? 100 : (duration > 0 ? (watchProgress / duration) * 100 : 0);

  // Create 4 segments, each representing 25% of the total
  // Fill sequentially: blue first, then orange, then yellow, then green
  const segments = [
    { value: Math.min(percentage, 25), filled: percentage > 0 },
    { value: Math.max(0, Math.min(percentage - 25, 25)), filled: percentage > 25 },
    { value: Math.max(0, Math.min(percentage - 50, 25)), filled: percentage > 50 },
    { value: Math.max(0, Math.min(percentage - 75, 25)), filled: percentage > 75 },
  ];

  // Calculate remaining unfilled portion
  const totalFilled = segments.reduce((sum, s) => sum + s.value, 0);
  const remaining = 100 - totalFilled;

  // Build data array with filled segments and remaining gray
  const data = [
    ...segments.map((seg, idx) => ({
      value: seg.value || 0.001, // Small value to maintain segment visibility
      color: seg.filled && seg.value > 0 ? COLORS[idx] : VIDEO_PROGRESS_COLORS.gray,
      index: idx,
    })),
    { value: remaining > 0 ? remaining : 0.001, color: VIDEO_PROGRESS_COLORS.gray, index: 4 },
  ].filter(d => d.value > 0.001 || d.index < 4); // Keep segments but filter out empty remaining

  // For zero progress, show pie chart with all gray segments
  if (percentage === 0) {
    const emptyData = [
      { value: 25, color: VIDEO_PROGRESS_COLORS.gray },
      { value: 25, color: VIDEO_PROGRESS_COLORS.gray },
      { value: 25, color: VIDEO_PROGRESS_COLORS.gray },
      { value: 25, color: VIDEO_PROGRESS_COLORS.gray },
    ];

    return (
      <div style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={emptyData}
              dataKey="value"
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="100%"
              paddingAngle={3}
              cornerRadius={3}
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              {emptyData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            cx="50%"
            cy="50%"
            innerRadius="55%"
            outerRadius="100%"
            paddingAngle={3}
            cornerRadius={3}
            startAngle={90}
            endAngle={-270}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

// Helper component to show progress percentage text
export function VideoPieChartWithLabel({
  watchProgress,
  duration,
  size = 48,
  completed = false,
}: VideoPieChartProps) {
  const percentage = completed ? 100 : (duration > 0 ? Math.round((watchProgress / duration) * 100) : 0);

  return (
    <div className="flex items-center gap-2">
      <VideoPieChart watchProgress={watchProgress} duration={duration} size={size} completed={completed} />
      <span className="text-xs font-medium text-gray-600">{percentage}%</span>
    </div>
  );
}
