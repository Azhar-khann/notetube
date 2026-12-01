"use client";

import {
  Play,
  BookOpen,
  Brain,
  Target,
  CheckCircle2,
  Clock,
  PlayCircle,
  Home,
  Plus,
  Award,
  Star,
  Bell,
  User,
  LogOut,
  Book,
  ExternalLink,
  ListVideo,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { COLORS } from "./constants";

// Dashboard Preview
export function DashboardPreview() {
  const weeklyData = [
    { day: "Mon", videos: 1 },
    { day: "Tue", videos: 3 },
    { day: "Wed", videos: 1 },
    { day: "Thu", videos: 3 },
    { day: "Fri", videos: 2 },
    { day: "Sat", videos: 2 },
    { day: "Sun", videos: 0 },
  ];

  const knowledgeData = [
    { name: "Mathematics", value: 15, color: "#3b82f6" },
    { name: "Science", value: 10, color: "#eab308" },
    { name: "Humanities", value: 20, color: "#F97316" },
    { name: "Social Science", value: 0, color: "#8B5CF6" },
  ];

  return (
    <div className="rounded-xl border border-stone-200 shadow-sm overflow-hidden">
      {/* Browser Chrome */}
      <div className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 border-b border-stone-200">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500" />
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-yellow-500" />
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500" />
        </div>
        <div className="flex-1 flex justify-center">
          <div className="px-2 sm:px-3 py-1 rounded text-[10px] sm:text-xs text-stone-500 border border-stone-200 truncate max-w-[180px] sm:max-w-none">
            app.notetube.io/dashboard
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar - Hidden on mobile/tablet */}
        <div className="w-52 border-stone-200 p-6 hidden lg:block bg-[#f9f5ed]">
          <div className="flex items-center mb-6">
            <span className="text-lg font-bold text-stone-800">Note</span>
            <span className="text-lg font-bold text-amber-600">tube.</span>
          </div>

          <div className="flex flex-col items-center mb-5">
            <div className="w-16 h-16 rounded-full bg-stone-700 flex items-center justify-center text-white font-bold mb-2">
              AK
            </div>
            <span className="text-sm font-medium text-stone-500 mb-1">
              Azhar Khan
            </span>
            <span className="text-xs text-green-800 flex items-center gap-1">
              ✓ 4 day streak
            </span>
          </div>

          <button className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full border text-sm mb-5 text-amber-600 border-amber-600 hover:bg-amber-50 transition-colors">
            <Star className="w-4 h-4" />
            Want to learn?
          </button>

          <div className="mb-3">
            <button className="w-full flex items-center gap-3 px-4 py-2 rounded-full text-sm text-gray-500 hover:bg-[#ffeabc] hover:text-gray-700 transition-colors">
              <Bell className="w-4 h-4" />
              Notifications
            </button>
          </div>

          <hr className="mb-3 border-gray-200" />

          <nav className="space-y-1 mb-3">
            <button className="w-full flex items-center gap-3 bg-[#e9e4d9] text-gray-800 text-sm px-4 py-2 rounded-full">
              <Home className="w-4 h-4" fill="black" strokeWidth={0} />
              My dashboard
            </button>
            <button className="w-full flex items-center gap-3 text-gray-500 text-sm px-4 py-2 rounded-full hover:bg-[#ffeabc] hover:text-gray-700 transition-colors">
              <Book className="w-4 h-4" />
              My Learnings
            </button>
            <button className="w-full flex items-center gap-3 text-gray-500 text-sm px-4 py-2 rounded-full hover:bg-[#ffeabc] hover:text-gray-700 transition-colors">
              <Target className="w-4 h-4" />
              My goals
            </button>
          </nav>

          <hr className="mb-1 border-gray-200" />

          <nav className="space-y-1">
            <button className="w-full flex items-center gap-3 text-gray-500 text-sm px-4 py-2 rounded-full hover:bg-[#ffeabc] hover:text-gray-700 transition-colors">
              <User className="w-4 h-4" />
              Profile
            </button>
            <button className="w-full flex items-center gap-3 text-gray-500 text-sm px-4 py-2 rounded-full hover:bg-[#ffeabc] hover:text-gray-700 transition-colors">
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-3 sm:p-4 md:p-6 overflow-x-hidden">
          {/* Header */}
          <div className="flex items-center gap-2 mb-4 sm:mb-6">
            <div>
              <h2 className="text-base sm:text-lg md:text-xl font-semibold text-stone-700">
                Learning Dashboard
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 hidden sm:block">
                Track your progress and continue your learning journey
              </p>
            </div>
          </div>

          {/* Stats Row */}
          <div className="flex gap-3 sm:gap-4 mb-4 sm:mb-6 overflow-x-auto pb-2 -mx-3 px-3 sm:mx-0 sm:px-0 scrollbar-hide">
            {[
              { icon: BookOpen, value: "5", label: "Collections" },
              { icon: PlayCircle, value: "42", label: "Total Videos" },
              { icon: CheckCircle2, value: "20", label: "Completed" },
              { icon: Clock, value: "8", label: "Learning Hours" },
              { icon: Target, value: "4", label: "Goals Created" },
              { icon: Award, value: "2", label: "Goals Achieved" },
            ].map((stat, i) => (
              <div key={i} className="flex items-center gap-2 sm:gap-3 min-w-fit">
                <stat.icon className="w-4 h-4 sm:w-5 sm:h-5 text-stone-400" />
                <div className="text-center">
                  <div className="text-base sm:text-lg md:text-xl font-semibold text-stone-900">
                    {stat.value}
                  </div>
                  <div className="text-[10px] sm:text-xs text-stone-500 whitespace-nowrap">
                    {stat.label}
                  </div>
                </div>
                {i < 5 && (
                  <div className="w-px h-6 sm:h-8 bg-stone-200 ml-2 sm:ml-4" />
                )}
              </div>
            ))}
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {/* Continue Learning Card */}
            <div className="rounded-xl sm:rounded-2xl border border-stone-200 p-3 sm:p-4 md:p-5">
              <div className="flex items-start gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center bg-[#dbeafe] flex-shrink-0">
                  <span className="text-base sm:text-xl">🎯</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-stone-900 text-sm sm:text-base truncate">
                    Introduction to Machine Learning
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-500">
                    44 videos, 12 completed
                  </p>
                </div>
                <span
                  className="text-sm sm:text-md font-medium flex-shrink-0"
                  style={{ color: COLORS.button }}
                >
                  27%
                </span>
              </div>

              <div className="rounded-lg p-2 sm:p-3 mb-3 sm:mb-4">
                <div className="flex items-center gap-1 text-xs sm:text-sm text-green-600 mb-2">
                  <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>Today&apos;s lesson</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0">
                    <PlayCircle
                      className="w-5 h-5 sm:w-6 sm:h-6 text-stone-500"
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm text-stone-800 truncate">
                      Understanding Backpropagation...
                    </p>
                    <p className="text-[10px] sm:text-xs text-stone-500 mt-0.5">
                      18 of 25 min watched
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1 bg-stone-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full w-[72%] bg-yellow-600/70" />
                      </div>
                      <span className="text-[10px] sm:text-xs text-stone-500">
                        72%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                className="text-white py-2 sm:py-2.5 rounded-3xl mx-auto px-3 sm:px-4 text-xs sm:text-sm font-medium flex items-center justify-center gap-2"
                style={{ backgroundColor: COLORS.button }}
              >
                <Play className="w-3 h-3 sm:w-4 sm:h-4 fill-white" />
                Continue Learning
              </button>
            </div>

            {/* Weekly Chart Card */}
            <div className="rounded-xl sm:rounded-2xl border border-stone-200 p-3 sm:p-4 md:p-5">
              <h3 className="font-semibold text-stone-900 text-sm sm:text-base mb-3 sm:mb-4">
                Videos Completed in the last 7 days
              </h3>
              <div className="h-32 sm:h-40 md:h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#e5e7eb"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 10, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#9ca3af" }}
                      axisLine={false}
                      tickLine={false}
                      domain={[0, 4]}
                      width={20}
                    />
                    <Line
                      type="monotone"
                      dataKey="videos"
                      stroke="#22c55e"
                      strokeWidth={2}
                      dot={{ fill: "#22c55e", strokeWidth: 0, r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Knowledge Structure Card */}
            <div className="rounded-xl sm:rounded-2xl border border-stone-200 p-3 sm:p-4 md:p-5">
              <h3 className="font-semibold text-stone-900 text-sm sm:text-base mb-3 sm:mb-4">
                Knowledge structure
              </h3>
              <div className="flex flex-col sm:flex-row items-center justify-evenly gap-4 sm:gap-6">
                <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={knowledgeData}
                        cx="50%"
                        cy="50%"
                        innerRadius={0}
                        outerRadius="90%"
                        paddingAngle={2}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {knowledgeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#fff",
                          border: "none",
                          borderRadius: "10px",
                          padding: "4px 10px",
                        }}
                        itemStyle={{
                          color: "#374151",
                          fontSize: "12px",
                        }}
                        formatter={(value: number, name: string) => [
                          `${value}%`,
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 sm:space-y-2">
                  {knowledgeData.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-4 sm:gap-8"
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <div
                          className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs sm:text-sm text-stone-600">
                          {item.name}
                        </span>
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-stone-800">
                        {item.value}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* AI Recommendations Card */}
            <div className="rounded-xl sm:rounded-2xl border border-stone-200 p-3 sm:p-4 md:p-5">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <div className="p-1.5 sm:p-2 rounded-xl">
                  <Brain className="w-4 h-4 sm:w-5 sm:h-5 text-orange-700" />
                </div>
                <h3 className="font-semibold text-stone-900 text-sm sm:text-base">
                  Recommended by AI
                </h3>
              </div>
              <div className="space-y-2 sm:space-y-3">
                <div className="p-2 sm:p-3 rounded-lg  transition-colors">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <ListVideo className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 mb-1 flex-wrap">
                        <h4 className="font-semibold text-stone-900 text-xs sm:text-sm flex items-center gap-1 sm:gap-1.5 group/link">
                          <span className="line-clamp-1">
                            System Design Fundamentals
                          </span>
                          <ExternalLink className="w-2.5 h-2.5 sm:w-3 sm:h-3 opacity-0 group-hover/link:opacity-100 transition-opacity hidden sm:block" />
                        </h4>
                        <span className="px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium bg-gray-100 text-gray-600 rounded-full">
                          playlist
                        </span>
                      </div>
                      <p className="text-[10px] sm:text-xs text-stone-700 mb-1.5 sm:mb-2 line-clamp-2">
                        Learn how to design scalable systems with real-world
                        examples
                      </p>
                      <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-stone-500">
                        <span>5h 15m</span>
                        <span>•</span>
                        <span className="text-green-600">78% match</span>
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <button className="p-1.5 sm:px-2 sm:py-2 hover:bg-stone-100 rounded-full transition-colors">
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-600" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}