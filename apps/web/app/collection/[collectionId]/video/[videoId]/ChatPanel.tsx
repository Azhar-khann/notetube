'use client'
import { IconBrain } from '@tabler/icons-react';
import { ChatInput } from './components/ChatInput';
import { Messages } from './components/messages';



export default function ChatPanel() {
  return (
    <div className="h-full">
      {/* Header */}
      <div className="p-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-2xl  flex items-center justify-center">
            <IconBrain className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-medium text-gray-600 leading-tight">AI Learning Assistant</h3>
            <div className="text-xs text-gray-500">Ask questions about the video content.</div>
          </div>
        </div>
      </div>
      
      {/* Messages Area */}
      <div className='h-full'>
        <Messages />
      </div>
      
      {/* Input Area */}
      <div className='h-full'>
        <ChatInput />
      </div>
    </div>
  );
}