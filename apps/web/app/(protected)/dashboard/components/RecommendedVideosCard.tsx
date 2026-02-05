'use client'
import { Brain, Orbit, ListVideo, CheckCircle, PlayCircle, ExternalLink } from "lucide-react";
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { fetchRecommendedContent } from '../apiCalls';
import { RecommendedContent } from '../types';
import AddContent from "@/app/(protected)/components/AddContent";
import { CardLoading } from "@/app/components/CardLoading";

const colors = ['blue', 'teal', 'orange'];

export default function RecommendedVideosCard() {
    const { getToken } = useAuth();
    
    const { data: recommendedContent = [], isLoading } = useQuery<RecommendedContent[]>({
        queryKey: ['recommendedContent'],
        queryFn: async () => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return fetchRecommendedContent(token);
        },
    });

    if (isLoading) {
        return <CardLoading variant="list" animated={true} listItems={7} className="" />;
    }

    return (
        <div className="background py-6  md:py-6 md:px-6">
            <div className="flex items-center gap-2 md:gap-3 mb-4 md:mb-6">
                <div className="p-1.5 md:p-2 rounded-xl">
                    <Brain className="w-4 h-4 md:w-5 md:h-5 text-orange-700" />
                </div>
                <h3 className="text-base md:text-lg font-semibold text-gray-900">Recommended by AI</h3>
            </div>
            
            {recommendedContent.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 md:py-8 text-center px-4">
                    <div className="p-2.5 md:p-3 bg-gray-100 rounded-full mb-2 md:mb-3">
                        <Orbit className="w-5 h-5 md:w-6 md:h-6 text-gray-500" />
                    </div>
                    <p className="text-xs md:text-sm font-medium text-gray-600 mb-1">No recommendations yet</p>
                    <p className="text-xs md:text-sm text-gray-500 text-center max-w-xs md:max-w-sm">
                        Start learning and AI will recommend personalized content from YouTube based on your interests
                    </p>
                </div>
            ) : (
                <div className="space-y-2 md:space-y-3">
                    {recommendedContent.map((content, index) => {
                        const colorClass = colors[index % colors.length];
                        return (
                            <div 
                                key={content.id} 
                                className="p-3 md:p-4 rounded-lg hover:bg-stone-100 transition-colors group"
                            >
                                <div className="flex items-start gap-2 md:gap-3">
                                    <div className={`w-7 h-7 md:w-8 md:h-8 bg-${colorClass}-100 rounded-lg flex items-center justify-center flex-shrink-0`}>
                                        {content.type === 'playlist' ? (
                                            <ListVideo className={`w-3.5 h-3.5 md:w-4 md:h-4 text-${colorClass}-600`} />
                                        ) : (
                                            <PlayCircle className={`w-3.5 h-3.5 md:w-4 md:h-4 text-${colorClass}-600`} />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 md:gap-2 mb-1 flex-wrap">
                                            <a
                                                href={content.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="font-semibold text-gray-900 text-xs md:text-sm hover:text-orange-700 transition-colors flex items-center gap-1 md:gap-1.5 group/link"
                                            >
                                                <span className="line-clamp-1">{content.title}</span>
                                                <ExternalLink className="w-2.5 h-2.5 md:w-3 md:h-3 opacity-0 group-hover/link:opacity-100 transition-opacity flex-shrink-0" />
                                            </a>
                                            <span className="px-1.5 md:px-2 py-0.5 text-[9px] md:text-[10px] font-medium bg-gray-100 text-gray-600 rounded-full flex-shrink-0">
                                                {content.type}
                                            </span>
                                        </div>
                                        <p className="text-[11px] md:text-xs text-gray-700 mb-1.5 md:mb-2 line-clamp-2">
                                            {content.description}
                                        </p>
                                        <div className="flex items-center gap-2 md:gap-3 text-[10px] md:text-xs text-gray-500 flex-wrap">
                                            {content.type === 'playlist' && content.videoCount && (
                                                <>
                                                    <span className="whitespace-nowrap">{content.videoCount} videos</span>
                                                    <span className="hidden md:inline">•</span>
                                                </>
                                            )}
                                            <span className="whitespace-nowrap">{Math.floor(content.totalDuration / 60)}h {content.totalDuration % 60}m</span>
                                            <span className="hidden md:inline">•</span>
                                            <span className="whitespace-nowrap">{content.matchPercentage}% match</span>
                                        </div>
                                    </div>
                                    <div className="flex-shrink-0 ml-1 md:ml-2">
                                        {content.added ? (
                                            <div className="px-1.5 py-1.5 md:px-2 md:py-2 bg-[#eaf5e5] rounded-full">
                                                <CheckCircle className="w-3.5 h-3.5 md:w-4 md:h-4 text-green-600" />
                                            </div>
                                        ) : (
                                            <AddContent 
                                                contentType={content.type}
                                                link={content.link}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
