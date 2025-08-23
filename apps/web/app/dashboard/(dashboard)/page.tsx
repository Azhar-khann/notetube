'use client'
import { BookOpen, Target, PlayCircle, Clock, Trophy, TrendingUp, Brain, Focus, Play } from "lucide-react";
import { fetchUser, fetchCollections, fetchLearningActivity } from '@/lib/apicalls';
import { useQuery } from "@tanstack/react-query";
import DashboardLoading from "@/app/components/DashboardLoading";
import { useUser } from '@clerk/nextjs';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, ResponsiveContainer } from 'recharts';

// Stats Card Component
function StatsCard({ title, value, icon: Icon, color = "blue" }: {
  title: string;
  value: string | number;
  icon: any;
  color?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 rounded-xl bg-gray-50">
          <Icon className="w-6 h-6 text-gray-800" />
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{title}</div>
        </div>
      </div>
    </div>
  );
}

// Start Learning Card (Similar to AFAIK)
function StartLearningCard() {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-md">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <span className="text-blue-600 text-lg">🎯</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">React Advanced Patterns</h3>
            <p className="text-sm text-gray-500">44 videos, 1 learned</p>
          </div>
        </div>
        <div className="bg-green-100 rounded-full px-3 py-1">
          <span className="text-green-700 text-sm font-medium">1</span>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">1 video per day</span>
          <button className="text-sm text-blue-600 hover:text-blue-700">Edit ✏️</button>
        </div>
        <p className="text-sm text-gray-500">Complete on October 3, 2025</p>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
            <span className="text-green-600 text-xs">+</span>
          </div>
          <span className="text-sm font-medium text-gray-900">Today's lesson</span>
        </div>
        <p className="text-sm text-gray-600 mb-2">0 of 1 learned</p>
        <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div className="bg-green-500 h-2 rounded-full" style={{ width: '0%' }}></div>
        </div>
        
        <div className="flex items-center gap-2 mb-4">
          <span className="text-blue-500 text-sm">📚</span>
          <span className="text-sm text-gray-700">Understanding React Hooks</span>
        </div>
      </div>

      <button className="w-[40%] bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 px-4 rounded-full transition-colors duration-200 flex items-center justify-center gap-2 mx-auto">
        <Play className="w-5 h-5"  fill="white"/>
        Start Learning
      </button>

      <div className="mt-4 flex items-center justify-center">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="rounded" defaultChecked />
          <span className="text-sm text-gray-600">Get daily email reminder</span>
        </label>
      </div>
    </div>
  );
}

interface KnowledgeItem {
  name: string;
  value: number;
  color: string;
}

interface KnowledgeStructureCardProps {
  data?: KnowledgeItem[];
}

const defaultData: KnowledgeItem[] = [
  { name: 'Mathematics', value: 0, color: '#3B82F6' },
  { name: 'Science', value: 33, color: '#60A5FA' },
  { name: 'Medical Science', value: 33, color: '#10B981' },
  { name: 'Social Science', value: 0, color: '#F43F5E' },
  { name: 'Humanities', value: 34, color: '#F97316' },
  { name: 'Computer Science', value: 0, color: '#8B5CF6' }
];

