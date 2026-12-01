'use client'

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { useAddMessage } from "../hooks/addMessage"
import { Send } from "lucide-react"
import { DEMO_MODE, DEMO_TOOLTIPS } from "@/lib/demo"

export function ChatInput() {
    const [message, setMessage] = useState('')
    const [backupMessage, setbackupMessage] = useState(message);
    const { videoId } = useParams() as { collectionId: string, videoId: string }

    const sendMessageMutation = useAddMessage()
    // The read-only demo shows an example conversation; asking new questions would call a model.
    const isDisabled = sendMessageMutation.isPending || DEMO_MODE
    

    useEffect(() => {
        if (sendMessageMutation.isError) setMessage(backupMessage)
    }, [sendMessageMutation.isError, backupMessage]);
    

    const handleSendMessage = () => {
        if (!message.trim()) return
        
        sendMessageMutation.mutate({
            videoId, 
            message, 
            isUserMessage: true,   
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
        <div className="w-full max-w-[46rem] 3xl:max-w-[50rem] mx-auto pt-4 pb-4  px-4 absolute bottom-3 2xl:bottom-2 left-0 right-0 ">
            <div title={DEMO_MODE ? DEMO_TOOLTIPS.chat : undefined} className="bg-white rounded-2xl shadow-lg p-4 pb-8 flex flex-col border border-gray-400/50 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-100 focus-within:shadow-sm transition">
                {/* Text input at the top */}
                <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isDisabled}
                    placeholder="Ask questions about this video. You can specify a timestamp, e.g., 'What happens at 2:30?'"
                    rows={2}
                    className="w-full resize-none text-sm text-gray-800 placeholder:text-gray-400 outline-none mb-1 disabled:bg-white disabled:text-gray-800 disabled:opacity-100"
                />
                
                {/* Bottom controls */}
                <div className="flex items-center justify-between mt-2">
                    
                    {/* Send button */}
                    <button
                        type="button"
                        onClick={handleSendMessage}
                        disabled={!message.trim() || isDisabled}
                        className="absolute bottom-6 right-7 w-8 h-8 button-color text-white rounded-full flex items-center justify-center hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
                    >
                        {sendMessageMutation.isPending ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                    </button>
                 
                </div>
            </div>
        </div>
    )
}