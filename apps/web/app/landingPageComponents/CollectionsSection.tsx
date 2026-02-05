

import { TrendingUp, ListChecks, Play } from "lucide-react";
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function CollectionsSection() {
  const collections = [
    {
      subject: "Social Science",
      subjectColor: "#8b5cf6",
      title: "20th Century: Wars & Revolutions", 
      description: "Major conflicts, political movements, and social transformations that shaped our world", 
      videos: 24, 
      completed: 8, 
      progress: 33, 
      quizScore: "5/15",
      lastWatched: "The Cold War Begins"
    },
    {
      subject: "Humanities",
      subjectColor: "#f97316",
      title: "Ancient Civilizations & Cultures",
      description: "Explore the rise and fall of ancient empires, from Mesopotamia to Rome", 
      videos: 18, 
      completed: 12, 
      progress: 67, 
      quizScore: "8/12",
      lastWatched: "The Roman Republic"
    },
    {
      subject: "Humanities",
      subjectColor: "#f97316",
      title: "American History: Foundations to Present",
      description: "From colonial times through independence, civil war, and modern America", 
      videos: 15, 
      completed: 0, 
      progress: 0, 
      quizScore: "0/8",
      lastWatched: "No videos started yet"
    },
  ];

  return (
    <AnimatedSection id="features" className="py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="mb-12">
          <p className="text-sm font-medium mb-3" style={{ color: COLORS.button }}>Finally, real organization</p>
          <h2 className="text-3xl font-serif text-stone-900 mb-4">Collections & Subjects</h2>
          <p className="text-stone-600 max-w-xl">
            Group videos by subject, course, or goal. Each collection tracks your progress,
            quiz performance, and keeps you focused. No more chaos.
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 p-6 ">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
              <h3 className="text-lg font-medium font-serif text-stone-700">World History Essentials</h3>
              <span className="text-sm text-stone-600 bg-stone-200/50 px-2 py-0.5 rounded">3</span>
            </div>
          </div>

          <p className="text-sm text-stone-600 mb-6 max-w-2xl">
            Journey through human civilization from ancient empires to modern nations. 
            Understand the political movements, cultural transformations, and pivotal events 
            that shaped our world across millennia.
          </p>

          <div className="grid md:grid-cols-3 gap-4">
            {collections.map((collection, i) => (
              <div 
                key={i} 
                className="rounded-l-md rounded-r-3xl p-4 border border-stone-200 bg-[#f7f5efd1] hover:shadow-xl transition-all "
              >
                <div className="mb-3">
                  <span
                    className="text-[11px] border border-stone-300 text-stone-600 px-2 py-[0.2rem] rounded-full inline-block"
                    style={{ backgroundColor: `${collection.subjectColor}17` }}
                  >
                    • {collection.subject}
                  </span>
                </div>
                <h4 className="font-semibold text-gray-800 mb-1 text-sm">{collection.title}</h4>
                <p className="text-xs text-stone-600 mb-3 leading-relaxed">{collection.description}</p>
                
                <div className="flex items-center gap-3 text-xs text-stone-500 mb-3">
                  <span>{collection.videos} videos</span>
                  <span>•</span>
                  <span>{collection.completed} completed</span>
                </div>

                <div className="flex items-center justify-between text-sm mb-3">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    <span className="font-semibold text-green-600 text-sm">{collection.progress}%</span>
                  </div>
                  
                  <div className="flex items-center gap-1 text-xs text-stone-500">
                    <ListChecks className="w-3.5 h-3.5" />
                    <span>({collection.quizScore}) quizzes</span>
                  </div>
                </div>

                {/* Progress Bar with Play Button */}
                <div className="mb-3">
                  <div className="flex items-center gap-3">
                    {/* Play Button */}
                    <button 
                      className="rounded-full text-white w-8 h-8 text-xs font-medium transition-colors flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: COLORS.button }}
                    >
                      <Play className="w-3 h-3" fill='currentColor'/>
                    </button>
                    
                    {/* Progress Bar */}
                    <div className="flex-1">
                      <div className="w-full bg-stone-200 rounded-full h-2">
                        <div 
                          className="h-2 rounded-full transition-all duration-1000 ease-out"
                          style={{ 
                            width: `${collection.progress}%`,
                            backgroundColor: COLORS.button
                          }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-xs text-stone-500 mt-1">
                        <span className="truncate">{collection.lastWatched}</span>
                        <span className="ml-2">{collection.progress}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Last Activity */}
                <div className="text-xs text-stone-500">
                  Last activity: 2 days ago
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}