const KnowledgeStructureCard: React.FC<KnowledgeStructureCardProps> = ({ 
  data = defaultData 
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-md">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">Knowledge structure</h3>
      
      <div className="flex items-center justify-evenly space-y-6">
        {/* Pie Chart - Made bigger and centered */}
        <div className="w-64 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.filter(item => item.value > 0)}
                cx="50%"
                cy="50%"
                innerRadius={0}
                outerRadius={110}
                paddingAngle={2}
                dataKey="value"
              >
                {data.filter(item => item.value > 0).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend - Centered below chart */}
        <div className=" max-w-sm space-y-3">
          {data.map((item, index) => (
            <div key={index} className="flex items-center gap-10">
              <div className="flex items-center space-x-3">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: item.color }}
                ></div>
                <span className="text-sm text-gray-600 min-w-32">{item.name}</span>
              </div>
              <span className="text-sm font-bold text-gray-800">{item.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Learning Activity Card Component
interface BrickData {
  day: string;
  bricks: number;
}

interface LearningActivityCardProps {
  data?: BrickData[];
  title?: string;
}

const defaultData2: BrickData[] = [
  { day: 'Mon', bricks: 2 },
  { day: 'Tue', bricks: 3 },
  { day: 'Wed', bricks: 2 },
  { day: 'Thu', bricks: 4 },
  { day: 'Fri', bricks: 6 },
  { day: 'Sat', bricks: 4 },
  { day: 'Sun', bricks: 1 }
];

interface CustomDotProps {
  cx?: number;
  cy?: number;
}

const CustomDot: React.FC<CustomDotProps> = ({ cx, cy }) => {
  if (cx === undefined || cy === undefined) return null;
  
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

const LearningActivityCard: React.FC<LearningActivityCardProps> = ({ 
  data = defaultData2,
  title = "Videos learned this week"
}) => {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-md">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">{title}</h3>
      
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 20,
            }}
          >
            <XAxis 
              dataKey="day" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6B7280' }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6B7280' }}
              domain={[0, 'dataMax + 1']}
            />
            <Line
              type="monotone"
              dataKey="bricks"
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
};


// Recommended Videos Card
function RecommendedVideosCard() {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-orange-50 rounded-xl">
          <Brain className="w-5 h-5 text-orange-700" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900">Recommended by AI</h3>
      </div>
      
      <div className="space-y-3">
        {/* Recommendation 1 */}
        <div className="p-4 bg-[#fbfaf9] rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-blue-600 text-xs">▶</span>
            </div>
            <div className="flex-1 ">
              <h4 className="font-semibold text-gray-900 mb-1 text-sm">Advanced React Performance</h4>
              <p className="text-xs text-gray-700 mb-2">
                Based on your React learning progress
              </p>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span>12 min</span>
                <span>•</span>
                <span>★ 4.8</span>
                <span>•</span>
                <span>85% match</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recommendation 2 */}
        <div className="p-4 bg-[#fbfaf9] rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-teal-600 text-xs">▶</span>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 mb-1 text-sm">TypeScript Best Practices</h4>
              <p className="text-xs text-gray-700 mb-2">
                Fills gaps in your JavaScript knowledge
              </p>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span>18 min</span>
                <span>•</span>
                <span>★ 4.9</span>
                <span>•</span>
                <span>78% match</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recommendation 3 */}
        <div className="p-4 bg-[#fbfaf9] rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-orange-600 text-xs">▶</span>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 mb-1 text-sm">Node.js API Development</h4>
              <p className="text-xs text-gray-700 mb-2">
                Next step in your full-stack journey
              </p>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span>25 min</span>
                <span>•</span>
                <span>★ 4.7</span>
                <span>•</span>
                <span>72% match</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      
    </div>
  );
}



export default function Dashboard() {
  const { user: currentUser } = useUser();

  // Fetch user data
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
  });

  // Fetch learning activity data
  const { data: learningActivity, isLoading: learningActivityLoading } = useQuery({
    queryKey: ['learning-activity'],
    queryFn: fetchLearningActivity,
  });

  /* if (userLoading || !user) return <DashboardLoading /> */

  return (
    <div className="min-h-screen " style={{ fontFamily: 'Avenir, Helvetica, sans-serif' }}>
      <div className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{color: 'rgb(91 91 91)'}}>Learning Dashboard</h1>
          <p className="text-gray-600">Track your progress and continue your learning journey</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
          <StatsCard
            title="Collections"
            value={user?.collectionCount || 0}
            icon={BookOpen}
          />
          <StatsCard
            title="Total Videos"
            value={user?.videoCount || 0}
            icon={PlayCircle}
          />
          <StatsCard
            title="Completed"
            value={user?.completedVideos || 0}
            icon={Trophy}
          />
          <StatsCard
            title="Learning Hours"
            value={`${user?.learningHours || 0}h`}
            icon={Clock}
          />
          <StatsCard
            title="Goals Created"
            value={user?.goalsCreated || 0}
            icon={Target}
          />
          <StatsCard
            title="Goals Achieved"
            value={user?.goalsAchieved || 0}
            icon={Trophy}
          />
        </div>

        {/* Row 1: Start Learning + Learning Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <StartLearningCard />
          <LearningActivityCard 
          />
        </div>

        {/* Row 2: Knowledge Structure + Current Focus + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <KnowledgeStructureCard />
          <RecommendedVideosCard />
          
          {/* Recent Activity */}
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-md font-medium">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-[#fbfaf9] rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-700">Completed "React Hooks Deep Dive"</span>
                <span className="text-xs text-gray-500 ml-auto">2h ago</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-[#fbfaf9] rounded-lg">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-700">Added new collection "TypeScript Mastery"</span>
                <span className="text-xs text-gray-500 ml-auto">1d ago</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-[#fbfaf9] rounded-lg">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span className="text-sm text-gray-700">Achieved goal "Complete 10 videos this week"</span>
                <span className="text-xs text-gray-500 ml-auto">2d ago</span> 
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}