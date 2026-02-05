'use client'
import { useState } from 'react';
import { PieChart, Pie, Sector, Cell, ResponsiveContainer } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { fetchMonthlyLearningHours } from '../apiCalls';
import { CardLoading } from '@/app/components/CardLoading';
import { PieSectorDataItem } from 'recharts/types/polar/Pie';
import { Hourglass, X } from 'lucide-react';

// Dynamic color palette for collections
const collectionColors = [
  '#60A5FA', // Blue
  '#10B981', // Green
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EF4444', // Red
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
];

// Helper function to truncate long names
const truncateName = (name: string, maxLength: number): string => {
  if (name.length <= maxLength) return name;
  return name.substring(0, maxLength - 1).trim() + '…';
};

// Custom label rendering for all segments (light labels by default)
// This renders for all segments EXCEPT the active (hovered) one
const renderLabel = ({
  cx,
  cy,
  midAngle,
  outerRadius,
  fill,
  payload,
  percent,
  value,
// eslint-disable-next-line @typescript-eslint/no-explicit-any
}: any) => {
  const RADIAN = Math.PI / 180;
  const sin = Math.sin(-RADIAN * (midAngle ?? 1));
  const cos = Math.cos(-RADIAN * (midAngle ?? 1));
  const sx = (cx ?? 0) + ((outerRadius ?? 0) + 10) * cos;
  const sy = (cy ?? 0) + ((outerRadius ?? 0) + 10) * sin;
  const mx = (cx ?? 0) + ((outerRadius ?? 0) + 30) * cos;
  const my = (cy ?? 0) + ((outerRadius ?? 0) + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      {/* Line connecting to label - lighter */}
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" opacity={0.3} />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" opacity={0.3} />
      {/* Collection name and hours - lighter colors */}
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        textAnchor={textAnchor}
        fill="#999"
        className="text-sm font-normal"
        opacity={0.5}
      >
        {truncateName(payload.name, 12)}
      </text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        dy={18}
        textAnchor={textAnchor}
        fill="#BBB"
        className="text-sm font-medium"
        opacity={0.5}
      >
        {`${value?.toFixed(1)}h`}
      </text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        dy={36}
        textAnchor={textAnchor}
        fill="#CCC"
        className="text-xs"
        opacity={0.4}
      >
        {`${((percent ?? 0) * 100).toFixed(1)}%`}
      </text>
    </g>
  );
};

// Custom render function for active (hovered) pie segment - darker labels
const renderActiveShape = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  fill,
  payload,
  percent,
  value,
}: PieSectorDataItem) => {
  const RADIAN = Math.PI / 180;
  const sin = Math.sin(-RADIAN * (midAngle ?? 1));
  const cos = Math.cos(-RADIAN * (midAngle ?? 1));
  const sx = (cx ?? 0) + ((outerRadius ?? 0) + 10) * cos;
  const sy = (cy ?? 0) + ((outerRadius ?? 0) + 10) * sin;
  const mx = (cx ?? 0) + ((outerRadius ?? 0) + 30) * cos;
  const my = (cy ?? 0) + ((outerRadius ?? 0) + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      {/* Main sector */}
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        cursor="pointer"
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      {/* Outer ring for active segment */}
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={(outerRadius ?? 0) + 6}
        outerRadius={(outerRadius ?? 0) + 10}
        fill={fill}
      />
      {/* Line connecting to label - darker and thicker */}
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" strokeWidth={2} />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      {/* Collection name and hours - darker, more readable */}
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        textAnchor={textAnchor}
        fill="#1F2937"
        className="text-sm font-normal"
      >
        {truncateName(payload.name, 12)}
      </text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        dy={18}
        textAnchor={textAnchor}
        fill="#374151"
        className="text-sm font-medium"
      >
        {`${value?.toFixed(1)}h`}
      </text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        dy={36}
        textAnchor={textAnchor}
        fill="#6B7280"
        className="text-xs"
      >
        {`${((percent ?? 0) * 100).toFixed(1)}%`}
      </text>
    </g>
  );
};



