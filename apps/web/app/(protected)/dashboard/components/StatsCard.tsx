import { BookOpen, PlayCircle, Trophy, Clock, Target } from "lucide-react";
import { auth } from '@clerk/nextjs/server';
import { fetchUserStats } from "../apiCalls";

const icons = [
  BookOpen,
  PlayCircle,
  Trophy,
  Clock,
  Target,
  Trophy,
];

export default async function StatsCard() {
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) {
    throw new Error('Unauthorized - no auth token');
  }

  const stats = await fetchUserStats(token);

  return (
    <>
      {stats.map((stat, idx) => {
        const Icon = icons[idx];
        return (
          <div key={stat.title} className="background  p-6 rounded-2xl  hover:shadow-md transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-xl ">
                <Icon className="w-6 h-6 text-gray-800" />
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-sm text-gray-500">{stat.title}</div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}