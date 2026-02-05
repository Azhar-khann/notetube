'use server'

import { IconLayoutDashboard } from "@tabler/icons-react";
import { Suspense } from "react";
import { CardLoading } from "@/app/components/CardLoading";

// Import components
import StartLearningCard from './components/StartLearningCard';
import StatsCard from "./components/StatsCard";
import LearningActivityCard from './components/LearningActivityCard';
import KnowledgeStructureCard from './components/KnowledgeStructureCard';
import RecommendedVideosCard from './components/RecommendedVideosCard';
import LearningHoursCard from './components/LearningHoursCard';

export default async function Dashboard() {

  return (
    <div className="min-h-screen" style={{ fontFamily: 'Avenir, Helvetica, sans-serif' }}>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-4 md:py-8 mt-8 md:mt-0">
        
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex items-center gap-2 mb-2">
            <IconLayoutDashboard className="inline-block text-gray-600 h-6 w-6 md:h-8 md:w-8 mb-2 md:mb-3" strokeWidth={2} />
            <h1 className="text-2xl md:text-3xl font-medium mb-2" style={{color: 'rgb(91 91 91)'}}>Learning Dashboard</h1>
          </div>
          <p className="text-sm md:text-base text-gray-600">Track your progress and continue your learning journey</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 md:gap-6 mb-6 md:mb-8">
            <Suspense fallback={<CardLoading variant="default" count={6} animated={true} lines={2} className="rounded-2xl" />}>
                <StatsCard />
            </Suspense>
        </div>

        {/* Row 1: Start Learning + Learning Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-6 md:mb-8">
          <Suspense fallback={<CardLoading variant="shimmer" animated={true} lines={6} className="h-[24rem] md:h-[27rem]" />}>
            <StartLearningCard />
          </Suspense>

          <Suspense fallback={<CardLoading variant="shimmer" animated={true} lines={6} className="h-[24rem] md:h-[27rem]" />}>
            <LearningActivityCard />
          </Suspense>
        </div>

        {/* Row 2: Knowledge Structure + Recommended Videos + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          <Suspense fallback={<CardLoading variant="shimmer" animated={true} lines={6} className="h-[24rem] md:h-[27rem]" />}>
            <KnowledgeStructureCard />
          </Suspense>
          
          {/* No Suspense for RecommendedVideosCard - handles its own loading */}
          <RecommendedVideosCard />
          
          <Suspense fallback={<CardLoading variant="shimmer" animated={true} lines={6} className="h-[24rem] md:h-[27rem]" />}>
            <LearningHoursCard />
          </Suspense>
        </div>

      </div>
    </div>
  );
}