export default function LearningHoursCard() {
  const { getToken } = useAuth();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedSegment, setSelectedSegment] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['monthlyLearningHours'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchMonthlyLearningHours(token);
    },
  });

  if (isLoading) {
    return <CardLoading variant="shimmer" animated lines={6} className="h-[24rem] md:h-[27rem]" />;
  }

  const hasData = data && data.collections.length > 0;

  // Assign colors to collections
  const chartData = hasData
    ? data.collections.map((item, index) => ({
        ...item,
        name: item.collectionName,
        value: item.hours,
        color: collectionColors[index % collectionColors.length],
      }))
    : [];

  // Empty state with empty pie chart
  if (!hasData) {
    return (
      <div className="background rounded-2xl 2xl:p-6">
        <h3 className="text-lg font-semibold text-gray-900">
          Learning Hours This Month
        </h3>
        <div className="flex items-center justify-center">
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={[{ name: 'Empty', value: 1 }]}
                cx="50%"
                cy="50%"
                innerRadius="45%"
                outerRadius="70%"
                dataKey="value"
                stroke="none"
              >
                <Cell fill="#e5e5e5" />
              </Pie>
              {/* Center text for empty state */}
              <text
                x="50%"
                y="50%"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                <tspan
                  x="50%"
                  dy="-0.5em"
                  className="text-2xl font-bold"
                  fill="#9CA3AF"
                >
                  0h
                </tspan>
                <tspan
                  x="50%"
                  dy="2em"
                  className="text-xs"
                  fill="#9CA3AF"
                >
                  No activity yet
                </tspan>
              </text>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <p className="text-center text-sm text-gray-500 -mt-4">
          Start watching videos to track your learning progress
        </p>
      </div>
    );
  }

  return (
    <div className="background rounded-2xl 2xl:p-6 relative">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          Learning Hours This Month
        </h3>
        <div className="text-gray-700 ">
          <Hourglass className="w-6 h-6" />
        </div>
      </div>

      <div className="flex items-center justify-center">
        {/* Custom Active Shape Pie Chart */}
        <ResponsiveContainer width="100%" height={400}>
          <PieChart
            margin={{
              top: 50,
              right: 120,
              bottom: 50,
              left: 120,
            }}
          >
            <Pie
              activeShape={renderActiveShape}
              label={renderLabel}
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="80%"
              dataKey="value"
              labelLine={false}
              onClick={(data) => setSelectedSegment(data)}
              style={{ cursor: 'pointer' }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            {/* Center label showing total hours */}
            <text
              x="50%"
              y="50%"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              <tspan
                x="50%"
                dy="-0.2em"
                className="text-3xl font-bold"
                fill="#374151"
              >
                {data.totalHours.toFixed(1)}h
              </tspan>
              <tspan
                x="50%"
                dy="1.8em"
                className="text-sm"
                fill="#6B7280"
              >
                Total Hours
              </tspan>
            </text>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Collection Info Tooltip */}
      {selectedSegment && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setSelectedSegment(null)} 
          />
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-[#fbf6ec] border border-gray-200 rounded-2xl shadow-lg min-w-[280px] max-w-[320px] z-20">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Collection Details</p>
              <button
                onClick={() => setSelectedSegment(null)}
                className="p-1 rounded-full hover:bg-gray-200/50 transition-colors"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            
            {/* Content */}
            <div className="p-4 space-y-3">
              {/* Color indicator and name */}
              <div className="flex items-center gap-3">
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0 "
                  style={{ backgroundColor: selectedSegment.color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 break-words">
                    {selectedSegment.name}
                  </p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className=" rounded-xl p-3 border border-gray-200">
                  <p className="text-xs text-gray-500 mb-1">Learning Time</p>
                  <p className="text-md font-bold text-gray-900">
                    {selectedSegment.value?.toFixed(1)}h
                  </p>
                </div>
                <div className=" rounded-xl p-3 border border-gray-200">
                  <p className="text-xs text-gray-500 mb-1">Percentage</p>
                  <p className="text-md font-bold text-gray-900">
                    {((selectedSegment.percent ?? 0) * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
