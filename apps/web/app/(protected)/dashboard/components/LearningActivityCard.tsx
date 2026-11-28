'use client'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { fetchWeeklyLearningActivity } from '../apiCalls';
import { WeeklyVideoData } from '../types';
import { CardLoading } from '@/app/components/CardLoading';

interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: WeeklyVideoData & { isToday?: boolean; isFuture?: boolean };
}

const CustomDot: React.FC<CustomDotProps> = ({ cx, cy, payload }) => {
  if (cx === undefined || cy === undefined) return null;
  
  const isToday = payload?.isToday;
  const isFuture = payload?.isFuture;
  
  // Future days - subtle gray dots
  if (isFuture) {
    return (
      <circle 
        cx={cx} 
        cy={cy} 
        r={5} 
        fill="#D1D5DB" 
        stroke="#D1D5DB" 
        strokeWidth={1}
        opacity={0.4}
      />
    );
  }
  
  // Today's dot - smaller yellow
  if (isToday) {
    return (
      <circle 
        cx={cx} 
        cy={cy} 
        r={5} 
        fill="#EAB308" 
        stroke="#EAB308" 
        strokeWidth={2}
      />
    );
  }
  
  // Past days - regular green dots
  return (
    <circle 
      cx={cx} 
      cy={cy} 
      r={4} 
      fill="#10B981" 
      stroke="#10B981" 
      strokeWidth={2}
    />
  );
};

export default function LearningActivityCard() {
  const { getToken } = useAuth();
  
  const { data: weeklyData = [], isLoading } = useQuery<WeeklyVideoData[]>({
    queryKey: ['weeklyLearningActivity'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchWeeklyLearningActivity(token);
    },
  });

  if (isLoading) {
    return <CardLoading variant="shimmer" animated={true} lines={6} className="h-[24rem] md:h-[27rem]" />;
  }

  // Get current day of the week
  const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });

  // All days of the week
  const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Find today's index
  const todayIndex = allDays.indexOf(today);

  // Create complete week data
  const completeWeekData = allDays.map((day, index) => {
    const existingData = weeklyData.find(d => d.day === day);
    const isToday = day === today;
    const isFuture = index > todayIndex;

    if (existingData) {
      return { ...existingData, isToday, isFuture };
    }

    // For future days, set to zero
    return {
      day,
      videosCompleted: isFuture ? 0 : 0,
      isToday,
      isFuture
    };
  });

  return (
    <div className="background p-6 border ">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">Videos Completed this week</h3>
      
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={completeWeekData}
            
            margin={{
              top: 30,
              right: 30,
              left: 10,
              bottom: 20,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="day" 
              axisLine={false}
              tickLine={false}
              tick={({ x, y, payload }) => {
                const dayData = completeWeekData.find(d => d.day === payload.value);
                const isToday = dayData?.isToday;
                const isFuture = dayData?.isFuture;
                return (
                  <g transform={`translate(${x},${y})`}>
                    <text 
                      x={0} 
                      y={0} 
                      dy={16} 
                      textAnchor="middle" 
                      fill={isToday ? '#EAB308' : isFuture ? '#D1D5DB' : '#6c6f75'}
                      fontSize={12}
                      fontWeight={isToday ? 600 : 500}
                    >
                      {payload.value}
                    </text>
                  </g>
                );
              }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6B7280' }}
              domain={[0, 'dataMax + 1']}
              allowDecimals={false}
              fontWeight={500}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#1F2937',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 12px',
              }}
              labelStyle={{ color: '#F9FAFB', fontWeight: '500' }}
              itemStyle={{ color: '#10B981' }}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any, name: any, props: any) => {
                if (props.payload.isFuture) {
                  return ['No data yet', ''];
                }
                return [value, 'Videos Completed'];
              }}
            />
            {/* Single line with custom dots for different states */}
            <Line
              type="monotone"
              dataKey="videosCompleted"
              stroke="#10B981"
              strokeWidth={2}
              dot={<CustomDot />}
              activeDot={{ r: 6, fill: '#10B981' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}