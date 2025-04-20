// components/EmptyMessages.tsx
import { MessageCircle, Book, Brain, PlayIcon } from 'lucide-react';

export function EmptyMessages() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[700px] text-center px-4 ">
      <h3 className="text-2xl font-normal mb-8">
        Welcome to Your <span className='text-red-800'>Youtube</span> Learning Assistant!
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
        <div className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors ">
          <PlayIcon className="h-8 w-8 mb-2 text-blue-500" />
          <h4 className="font-medium mb-2">Video Understanding</h4>
          <p className="text-sm text-gray-600">
            Ask questions about any part of the video you don&apos;t understand
          </p>
        </div>
        <div className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
          <Brain className="h-8 w-8 mb-2 text-purple-500" />
          <h4 className="font-medium mb-2">Deeper Analysis</h4>
          <p className="text-sm text-gray-600">
            Get detailed explanations and insights about specific topics
          </p>
        </div>
        <div className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
          <Book className="h-8 w-8 mb-2 text-green-500" />
          <h4 className="font-medium mb-2">Additional Resources</h4>
          <p className="text-sm text-gray-600">
            Discover related materials and sources to expand your knowledge
          </p>
        </div>
        <div className="flex flex-col items-center p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
          <MessageCircle className="h-8 w-8 mb-2 text-orange-500" />
          <h4 className="font-medium mb-2">Interactive Learning</h4>
          <p className="text-sm text-gray-600">
            Engage in conversations to clarify concepts and deepen understanding
          </p>
        </div>
      </div>
      <p className="mt-8 text-gray-600 max-w-md text-sm">
        Start by asking any question about the video content, and I&apos;ll help you understand it better!
      </p>
    </div>
  );
}