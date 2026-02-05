import { IconTargetArrow } from '@tabler/icons-react';
import { auth } from '@clerk/nextjs/server';
import GoalsContent from './GoalsContent';
import { fetchGoals } from './apiCalls';
import { Goal } from './types';

export default async function GoalsPage() {
  // Get auth token from Clerk on the server
  const { getToken } = await auth();
  const token = await getToken();

  // Fetch initial data
  let initialGoals: Goal[] = [];

  try {
    initialGoals = await fetchGoals(token!);
  } catch (error) {
    console.error('Failed to fetch initial data:', error);
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 sm:pr-6 sm:pl-8 py-6 sm:py-8 md:py-12">
        <div className="max-w-7xl mx-auto">
          {/* Header - Centered */}
          <div className="text-center ">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-stone-100 text-gray-600 rounded-full text-xs sm:text-sm font-medium mb-3 sm:mb-4">
              <IconTargetArrow size={16} strokeWidth={1.5} />
              {initialGoals.length} Goals
            </div>

            <h1 className="text-2xl sm:text-3xl text-gray-600 font-serif font-light mb-4 sm:mb-5 md:mb-6">
             My Learning Goals
            </h1>

            <div className="w-16 sm:w-20 md:w-24 mt-2 sm:mt-3 h-0.5 sm:h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full"></div>
          </div>

          {/* Pass server-fetched data to client component */}
          <GoalsContent initialGoals={initialGoals} />
        </div>
      </div>
    </div>
  );
}
