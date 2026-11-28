import { IconBrain, IconChevronDown, IconChevronUp } from '@tabler/icons-react';
import { Topic } from '../types';
import { formatTimestamp } from '../LessonContent';
import { getTopicColor } from '../constants/colors';
import { useState, useEffect } from 'react';

interface ChaptersTabProps {
    topics: Topic[];
    onSeekTo: (seconds: number) => void;
    currentVideoTime: number;
}

const formatDurationToMinutes = (seconds: number): string => {
    const mins = Math.round(seconds / 60);
    if (mins <= 0) return '<1min';
    return `${mins}min`;
};

const isChapterActive = (timestamp: number, duration: number, currentTime: number): boolean => {
    const startTime = timestamp;
    const endTime = startTime + duration;
    return currentTime >= startTime && currentTime < endTime;
};

const findActiveTopicIndex = (topics: Topic[], currentTime: number): number => {
    for (let i = 0; i < topics.length; i++) {
        const topic = topics[i];
        for (const chapter of topic.chapters) {
            if (isChapterActive(chapter.timestamp, chapter.duration, currentTime)) {
                return i;
            }
        }
    }
    return -1;
};

export default function ChaptersTab({ topics, onSeekTo, currentVideoTime }: ChaptersTabProps) {
    const [expandedTopics, setExpandedTopics] = useState<Set<number>>(new Set([0]));
    const [expandedTimelineTopics, setExpandedTimelineTopics] = useState<Set<number>>(new Set());
    
    const activeTopicIndex = findActiveTopicIndex(topics, currentVideoTime);

    // Auto-expand active topic in the now playing section only
    useEffect(() => {
        if (activeTopicIndex !== -1) {
            setExpandedTopics(prev => {
                const newSet = new Set(prev);
                newSet.add(activeTopicIndex);
                return newSet;
            });
        }
    }, [activeTopicIndex]);

    const toggleTopic = (topicIndex: number) => {
        setExpandedTopics(prev => {
            const newSet = new Set(prev);
            if (newSet.has(topicIndex)) {
                newSet.delete(topicIndex);
            } else {
                newSet.add(topicIndex);
            }
            return newSet;
        });
    };

    const toggleTimelineTopic = (topicIndex: number) => {
        setExpandedTimelineTopics(prev => {
            const newSet = new Set(prev);
            if (newSet.has(topicIndex)) {
                newSet.delete(topicIndex);
            } else {
                newSet.add(topicIndex);
            }
            return newSet;
        });
    };

    if (topics.length === 0) {
        return (
            <div className="text-center py-12">
                <IconBrain className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No breakdown available for this video yet.</p>
            </div>
        );
    }

    const renderTopic = (topic: Topic, topicIndex: number, displayIndex: number, isNowPlayingSection: boolean) => {
        const isExpanded = isNowPlayingSection 
            ? expandedTopics.has(topicIndex) 
            : expandedTimelineTopics.has(topicIndex);
        
        const hasActiveChapter = topic.chapters.some(chapter => 
            currentVideoTime > 1 && isChapterActive(chapter.timestamp, chapter.duration, currentVideoTime)
        );

        return (
            <div
                key={`${isNowPlayingSection ? 'now' : 'timeline'}-${topicIndex}`}
                className="space-y-4"
                style={{
                    animation: `fadeInUp 0.55s ease-out ${displayIndex * 0.15}s both`
                }}
            >
                {/* Topic Header */}
                <button
                    onClick={() => isNowPlayingSection ? toggleTopic(topicIndex) : toggleTimelineTopic(topicIndex)}
                    className={`flex items-start gap-3 mb-4 w-full text-left cursor-pointer hover:opacity-70 transition-opacity`}
                >
                    <div 
                        className="w-2.5 h-2.5 rounded-full mt-1.5"
                        style={{ backgroundColor: getTopicColor(topicIndex) }}
                    />
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                            <h3 className="text-base font-medium font-serif text-gray-600">
                                {topic.title}
                            </h3>
                            <span className="text-[11px] mt-1 text-gray-400 font-medium">
                                · Topic {topicIndex + 1}/{topics.length}
                            </span>
                            {isNowPlayingSection && hasActiveChapter && (
                                <span className="text-[10px] mt-0.5 font-semibold text-orange-600 uppercase tracking-wider">
                                    Now Playing
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-500">
                            {topic.description}
                        </p>
                    </div>
                    
                    <div className="text-gray-500 mt-1">
                        {isExpanded ? (
                            <IconChevronUp className="w-5 h-5" />
                        ) : (
                            <IconChevronDown className="w-5 h-5" />
                        )}      
                    </div>
                </button>

                {/* Chapters Grid */}
                {isExpanded && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5 gap-4">
                        {topic.chapters.map((chapter, index) => {
                            const isActive = currentVideoTime > 1 && isChapterActive(chapter.timestamp, chapter.duration, currentVideoTime);
                            
                            return (
                                <div
                                    key={index}
                                    className="group relative"
                                    style={{
                                        animation: `fadeInUp 0.55s ease-out ${(displayIndex * 0.15) + (index * 0.08)}s both`
                                    }}
                                >
                                    <button
                                        onClick={() => onSeekTo(chapter.timestamp)}
                                        className={`w-full text-left rounded-2xl p-5 text-gray-800 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer relative ${
                                            isActive 
                                                ? 'bg-orange-100 border border-yellow-600' 
                                                : 'bg-[#f1f0ed] hover:bg-[#eae8e3]'
                                        }`}
                                    >
                                        {isActive && (
                                            <div className="absolute top-2 right-2">
                                                <span className="relative flex h-2 w-2">
                                                    <span className="absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                                                </span>
                                            </div>
                                        )}
                                        
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                    isActive 
                                                        ? 'bg-orange-200 text-orange-800' 
                                                        : 'bg-white/40'
                                                }`}>
                                                    {formatTimestamp(chapter.timestamp)}
                                                </span>
                                            </div>
                                            <span className="text-xs text-gray-600 font-semibold">
                                                {formatDurationToMinutes(chapter.duration)}
                                            </span>
                                        </div>
                                        
                                        <h4 className="font-semibold text-sm mb-2 text-gray-700 leading-tight">
                                            {chapter.title}
                                        </h4>
                                        <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                                            {chapter.description}
                                        </p>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div>
            <style jsx>{`
                @keyframes fadeInUp {
                    0% {
                        opacity: 0;
                        transform: translateY(14px) scale(.98);
                    }
                    60% {
                        opacity: 1;
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
            `}</style>

            <div className="space-y-8 mt-4">
                {/* Now Playing Section */}
                {activeTopicIndex !== -1 && currentVideoTime > 1 && (
                    <>
                        {renderTopic(topics[activeTopicIndex], activeTopicIndex, 0, true)}
                        
                        {/* Timeline Divider */}
                        <div className="flex items-center gap-4 ">
                            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Full Timeline
                            </span>
                            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
                        </div>
                    </>
                )}

                {/* Full Timeline - All Topics in Order (None expanded by default) */}
                {topics.map((topic, topicIndex) => 
                    renderTopic(topic, topicIndex, topicIndex + 1, false)
                )}
            </div>
        </div>
    );
}