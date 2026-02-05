
import {
  ChevronRight,
  BookMarked,
  ListChecks,
  BookOpen,
  FileText,
  PenLine,
  Play,
  Plus,
  Send,
  Bot,
  MessageCircle,
} from "lucide-react";
import { IconBook, IconLibrary } from '@tabler/icons-react';
import { COLORS } from "./constants";
import { AnimatedSection } from "./AnimatedSection";

export function LearningToolsSection() {
  return (
    <AnimatedSection className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-8 sm:mb-10 lg:mb-12">
          <p className="text-xs sm:text-sm font-medium mb-2 sm:mb-3" style={{ color: COLORS.button }}>Never forget what you learned</p>
          <h2 className="text-2xl sm:text-2xl lg:text-3xl font-serif text-stone-900 mb-3 sm:mb-4">Deep learning tools, not just playback</h2>
          <p className="text-sm sm:text-base text-stone-600 max-w-xl">
            Each video comes with AI-powered learning tools. Ask questions, see key moments,
            and take timestamped notes—all designed to help you actually retain what you watch.
          </p>
        </div>

        {/* Lesson View Demo */}
        <div className="rounded-xl max-h-[54rem] sm:rounded-2xl border border-stone-200 overflow-hidden">
          {/* Header tabs */}
          <div className="flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3 border-b border-stone-200 gap-2">
            <button className="flex items-center gap-1 text-xs sm:text-sm text-stone-600 flex-shrink-0">
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 rotate-180" />
              <span className="hidden sm:inline">Back</span>
            </button>
            <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide">
              {[
                { id: "readings", label: "Readings", icon: BookMarked },
                { id: "quiz", label: "Quiz", icon: ListChecks },
                { id: "lesson", label: "Lesson", icon: BookOpen, active: true },
                { id: "breakdown", label: "Breakdown", icon: FileText },
                { id: "notes", label: "Notes", icon: PenLine },
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-3xl text-xs sm:text-sm transition-colors whitespace-nowrap flex-shrink-0 ${
                    tab.active ? "text-white" : "text-stone-600"
                  }`}
                  style={tab.active ? { backgroundColor: COLORS.button } : {}}
                >
                  <tab.icon className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-stone-300 rotate-180" />
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4 text-stone-400" />
            </div>
          </div>

          <div className="flex">
            {/* Video sidebar - Desktop only with complete collapsed state */}
            <div className="hidden sm:flex flex-col w-12 border-r border-stone-200">
              {/* Header - Collection Icon */}
              <div className="p-2 border-b mb-3 border-gray-100 flex justify-center mt-2">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br flex items-center justify-center button-color">
                  <IconLibrary className="w-3 h-3 text-white" strokeWidth={2} />
                </div>
              </div>

              {/* Add Video Button */}
              <div className="p-2  flex justify-center mb-3">
                <button className="w-6 h-6 rounded-full flex items-center justify-center text-gray-500 transition-transform hover:scale-105 bg-stone-200" >
                  <Plus className="w-3 h-3" strokeWidth={2} />
                </button>
              </div>

              {/* Study Guide */}
              <div className="p-2  flex justify-center">
                <div className="w-6 h-6 rounded-full flex items-center justify-center bg-stone-200 text-gray-600">
                  <IconBook className="w-3 h-3" strokeWidth={2} />
                </div>
              </div>

              {/* Divider */}
              <div className="px-1 my-3">
                <div className="border-t border-stone-200" />
              </div>


              {/* Video Numbers */}
              <div className="flex-1 flex flex-col space-y-6 items-center py-2 gap-1 mt-2">
                <div className="w-6 h-6 rounded-full text-white text-[10px] flex items-center justify-center font-medium bg-gray-700">1</div>
                {[2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="w-6 h-6 rounded-full bg-stone-200/80 text-gray-600 text-[10px] flex items-center justify-center">{n}</div>
                ))}
              </div>
            </div>

            {/* Main content */}
            <div className="flex-1 p-3 sm:p-4 lg:p-6">
              <div className="grid lg:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
                {/* Left - Video + Key Points */}
                <div>
                  <div className="flex items-start justify-between mb-3 sm:mb-4">
                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg sm:text-xl lg:text-[1.5rem] font-medium text-[#716f6b] font-serif leading-tight">The Human Brain</h2>
                      <p className="text-[10px] sm:text-xs font-medium inline-flex items-center gap-1.5 sm:gap-2 text-gray-500 mt-1.5 sm:mt-2">
                        <span className="px-1.5 sm:px-2 py-0.5 bg-gray-100 rounded-full">28:45</span>
                        <span className="text-gray-300">•</span>
                        <span>Video 1 / 3</span>
                      </p>
                      <p className="text-xs sm:text-sm text-gray-500 leading-relaxed mt-1.5 sm:mt-2 line-clamp-2 sm:line-clamp-none">
                        Explore the structure and function of the most complex organ in the human body. 
                        Learn how different brain regions work together to control everything from movement to emotion.
                      </p>
                    </div>
                    
                    {/* Progress Bars */}
                    <div className="flex flex-col items-center ml-3 sm:ml-6 flex-shrink-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-gray-700 mb-1.5 sm:mb-2">60%</span>
                      <div className="flex flex-col gap-0.5 sm:gap-1 w-6 sm:w-8">
                        <div className="h-1.5 sm:h-2 rounded-full bg-stone-200" />
                        <div className="h-1.5 sm:h-2 rounded-full bg-[#FFBB28]" />
                        <div className="h-1.5 sm:h-2 rounded-full bg-[#FF8042]" />
                        <div className="h-1.5 sm:h-2 rounded-full bg-[#0088FE]" />
                      </div>
                      <p className="text-[10px] sm:text-xs text-gray-500 mt-1.5 sm:mt-2 text-center">Watched</p>
                    </div>
                  </div>

                  {/* Video placeholder */}
                  <div className="relative rounded-lg sm:rounded-xl overflow-hidden bg-stone-900 aspect-video mb-3 sm:mb-4">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-pink-400 mb-1 sm:mb-2">🧠</div>
                        <div className="flex items-center gap-2 sm:gap-3 text-white/80 text-sm sm:text-base">
                          <span className="text-base sm:text-lg">The Human Brain</span>
                        </div>
                      </div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-full bg-gray-600/90 flex items-center justify-center cursor-pointer">
                        <Play className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-white fill-white ml-0.5 sm:ml-1" />
                      </div>
                    </div>
                    
                  </div>

                  {/* AI Assistant indicator - visible only on mobile/tablet */}
                  <div className="lg:hidden mb-3 sm:mb-4">
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/60">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: COLORS.button }}
                      >
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-stone-700">
                          AI Learning Assistant
                        </p>
                        <p className="text-[10px] sm:text-xs text-stone-500">
                          Ask questions about any video content
                        </p>
                      </div>
                      <MessageCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    </div>
                  </div>

                  {/* Chapters buttons */}
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-4 overflow-x-auto pb-1 scrollbar-hide">
                    <button className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full text-white font-medium whitespace-nowrap text-xs sm:text-sm flex-shrink-0" style={{ backgroundColor: COLORS.button }}>
                      <ListChecks className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={2} />
                      Key Topics
                      <span className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs rounded-full bg-gray-100/60 text-gray-700 font-medium">3</span>
                    </button>
                    <button className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-gray-600 font-medium hover:bg-gray-100 transition-colors whitespace-nowrap text-xs sm:text-sm flex-shrink-0">
                      <PenLine className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={2} />
                      My Notes
                    </button>
                    <button className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 hover:bg-gray-100 text-gray-600 text-xs sm:text-sm font-medium rounded-full transition-colors whitespace-nowrap flex-shrink-0">
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
                      Add Note
                    </button>
                  </div>

                  {/* Topic 1 Header */}
                  <div className="flex items-start gap-2 sm:gap-3 mb-3 sm:mb-4">
                    <div
                      className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full mt-1 sm:mt-1.5"
                      style={{ backgroundColor: '#FF8042' }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 sm:gap-3 mb-0.5 sm:mb-1">
                        <h3 className="text-sm sm:text-base font-medium font-serif text-gray-600">
                          Brain Anatomy
                        </h3>
                        <span className="text-[10px] sm:text-[11px] mt-0.5 sm:mt-1 text-gray-400 font-medium">
                          · Topic 1/2
                        </span>
                        <span className="text-[9px] sm:text-[10px] mt-0.5 font-semibold text-orange-600 uppercase tracking-wider">
                          Now Playing
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-500 line-clamp-2 sm:line-clamp-none">
                        Understanding the structure and organization of the human brain.
                      </p>
                    </div>
                  </div>

                  {/* Topic 1 Chapters */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3 mb-4 sm:mb-6">
                    {[
                      { time: "02:30", dur: "6min", title: "Brain Structure & Regions", desc: "Overview of major brain areas: cerebrum, cerebellum, and brainstem and their primary functions.", active: true },
                      { time: "12:15", dur: "8min", title: "Neurons & Synapses", desc: "How brain cells communicate through electrical and chemical signals to process information.", active: false },
                    ].map((chapter, i) => (
                      <div
                        key={i}
                        className={`rounded-xl sm:rounded-2xl p-3 sm:p-4 cursor-pointer hover:shadow-md transition-all duration-300 hover:-translate-y-1 relative ${
                          chapter.active
                            ? 'bg-orange-100 border border-yellow-600'
                            : 'bg-[#f0eee7] hover:bg-[#eae8e3]'
                        }`}
                      >
                        {chapter.active && (
                          <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2">
                            <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2">
                              <span className="absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2 bg-orange-500"></span>
                            </span>
                          </div>
                        )}
                        <div className="flex items-start justify-between mb-1.5 sm:mb-2">
                          <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium ${
                            chapter.active
                              ? 'bg-orange-200 text-orange-800'
                              : 'bg-white/40'
                          }`}>{chapter.time}</span>
                          <span className="text-[10px] sm:text-xs text-gray-600 font-semibold">{chapter.dur}</span>
                        </div>
                        <h4 className="font-semibold text-xs sm:text-sm mb-1 sm:mb-1.5 text-gray-700 leading-tight">{chapter.title}</h4>
                        <p className="text-[10px] sm:text-xs text-gray-600 leading-relaxed line-clamp-2 sm:line-clamp-3">{chapter.desc}</p>
                      </div>
                    ))}
                  </div>

                  {/* Topic 2 Header */}
                  <div className="flex items-start gap-2 sm:gap-3 mb-3 sm:mb-4">
                    <div
                      className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full mt-1 sm:mt-1.5"
                      style={{ backgroundColor: '#0088FE' }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 sm:gap-3 mb-0.5 sm:mb-1">
                        <h3 className="text-sm sm:text-base font-medium font-serif text-gray-600">
                          Neural Communication
                        </h3>
                        <span className="text-[10px] sm:text-[11px] mt-0.5 sm:mt-1 text-gray-400 font-medium">
                          · Topic 2/2
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-500 line-clamp-2 sm:line-clamp-none">
                        How neurons transmit signals and form complex networks.
                      </p>
                    </div>
                  </div>

                  {/* Topic 2 Chapters */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
                    {[
                      { time: "18:45", dur: "5min", title: "Action Potentials", desc: "The electrical impulses that allow neurons to send signals across long distances in the body." },
                      { time: "24:00", dur: "4min", title: "Neurotransmitters", desc: "Chemical messengers that transmit signals between neurons at synaptic junctions." },
                    ].map((chapter, i) => (
                      <div
                        key={i}
                        className="rounded-xl sm:rounded-2xl p-3 sm:p-4 cursor-pointer hover:shadow-md transition-all duration-300 hover:-translate-y-1 relative bg-[#f0eee7] hover:bg-[#eae8e3]"
                      >
                        <div className="flex items-start justify-between mb-1.5 sm:mb-2">
                          <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-white/40">{chapter.time}</span>
                          <span className="text-[10px] sm:text-xs text-gray-600 font-semibold">{chapter.dur}</span>
                        </div>
                        <h4 className="font-semibold text-xs sm:text-sm mb-1 sm:mb-1.5 text-gray-700 leading-tight">{chapter.title}</h4>
                        <p className="text-[10px] sm:text-xs text-gray-600 leading-relaxed line-clamp-2 sm:line-clamp-3">{chapter.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right - AI Assistant (hidden on mobile/tablet, visible on desktop) */}
                <div className="hidden lg:block  border-stone-200 p-5">
                  <div className="flex items-center gap-3 mb-4">
                    <div>
                      <h3 className="font-semibold text-gray-600/90 leading-tight">AI Learning Assistant</h3>
                      <p className="text-xs text-gray-500">Ask questions about the video content.</p>
                    </div>
                    
                  </div>
                  <div className="border-t border-stone-200 mt-3 mb-3 w-full" />

                  <div className="rounded-lg p-4 mb-4 text-sm text-stone-700 space-y-3 overflow-y-auto">
                    <p className="text-stone-600">The human brain is the command center of the nervous system, controlling everything from basic functions to complex thought processes.</p>

                    <p>• Major brain regions and their functions:</p>
                    <div className="rounded p-3 font-mono text-sm border border-stone-100">
                      • Cerebrum: Higher thinking, memory, emotion
                      <br />• Cerebellum: Balance and coordination
                      <br />• Brainstem: Vital functions (breathing, heart rate)
                    </div>

                    <p>• How neurons communicate:</p>
                    <div className="rounded p-3 text-sm border border-stone-100">
                      Neurons transmit electrical signals along their length and release neurotransmitters across synapses to communicate with other neurons, forming complex neural networks.
                    </div>

                    <h4 className="font-semibold text-stone-900 pt-2">Brain Plasticity</h4>
                    <p className="text-stone-600">The brain&apos;s remarkable ability to adapt and reorganize:</p>
                    <ul className="space-y-1.5 text-stone-600">
                      <li>• <strong>Neuroplasticity:</strong> Brain forms new neural connections throughout life</li>
                      <li>• <strong>Learning:</strong> New experiences physically change brain structure</li>
                      <li>• <strong>Recovery:</strong> Brain can compensate for injury by rewiring itself</li>
                    </ul>
                    <p className="text-stone-500 text-xs pt-2">Would you like to learn more about memory formation or the role of neurotransmitters in mood regulation?</p>
                  </div>

                  <div className="relative mt-4">
                    <input
                      type="text"
                      placeholder="Ask questions about this video"
                      className="w-full px-3 py-5 pr-10 rounded-xl border border-stone-300 text-sm placeholder:text-stone-400 focus:outline-none focus:border-stone-300"
                    />
                    <button className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-2xl flex items-center justify-center" style={{ backgroundColor: COLORS.button }}>
                      <Send className="w-3.5 h-3.5 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}