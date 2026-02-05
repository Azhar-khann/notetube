import { PlayCircle, Trophy, Lightbulb, BookCheck} from 'lucide-react';
import AddVideoButton from '../../components/AddVideoButton';
import { fetchCollection } from './apiCalls';
import { auth } from '@clerk/nextjs/server';

interface CollectionPageProps {
  params: {
    collectionId: string;
  };
}

// Helper function to get subject color
const getSubjectColor = (subject: string) => {
  const colorMap: Record<string, string> = {
    'mathematics': 'bg-blue-500',
    'science': 'bg-yellow-500',
    'engineering': 'bg-green-500',
    'social science': 'bg-red-500',
    'humanities': 'bg-orange-500',
    'computer science': 'bg-violet-500',
  };
  return colorMap[subject.toLowerCase()] || 'bg-gray-500';
};

const getSubjectTextColor = (subject: string) => {
  const colorMap: Record<string, string> = {
    'mathematics': 'text-blue-600',
    'science': 'text-yellow-600',
    'engineering': 'text-green-600',
    'social science': 'text-red-600',
    'humanities': 'text-orange-600',
    'computer science': 'text-violet-600',
  };
  return colorMap[subject.toLowerCase()] || 'text-gray-700';
};

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { collectionId } = params;

  // Get auth token
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-600">Unauthorized - no auth token</p>
      </div>
    );
  }

  // Fetch collection data
  let collection;
  try {
    collection = await fetchCollection(token, collectionId);
  } catch (error) {
    console.error('Failed to fetch collection:', error);
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-red-600">Failed to load collection</p>
      </div>
    );
  }

  // Empty state - no videos in collection
  return (
    <div className="">
      <div className="max-w-4xl mx-auto px-6 py-3">
        
        {/* Collection Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-stone-100 rounded-full mb-4">
            <div className={`w-2 h-2 rounded-full ${getSubjectColor(collection.subject)}`}></div>
            <span className={`text-xs font-medium ${getSubjectTextColor(collection.subject)}`}>
              {collection.subject}
            </span>
          </div>
          <h1 className="text-3xl font-serif font-medium text-gray-600 mb-3">
            {collection.title}
          </h1>
          <p className="text-gray-500 text-sm max-w-2xl mx-auto">
            {collection.description || 'Start building your learning collection'}
          </p>
        </div>

        {/* Empty State */}
        <div className="flex flex-col items-center justify-center">
          
          {/* Icon */}
          <div className="mb-4">
            <div className="w-20 h-20 rounded-full  flex items-center justify-center">
              <PlayCircle className="w-10 h-10 text-gray-500" strokeWidth={1} />
            </div>
          </div>

          {/* Heading */}
          <h2 className="text-2xl font-medium font-serif text-gray-600 mb-3">
            No videos yet
          </h2>

          {/* Description */}
          <p className="text-gray-500 mb-6 text-center max-w-md leading-relaxed">
            Add your first video to start learning. Track your progress, take quizzes, and master the content at your own pace.
          </p>

          {/* Benefits Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 w-full max-w-2xl">
            
            {/* Notes & Breakdowns */}
            <div className="text-center p-6 ">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookCheck className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
              </div>
              <h3 className="font-medium text-gray-700 mb-2">Retain Knowledge</h3>
              <p className="text-sm text-gray-500">
                Smart notes and intelligent breakdowns
              </p>
            </div>

            {/* AI Assistant */}
            <div className="text-center p-6 ">
              <div className="w-12 h-12 rounded-full  flex items-center justify-center mx-auto mb-4">
                <Lightbulb className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
              </div>
              <h3 className="font-medium text-gray-700 mb-2">AI Assistant</h3>
              <p className="text-sm text-gray-500">
                Get help while you watch and learn
              </p>
            </div>

            {/* Track Progress */}
            <div className="text-center p-6 ">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
              </div>
              <h3 className="font-medium text-gray-700 mb-2">Track Progress</h3>
              <p className="text-sm text-gray-500">
                Monitor your learning journey
              </p>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-4">
              Ready to get started?
            </p>
            <AddVideoButton variant="button" collectionId={collectionId} />
          </div>
        </div>

        {/* Bottom Tip */}
        <div className="mt-8 p-4">
          <p className="text-sm text-gray-600 text-center flex items-center justify-center gap-2">
            <Lightbulb className="w-4 h-4 text-yellow-600" />
            <span className="font-medium">Tip:</span> You can add single videos or entire YouTube playlists to quickly build your collection
          </p>
        </div>
      </div>
    </div>
  );
}