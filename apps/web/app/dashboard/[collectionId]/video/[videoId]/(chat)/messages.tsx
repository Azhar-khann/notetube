import { Message } from './message';
import { useInfiniteQuery } from '@tanstack/react-query';
import {fetchMessages} from '@/lib/apicalls';
import { useEffect } from 'react';
import { useInView } from 'react-intersection-observer';
import { EmptyMessages } from "./emptyMessages";
import { useParams } from "next/navigation"


export function Messages(){  

    const { collectionId, videoId } = useParams() as { collectionId: string, videoId: string }


    const {data, fetchNextPage} = useInfiniteQuery({
        queryKey: ['messages'],
        queryFn: ({ pageParam = undefined }) => fetchMessages({collectionId, videoId, messageId:pageParam}),
        getNextPageParam: (lastPage) => {
            return lastPage.length > 0 ? lastPage[0].id : undefined
        },
        initialPageParam: 0,
        placeholderData: (previousData) => previousData, 
        staleTime: 3 * 1000,
        refetchOnWindowFocus: false,
    })

    const {ref, inView} = useInView()
    useEffect ( () => {
        if (inView) {
                fetchNextPage()
            }
        }, 
    [fetchNextPage, inView])

    const isEmpty = data?.pages[0]?.length === 0;

    if (isEmpty) {
        return (
            <div className="pt-2 pb-11 w-full overflow-hidden">
                <EmptyMessages />
            </div>
        )
    }
    

    return (
        <div className={`pt-2 pb-11 w-full overflow-hidden ${!isEmpty ? 'pl-4 sm:pl-10' : ''}`} >
            <div className=' flex scroll-mb-20 max-h-[calc(95vh-3.5rem-7rem)] pb-28 border-zinc-200 flex-1 flex-col-reverse gap-4 p-3 overflow-y-auto scrollbar-thumb-blue scrollbar-thumb-rounded scrollbar-track-blue-lighter scrollbar-w-2 scrolling-touch'>
                
                
                
                {data?.pages.map((page, pageIndex) => (
                    <div key={pageIndex} >
                        {page.map((msg, index) => (
                            index === 0 ? (
                                <div key={msg.id} ref={ref}>
                                    <Message key={msg.id} message={msg.message} isUserMessage={msg.isUserMessage} />
                                </div>
                            ) : 
                            (
                                <Message key={msg.id} message={msg.message} isUserMessage={msg.isUserMessage} />
                            )
                        ))}
                    </div>
                ))}
                
                
            </div>
        </div>
    )
}

