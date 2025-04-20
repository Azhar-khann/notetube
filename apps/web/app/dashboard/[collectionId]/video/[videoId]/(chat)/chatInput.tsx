'use client'

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { useAddMessage } from "./addMessage"
import { TimeFrameSelector } from "./TimeFrameSelector"
import { useQuery } from "@tanstack/react-query"
import { VideoWithDuration, fetchVideo } from "@/lib/apicalls"

export function ChatInput() {
    const [message, setMessage] = useState('')
    const [backupMessage, setbackupMessage] = useState(message);
    const { collectionId, videoId } = useParams() as { collectionId: string, videoId: string }
    const [timeFrame, setTimeFrame] = useState<{ startTime: number | null, endTime: number | null }>({
        startTime: null,
        endTime: null
    })

    const sendMessageMutation = useAddMessage()
    const isDisabled = sendMessageMutation.isPending 


    const { data: video } = useQuery<VideoWithDuration>({
        queryKey: ['video'],
        queryFn: () => fetchVideo(collectionId, videoId),
        enabled: !!videoId && !!collectionId
    })
    const videoDurationInSeconds = video?.videoDurationInMinutes ? Math.round(Number(video.videoDurationInMinutes) * 60) : 0 
    

    useEffect(() => {
        if (sendMessageMutation.isError) setMessage(backupMessage)
    }, [sendMessageMutation.isError, backupMessage]);
    
    const handleTimeFrameSelect = (startTime: number, endTime: number) => {
        setTimeFrame({ startTime, endTime })
    }

    const handleClearTimeFrame = () => {
        setTimeFrame({ startTime: null, endTime: null })
    }

    const handleSendMessage = () => {
        if (!message.trim()) return
        
        sendMessageMutation.mutate({
            collectionId, 
            videoId, 
            message, 
            isUserMessage: true,
            timeFrame: timeFrame.startTime !== null ? {
                startTime: timeFrame.startTime,
                endTime: timeFrame.endTime!
            } : undefined
        })
        
        setbackupMessage(message)
        setMessage('')
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey && message.trim().length > 0) {
            e.preventDefault()
            handleSendMessage()
        }
    }

    return (
        <div className="w-full max-w-3xl mx-auto pt-4 pb-4  px-4 absolute bottom-0 left-0 right-0 ">
            <div className="bg-white rounded-2xl    shadow-lg p-4 pb-[7px] flex flex-col border border-gray-200">
                {/* Text input at the top */}
                <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isDisabled}
                    placeholder={timeFrame.startTime !== null 
                        ? `Ask about the selected time range...` 
                        : "Type your question here..."
                    }
                    className="w-full outline-none text-gray-800 resize-none placeholder:text-gray-400 mb-1 disabled:bg-white disabled:text-gray-800 disabled:opacity-100"
                />
                
                {/* Bottom controls */}
                <div className="flex items-center justify-between mt-2">
                    {/* Left side buttons */}
                    <div className="flex space-x-2">
                        {/* TimeFrameSelector with tooltip */}
                        <div className="relative group">
                            <TimeFrameSelector
                                onTimeFrameSelect={handleTimeFrameSelect}
                                onClearTimeFrame={handleClearTimeFrame}
                                selectedTimeFrame={timeFrame}
                                maxDuration={ videoDurationInSeconds } 
                            />
                            
                            {/* Tooltip that appears on hover */}
                            <div className="absolute bottom-full left-[80%] transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-10 w-max max-w-xs">
                                Select a specific video timeframe to ask about
                                <div className="absolute top-full left-[46%] transform -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                            </div>
                        </div>
                    </div>
                    
                    {/* Send button */}
                    <button 
                        onClick={handleSendMessage}
                        disabled={!message.trim() || isDisabled}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            !message.trim() || isDisabled 
                                ? 'bg-gray-400 cursor-not-allowed' 
                                : 'bg-black hover:bg-gray-800'
                        }`}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                        </svg>
                    </button>
                 
                </div>
            </div>
        </div>
    )
}