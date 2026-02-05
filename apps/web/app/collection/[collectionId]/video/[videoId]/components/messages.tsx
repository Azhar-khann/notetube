import { Message } from './message';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { fetchMessages } from '../apiCalls';
import { useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import { IconBrain, IconMessageCircle, IconSparkles } from '@tabler/icons-react';
import { useParams } from "next/navigation"

export function Messages(){  
    const { videoId } = useParams() as { collectionId: string, videoId: string }
    const { getToken } = useAuth();

    const {data, fetchNextPage} = useInfiniteQuery({
        queryKey: ['messages', videoId],
        queryFn: async ({ pageParam = undefined }) => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return fetchMessages(token, {videoId, messageId:pageParam});
        },
        getNextPageParam: (lastPage) => {
            // Filter out temporary messages (temp- and loading- prefixes)
            const realMessages = lastPage.filter(msg =>
                !msg.id.startsWith('temp-') && !msg.id.startsWith('loading-')
            );
            return realMessages.length > 0 ? realMessages[0].id : undefined;
        },
        initialPageParam: undefined as string | undefined,
        placeholderData: (previousData) => previousData, 
        staleTime: 3 * 1000,
        refetchOnWindowFocus: false,
    })

    const {ref, inView} = useInView()
    useEffect ( () => {
        if (inView) {
            fetchNextPage()
        }
    }, [fetchNextPage, inView])

    const isEmpty = data?.pages[0]?.length === 0;
    
    // When there are no messages, show the following message
    if (isEmpty) {
        return (
            <div className="pt-2 pb-11 w-full overflow-hidden">
            <div className="flex flex-col items-center mt-20 h-full px-6">
                <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-[#f1f0ed] flex items-center justify-center mb-6 shadow-sm">
                        <IconMessageCircle className="w-8 h-8 " strokeWidth={2} />
                    </div>
                    
                </div>
                
                <h3 className="text-lg font-medium text-gray-600 mb-2">
                    Ready to help you learn
                </h3>
                
                <p className="text-sm font-normal text-gray-500 text-center leading-relaxed max-w-sm mb-8">
                    Ask me anything about this video —concepts, explanations, or clarifications. I&apos;m here to make learning easier.
                </p>

                <div className="space-y-3 mb-8">
                    <div className="flex items-center gap-3 px-4 py-3 bg-stone-100 border border-gray-100 rounded-xl text-sm text-gray-600 hover:bg-gray-100 transition-colors ">
                        <IconBrain className="w-4 h-4" strokeWidth={2} />
                        <span>Explain a concept from the video</span>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-3 bg-stone-100 border border-gray-100 rounded-xl text-sm text-gray-600 hover:bg-gray-100 transition-colors ">
                        <IconSparkles className="w-4 h-4" strokeWidth={2} />
                        <span>Deep dive into a topic</span>
                    </div>
                </div>

                <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl text-xs text-gray-500">
                    <span className='text-sm'>✏️</span>
                    <span className='text-sm'>Type your question below</span>
                </div>
            </div>
            </div>
        )
    }

    return (
        <div className={`pt-2 pb-11 w-full overflow-hidden ${!isEmpty ? 'pl-4 sm:pl-10' : ''}`} >
            <div className='flex scroll-mb-20 max-h-[calc(93vh-3.5rem-7rem)] pb-28 border-zinc-200 flex-1 flex-col-reverse gap-4 p-3 overflow-y-auto scrollbar-thumb-blue scrollbar-thumb-rounded scrollbar-track-blue-lighter scrollbar-w-2 scrolling-touch'>
                {data?.pages.map((page, pageIndex) => (
                    <div key={pageIndex} >
                        {page.map((msg, index) => (
                            index === 1 ? (
                                <div key={msg.id} ref={ref}>
                                    <Message key={msg.id} message={msg.message} isUserMessage={msg.isUserMessage} />
                                </div>
                            ) : (
                                <Message key={msg.id} message={msg.message} isUserMessage={msg.isUserMessage} />
                            )
                        ))}
                    </div>
                ))}
            </div>
        </div>
    )
}

