"use client";

import { ListChecks, BarChart3, ChevronDown, Check } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, CartesianGrid, Tooltip } from "recharts";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function QuizSection() {
  const topicsData = [
    { name: "Network Basics", fullName: "Network Basics", questions: 4, color: "#3b82f6" },
    { name: "IP Addresses", fullName: "IP Addresses", questions: 3, color: "#22c55e" },
    { name: "DNS System", fullName: "DNS System", questions: 2, color: "#f59e0b" },
    { name: "HTTP/HTTPS", fullName: "HTTP/HTTPS Protocols", questions: 3, color: "#ef4444" },
    { name: "Data Packets", fullName: "Data Packets", questions: 2, color: "#8b5cf6" },
    { name: "Security", fullName: "Internet Security", questions: 1, color: "#ec4899" },
  ];

  const quizTopics = [
    { name: "Network Basics", color: "#3b82f6", answered: "0/4", questions: 4 },
    { name: "IP Addresses & Routing", color: "#22c55e", answered: "0/3", questions: 3 },
    { name: "DNS System", color: "#f59e0b", answered: "0/2", questions: 2 },
    { name: "HTTP/HTTPS Protocols", color: "#ef4444", answered: "0/3", questions: 3 },
    { name: "Data Packets", color: "#8b5cf6", answered: "0/2", questions: 2 },
    { name: "Internet Security", color: "#ec4899", answered: "0/1", questions: 1 },
  ];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-stone-200">
          <div className="text-sm font-medium text-gray-900 mb-1">{data.fullName}</div>
          <div className="text-xs text-gray-600">Questions: {data.questions}</div>
        </div>
      );
    }
    return null;
  };

  return (
    <AnimatedSection className="py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Quiz Demo */}
          <div className="order-2 lg:order-1">
            {/* Quiz Header */}
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-stone-500 text-sm mb-4">
                <ListChecks className="w-4 h-4" />
                6 Topics
              </div>
              <h3 className="text-2xl font-serif text-stone-700 mb-2">How the Internet Works</h3>
              <p className="text-sm text-stone-500 max-w-md mx-auto">
                Test your knowledge and understanding of the concepts covered in this video.
                Answer all questions to receive your score and detailed performance analysis.
              </p>
              <div className="w-12 h-1 mx-auto rounded-full mt-4" style={{ backgroundColor: COLORS.button }} />
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              {/* Topics Asked Chart */}
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-stone-400" />
                    <h4 className="font-medium text-stone-900">Topics Asked</h4>
                  </div>
                  <div className="flex gap-1">
                    <button className="px-3 py-1 rounded-lg text-xs text-white" style={{ backgroundColor: COLORS.button }}>Topics</button>
                    <button className="px-3 py-1 rounded-lg text-xs text-stone-500 border border-stone-200">Performance</button>
                  </div>
                </div>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topicsData} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#9ca3af" }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} axisLine={false} tickLine={false} domain={[0, 4]} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0, 0, 0, 0.05)' }} />
                      <Bar dataKey="questions" radius={[4, 4, 0, 0]}>
                        {topicsData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Topic Sections */}
            <div className="space-y-2">
              {quizTopics.map((topic, i) => (
              <div key={i} className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-xl border border-stone-200">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: topic.color }} />
                <span className="font-medium text-stone-900 text-xs sm:text-sm truncate">{topic.name}</span>
                <span className="hidden sm:inline text-xs text-stone-400">{topic.answered} answered</span>
                <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden min-w-[30px]">
                <div className="h-full rounded-full" style={{ width: "0%", backgroundColor: topic.color }} />
                </div>
                <span className="hidden md:inline text-xs text-stone-400">Click to view</span>
                <span className="text-xs text-stone-500 flex-shrink-0">{topic.questions} Q</span>
                <ChevronDown className="w-4 h-4 text-stone-400 flex-shrink-0" />
              </div>
              ))}
            </div>

            <button className="w-full mt-4 py-2.5 rounded-lg border border-stone-300 text-stone-500 text-sm">
              Submit Quiz
            </button>
          </div>

          {/* Description */}
          <div className="order-1 lg:order-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" >
                <ListChecks className="w-4 h-4" style={{ color: COLORS.button }} />
              </div>
              <span className="text-sm font-medium" style={{ color: COLORS.button }}>Test Your Knowledge</span>
            </div>
            <h2 className="text-3xl font-serif text-stone-900 mb-4">Interactive Quizzes</h2>
            <p className="text-stone-600 mb-6">
              AI generates comprehensive quizzes based on video content. Questions are
              organized by topic with visual charts showing your progress. Track your
              performance and identify knowledge gaps.
            </p>
            <ul className="space-y-3">
              {[
                "Questions organized by video topics",
                "Visual charts showing question distribution",
                "Track score and performance over time",
                "Difficulty indicators for each quiz",
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-stone-600">
                  <Check className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: COLORS.button }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
