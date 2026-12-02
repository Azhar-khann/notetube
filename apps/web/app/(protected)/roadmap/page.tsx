'use client'
import { useEffect, useState } from 'react';
import { Send, Lightbulb, Notebook } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { IconBulb, IconRobot, IconFolders } from '@tabler/icons-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchRoadmaps, createRoadmap } from './apiCalls';
import { RoadmapCard as RoadmapCardType } from './types';
import RoadmapCard from './components/roadmapCard';
import { useToast } from '@/app/external/hooks/use-toast';
import { formatDate } from '@/lib/utils';
import { fetchUser } from '@/app/(protected)/library/apiCalls';
import { User } from '@/app/types';
import { DEMO_MODE, DEMO_TOOLTIPS } from '@/lib/demo';
import DemoDisabled from '@/app/components/DemoDisabled';

export default function AILearningPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [inputValue, setInputValue] = useState('');

  // The greeting depends on the visitor's time of day, which the server (UTC on Vercel) doesn't
  // know. Work it out once the page has loaded, so the server's HTML and the browser's first
  // render match; until then the heading keeps its space but stays hidden.
  const [greeting, setGreeting] = useState<string | null>(null);
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening');
  }, []);

  // Get user data (shares cache with Sidebar)
  const { data: userData } = useQuery<User>({
    queryKey: ['userData'],
    queryFn: () => fetchUser(),
  });

  // Fetch saved roadmaps
  const { data: savedRoadmaps = [], isLoading } = useQuery<RoadmapCardType[]>({
    queryKey: ['roadmaps'],
    queryFn: () => fetchRoadmaps(),
  });

  // Create roadmap mutation
  const createRoadmapMutation = useMutation({
    mutationFn: (data: { prompt: string }) => createRoadmap(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
      router.push(`/roadmap/${data.roadmapId}`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create roadmap.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO_MODE || !inputValue.trim()) return; // the read-only demo generates nothing

    createRoadmapMutation.mutate({ prompt: inputValue });
  };

  

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 md:py-12 ">
        
        {/* Header */}
        <div className="text-center mt-4 sm:mt-8 md:mt-16 mb-8 sm:mb-10 md:mb-12">
          <div className="flex items-center justify-center gap-2 sm:gap-3 mb-3 sm:mb-4">
            <h1 className={`text-2xl sm:text-4xl md:text-5xl  font-light text-gray-600 mb-2 sm:mb-3 md:mb-4 ${greeting ? '' : 'invisible'}`}>
              {greeting ?? 'Good Morning'}{userData?.firstName ? `, ${userData.firstName}` : ''} <span className="text-yellow-600 font-bold">!</span>
            </h1>
          </div>
          <p className="text-sm sm:text-base md:text-md text-gray-500 max-w-sm sm:max-w-xl md:max-w-2xl mx-auto px-4">
            Tell me what you want to learn, and I&apos;ll create a personalized learning path just for you
          </p>
        </div>

        {/* Main Input Section */}
        <div className="max-w-4xl mx-auto mb-10 sm:mb-12 md:mb-16">
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 w-full sm:w-[90%] md:w-[80%] mx-auto px-4 sm:px-0">
            <div className="space-y-2">
              <div className="relative">
                <textarea
                  id="learning-input"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g., I want to understand machine learning basics, or teach me about Renaissance art, or help me learn Spanish..."
                  className="w-full px-4 sm:px-5 md:px-6 py-3 sm:py-3.5 md:py-4 pr-14 sm:pr-16 border shadow-sm border-gray-300 rounded-xl sm:rounded-2xl focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 resize-none text-gray-700 placeholder-gray-400 text-sm sm:text-base leading-relaxed"
                  style={{ borderWidth: 'thin' }}
                  rows={3}
                  disabled={createRoadmapMutation.isPending}
                />
                
                <DemoDisabled tooltip={DEMO_TOOLTIPS.ai} align="end" className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4">
                <button
                  type="submit"
                  disabled={!inputValue.trim() || createRoadmapMutation.isPending}
                  className="w-9 h-9 sm:w-10 sm:h-10 button-color text-white rounded-full flex items-center justify-center hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  {createRoadmapMutation.isPending ? (
                    <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 sm:w-5 sm:h-5" color='white' />
                  )}
                </button>
                </DemoDisabled>
              </div>
              
              <div className="flex items-start sm:items-center gap-1 px-4 sm:px-5 md:px-6">
                <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 flex-shrink-0 mt-0.5 sm:mt-0" strokeWidth={1.5} />
                <p className="text-[10px] sm:text-[11px] md:text-xs text-gray-400">
                  Tip: Be specific about your current level, goal, and preferred learning style for a better plan.
                </p>
              </div>
            </div>
          </form>

          {/* Loading State */}
          {createRoadmapMutation.isPending && (
            <div className="mt-8 sm:mt-10 md:mt-12 p-4 sm:p-6 md:p-8">
              <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-5 md:mb-6">
                <h3 className="text-lg sm:text-xl font-normal text-gray-500">Creating Your Roadmap</h3>
              </div>
              
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2 sm:gap-3 text-yellow-700">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                  <span className="font-medium text-sm sm:text-base">Analyzing your learning goals and curating resources...</span>
                </div>
                <div className="space-y-2">
                  <div className="h-3 sm:h-4 bg-gray-200 rounded-full animate-pulse" />
                  <div className="h-3 sm:h-4 bg-gray-200 rounded-full animate-pulse w-3/4" />
                  <div className="h-3 sm:h-4 bg-gray-200 rounded-full animate-pulse w-1/2" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Saved Roadmaps or How It Works */}
        {!createRoadmapMutation.isPending && (
          <>
            {isLoading ? null : savedRoadmaps.length > 0 ? (
              // Show Saved Roadmaps
              <div className="max-w-6xl mx-auto mt-12 sm:mt-16 md:mt-24">
                <div className="text-center mb-8 sm:mb-10 md:mb-12 px-4">
                  <div className="flex flex-col items-center justify-center gap-2 mb-2">
                  <Notebook className="w-6 h-6 sm:w-7 sm:h-7 text-[#505669]" />
                  <h2 className="text-2xl sm:text-3xl font-normal font-sans text-[#505669]">Your Learning Roadmaps</h2>
                  </div>
                  
                  <p className="text-gray-500 text-xs sm:text-sm">Continue your learning journey</p>
                  <div className="w-16 sm:w-20 md:w-24 mt-2 sm:mt-3 h-0.5 sm:h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full"></div>
                </div>

                <div className=" grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3  gap-4 sm:gap-5 md:gap-6 px-4 sm:px-6">
                  {savedRoadmaps.map((roadmap, index) => (
                    <div
                      key={roadmap.id}
                      className="animate-fade-in-up"
                      style={{
                        animationDelay: `${index * 100}ms`,
                        opacity: 0,
                        animationFillMode: 'forwards'
                      }}
                    >
                      <RoadmapCard
                        title={roadmap.title}
                        overview={roadmap.overview}
                        roadmapId={roadmap.id}
                        createdAt={formatDate(roadmap.createdAt)}
                        topicsCount={roadmap.topicsCount}
                        resourcesCount={roadmap.resourcesCount}
                        estimatedDuration={roadmap.estimatedDuration}
                        skillsCount={roadmap.skillsCount}
                        topSkills={roadmap.topSkills}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              // Show How It Works if no saved roadmaps
              <div className="max-w-6xl mx-auto mt-12 sm:mt-16 md:mt-24 px-4">
                <div className="text-center mb-8 sm:mb-10 md:mb-12">
                  <h2 className="text-2xl sm:text-3xl font-normal text-[#505669] mb-1 sm:mb-2">How It Works?</h2>
                  <p className="text-gray-500 text-sm sm:text-base">From idea to structured learning journey in a few steps</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 md:gap-8">
                  <div className="text-center">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16  rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                      <IconBulb className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-[#47566b]" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-base sm:text-lg font-medium text-[#47566b] mb-2">Describe Your Goal</h3>
                    <p className="text-gray-500 w-full sm:w-[90%] md:w-[80%] mx-auto text-xs sm:text-sm">
                      Tell the AI what you want to learn, your current level, and any constraints - time, depth, style.
                    </p>
                  </div>

                  <div className="text-center">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16  rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                      <IconRobot className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-[#47566b]" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-base sm:text-lg font-medium text-[#47566b] mb-2">AI Creates Your Roadmap</h3>
                    <p className="text-gray-500 w-full sm:w-[90%] md:w-[80%] mx-auto text-xs sm:text-sm">
                      AI generates a structured learning path with curated YouTube resources organized into progressive topics.
                    </p>
                  </div>

                    <div className="text-center">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16  rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                      <IconFolders className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-[#47566b]" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-base sm:text-lg font-medium text-[#47566b] mb-2">Personalize & Track Progress</h3>
                    <p className="text-gray-500 w-full sm:w-[90%] md:w-[80%] mx-auto text-xs sm:text-sm">
                      Customize your roadmap by adding, editing, or removing topics and resources. Track completion and visualize your learning progress.
                    </p>
                    </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}