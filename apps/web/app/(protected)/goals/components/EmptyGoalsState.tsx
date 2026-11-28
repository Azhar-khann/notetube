'use client';

import { Video, TrendingUp, Calendar, Plus } from 'lucide-react';

interface EmptyGoalsStateProps {
  onCreateGoal: () => void;
}

export default function EmptyGoalsState({ onCreateGoal }: EmptyGoalsStateProps) {
  const features = [
    {
      icon: Video,
      title: 'Link Videos',
      description: 'Add videos from your library to each goal',
    },
    {
      icon: TrendingUp,
      title: 'Track Progress',
      description: 'Watch your progress update as you learn',
    },
    {
      icon: Calendar,
      title: 'Set Deadlines',
      description: 'Stay on track with target completion dates',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center  px-4">
 

      {/* Title */}
      <h2 className="text-2xl sm:text-3xl font-light text-gray-600 mb-3 text-center">
        Set Your Learning Goals
      </h2>

      {/* Description */}
      <p className="text-gray-500 text-center max-w-md mb-10 leading-relaxed">
        Goals help you stay focused on what matters. Link videos from your library
        to specific goals and track your progress as you watch and learn.
      </p>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10 w-full max-w-2xl">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="flex flex-col items-center text-center p-4 rounded-xl  "
          >
            <feature.icon className="w-6 h-6 text-gray-500 mb-2" strokeWidth={1.5} />
            <h3 className="text-sm font-medium text-gray-700 mb-1">{feature.title}</h3>
            <p className="text-xs text-gray-500">{feature.description}</p>
          </div>
        ))}
      </div>

      {/* CTA Button */}
      <button
        onClick={onCreateGoal}
        className="inline-flex items-center gap-2 px-6 py-3 button-color text-white rounded-full transition-colors font-medium hover:bg-orange-700"
      >
        <Plus className="w-5 h-5" />
        <span>Create Your First Goal</span>
      </button>

      {/* Subtle hint */}
      <p className="text-xs text-gray-400 mt-6">
        You can create as many goals as you like and update them anytime.
      </p>
    </div>
  );
}
