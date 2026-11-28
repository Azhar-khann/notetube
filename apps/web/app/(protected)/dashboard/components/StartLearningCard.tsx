import { Play, Library, Plus } from "lucide-react";
import { auth } from '@clerk/nextjs/server';
import { Collection } from "@/app/types";
import { formatRelativeTime, formatDuration } from "@/lib/utils";
import Link from "next/link";

const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || '';

export default async function StartLearningCard() {
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) {
    throw new Error('Unauthorized - no auth token');
  }

  const response = await fetch(`${baseUrl}/user/collections/current`, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  let collection: Collection | null = null;

  if (response.status === 404) {
    collection = null;
  } else if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      `Failed to fetch current collection (${response.status}): ${errorData.message || response.statusText}`
    );
  } else {
    collection = await response.json();
  }

  // Truncate title if too long (more than 50 characters)
  const truncateTitle = (title: string, maxLength: number = 50) => {
    return title.length > maxLength ? title.substring(0, maxLength) + "..." : title;
  };

  // If no current collection, show different UI
  if (!collection || !collection.lastWatchedVideo) {
    return (
      <div className=" rounded-2xl p-6 ">
        <div className="flex flex-col items-center justify-center py-8">
          <div className="w-16 h-16 flex items-center justify-center mb-4">
            <Library className="w-10 h-10 text-gray-600" strokeWidth={2}/>
          </div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Start Your Learning Journey</h3>
          <p className="text-gray-500 text-center mb-4 max-w-sm">
            You haven&apos;t started learning anything yet.
          </p>
          <p className="text-gray-500 text-center mb-6 max-w-sm text-sm">
            Add videos in <Link href="/library" className="text-orange-500 hover:text-orange-600 font-medium">My Library</Link> to get started with creating your own YouTube library 👇
          </p>
          <Link href="/library" className="button-color hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-full transition-colors duration-200 flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Start Learning
          </Link>
        </div>
      </div>
    );
  }

  // Calculate overall collection progress
  const overallProgress = (collection.completedVideos / collection.videoCount) * 100;
  
  // Calculate current video progress (convert seconds to percentage)
  const videoProgress = (collection.lastWatchedVideo.watchProgress / collection.lastWatchedVideo.duration) * 100;


  // Calculate completion date (1 video per day)
  const calculateCompletionDate = () => {
    const remainingVideos = collection.videoCount - collection.completedVideos;
    const today = new Date();
    const completionDate = new Date(today);
    completionDate.setDate(today.getDate() + remainingVideos);
    
    return completionDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  // Get motivating message based on completion percentage
  const getMotivatingMessage = () => {
    const completionPercentage = (collection.completedVideos / collection.videoCount) * 100;
    
    if (completionPercentage <= 33) {
      return "Great start! Keep up the progress and you'll get there. 🚀";
    } else if (completionPercentage <= 66) {
      return "You're building great momentum! Stay consistent! 💪";
    } else if (completionPercentage <= 94) {
      return "You're almost there! The finish line is in sight! 🏆";
    }
    else {
      return "You completed this video! 🎉 Time to start learning something new";
    }
  };

  // UI for when there's an active collection
  return (
    <div className="background p-6 ">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <span className="text-blue-600 text-lg">🎯</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 line-clamp-1" title={collection.title}>
              {collection.title}
            </h3>
            <p className="text-sm text-gray-500">
              {collection.videoCount} videos, {collection.completedVideos} completed
            </p>
          </div>
        </div>
        <div className="bg-green-100 rounded-full px-3 py-1">
          <span className="text-green-700 text-sm font-medium">
            {Math.round(overallProgress)}%
          </span>
        </div>
      </div>

      <div className="mb-4">
        <p className="text-sm text-gray-500 mb-4">
          Last activity: {formatRelativeTime(collection.lastActivity)}
        </p>
        
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-gray-600">1 video per day</span>
        </div>
        <p className="text-sm text-gray-500">Complete on {calculateCompletionDate()}</p>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
            <span className="text-green-600 text-xs">+</span>
          </div>
          <span className="text-sm font-medium text-gray-900">Today&apos;s lesson</span>
        </div>
        
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-blue-500 text-sm">📚</span>
            <span className="text-sm text-gray-700 font-medium" title={collection.lastWatchedVideo.title}>
              {truncateTitle(collection.lastWatchedVideo.title, 40)}
            </span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-500">
              {formatDuration(collection.lastWatchedVideo.watchProgress)} of {formatDuration(collection.lastWatchedVideo.duration)} watched
            </span>
            <span className="text-xs text-gray-500">
              {Math.round(videoProgress)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div className="bg-yellow-600/70 h-2 rounded-full" style={{ width: `${videoProgress}%` }}></div>
          </div>
        </div>
      </div>

      
      <Link 
        href={`/collection/${collection.id}/video/${collection.lastWatchedVideo.id}`}
        className="w-56 button-color hover:bg-orange-600 text-white font-bold py-4 px-4 rounded-full transition-colors duration-200 flex items-center justify-center gap-2 mx-auto"
      >
        <Play className="w-5 h-5" fill="white"/>
        Continue Learning
      </Link>

      <div className="mt-6">
        <p className="text-sm text-gray-600 font-normal text-center">
          {getMotivatingMessage()}
        </p>
      </div>
    </div>
  );
}
