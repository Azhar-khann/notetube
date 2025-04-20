import React from 'react';
import { ArrowRight, Search, Sparkles } from 'lucide-react';

interface LoaderProps {
  type: 'checking' | 'generating';
}

const Loader = ({ type }: LoaderProps) => {
  const config = {
    checking: {
      title: 'Checking for Existing Quiz',
      description: 'Please wait while we check for your quiz',
      steps: [
        'Connecting to system',
        'Verifying quiz status'
      ],
      icon: Search,
      bottomMessage: 'This will only take a moment'
    },
    generating: {
      title: 'Generating Your Quiz',
      description: 'Please wait while we prepare your questions',
      steps: [
        'Analyzing difficulty level',
        'Generating questions',
        'Preparing quiz interface'
      ],
      icon: Sparkles,
      bottomMessage: 'This might take anywhere from 30 seconds to 8 minutes, depending on the video length.'
    }
  }[type];

  const Icon = config.icon;

  return (
    <div className="min-h-screen flex py-28 justify-center">
      <div className="w-full max-w-md mx-auto p-8">
        <div className="relative p-8 rounded-2xl bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
          {/* Top accent line */}
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2">
            <div className="h-1 w-24 bg-gradient-to-r from-blue-500/0 via-blue-500/80 to-blue-500/0 rounded-full" />
          </div>

          {/* Icon and progress container */}
          <div className="mb-8 relative">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-2 border-gray-50">
                <div className="absolute top-0 left-0 w-full h-full rounded-full border-2 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent animate-spin-slow" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Icon className="w-8 h-8 text-gray-800" />
              </div>
            </div>
          </div>

          {/* Text content */}
          <div className="space-y-6 text-center">
            <div className="space-y-2">
              <h2 className="text-xl font-medium text-gray-800">
                {config.title}
              </h2>
              <p className="text-sm text-gray-500">
                {config.description}
              </p>
            </div>

            {/* Progress steps */}
            <div className="space-y-3">
              {config.steps.map((step, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between py-1 px-4 rounded-lg bg-gray-50 opacity-0 animate-fade-in"
                  style={{ animationDelay: `${index * 0.2}s` }}
                >
                  <span className="text-sm text-gray-600 font-medium">
                    {step}
                  </span>
                  <ArrowRight className="w-4 h-4 text-blue-500 animate-pulse" />
                </div>
              ))}
            </div>

            {/* Linear progress bar */}
            <div className="h-[2px] w-full bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500/80 animate-progress-bar" />
            </div>
          </div>

          {/* Bottom message */}
          <p className="text-center text-sm text-gray-400 mt-4">
            {config.bottomMessage}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Loader;