'use client'
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import { Library, FolderTree, PlayCircle, Plus } from 'lucide-react';
import CollectionCard from './components/CollectionCard';
import CategoryHeader from './components/CategoryHeader';
import AddVideoButton from '../../components/AddVideoButton';
import { fetchCategories } from './apiCalls';
import { IconBooks } from '@tabler/icons-react';
import { Category } from './types';

interface CategoryCollectionsWrapperProps {
  initialCategories: Category[];
}

export default function CategoryCollectionsWrapper({ initialCategories }: CategoryCollectionsWrapperProps) {
  const { getToken } = useAuth();

  // Progress bar animation
  const [isLoaded, setIsLoaded] = useState(false);

  // Fetch learning categories using React Query with initial data
  const { data: categories = initialCategories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchCategories(token);
    },
    initialData: initialCategories,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Trigger progress bar animation on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 200);
    
    return () => clearTimeout(timer);
  }, []);

  // Empty State - No Categories
  if (!isLoading && categories.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[600px] mt-14">
        <div className="max-w-4xl px-6 text-center">
          {/* Icon */}
          <div className="mb-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto">
              <IconBooks className="w-12 h-12 text-gray-600" strokeWidth={1.5} />
            </div>
          </div>

          {/* Heading */}
          <h2 className="text-2xl font-medium font-serif text-gray-600 mb-3">
            Organize Your Learning
          </h2>

          {/* Description */}
          <p className="text-gray-600 mb-12 leading-relaxed max-w-xl mx-auto">
            Keep all your learning resources in one place. Stay organized and track your progress effectively.
          </p>

          {/* How It Works */}
          <div className="mb-12">
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-6">
              How It Works
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Step 1 */}
              <div className="text-center">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <FolderTree className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
                </div>
                <h4 className="font-medium text-gray-800 mb-2">Create Categories</h4>
                <p className="text-sm text-gray-600">
                  Organize your learning by creating categories for different topics or subjects.
                </p>
              </div>

              {/* Step 2 */}
              <div className="text-center">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Library className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
                </div>
                <h4 className="font-medium text-gray-800 mb-2">Add Collections</h4>
                <p className="text-sm text-gray-600">
                  Group related content by creating collections within your categories.
                </p>
              </div>

              {/* Step 3 */}
              <div className="text-center">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <PlayCircle className="w-6 h-6 text-gray-600" strokeWidth={1.5} />
                </div>
                <h4 className="font-medium text-gray-800 mb-2">Import Videos</h4>
                <p className="text-sm text-gray-600">
                  Add videos from YouTube to your collections and start learning.
                </p>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="pt-2">
            <p className="text-sm text-gray-600 mb-4">
              Get started by adding your first video
            </p>
            <AddVideoButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Categories */}
      <div className="space-y-24 mt-16">
        {categories.map((category) => (
          <div key={category.id}>
            
            {/* Category Header Component */}
            <CategoryHeader
              category={category}
            />

            {/* Collections Grid or Empty State */}
            {category.collections.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2  xl:grid-cols-3 gap-5 mb-8">
                {category.collections.map((collection) => (
                  <CollectionCard
                    key={collection.id}
                    collection={collection}
                    isLoaded={isLoaded}
                  />
                ))}
              </div>
            ) : (
              /* Empty State for Category without Collections */
              <div className="flex flex-col items-center justify-center py-10 px-6 ">
                <div className="w-14 h-14 rounded-full  flex items-center justify-center mb-4">
                  <Library className="w-8 h-8 text-gray-500" strokeWidth={2} />
                </div>
                <h3 className="text-base font-medium text-gray-600 mb-3">
                  No collections yet
                </h3>
                <p className="text-sm text-gray-500 mb-6 text-center max-w-md">
                  Start organizing your learning by adding a collection to this category. Collection helps you group related videos together.
                </p>
                <button 
                  onClick={() => {
                    // Trigger the add collection modal from CategoryHeader
                    const addButton = document.querySelector(`[data-category-id="${category.id}"] button[data-add-collection]`) as HTMLButtonElement;
                    addButton?.click();
                  }}
                  className="flex items-center gap-2 px-4 py-2 button-color text-white rounded-full text-sm font-medium hover:border-gray-400 hover:bg-orange-700 transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.5} />
                  Add Collection
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}