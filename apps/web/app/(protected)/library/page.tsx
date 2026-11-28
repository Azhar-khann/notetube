import CategoryCollectionsWrapper from './CategoryCollectionsWrapper';
import SearchModal from './components/SearchModal';
import AddCategoryButton from './components/AddCategoryButton';
import ReorderCategoriesButton from './components/ReorderCategoriesButton';
import AddVideoButton from '../../components/AddVideoButton';
import { auth } from '@clerk/nextjs/server';
import { fetchCategories } from './apiCalls';
import { Category } from './types';
import { Library } from 'lucide-react';

export default async function LearningsPage() {
    // Get auth token from Clerk on the server
    const { getToken } = await auth();
    const token = await getToken();
    
    // Fetch initial categories
    let initialCategories: Category[] = [];
    
    try {
        initialCategories = await fetchCategories(token!);
    } catch (error) {
        console.error('Failed to fetch categories:', error);
    }

    return (
        <div className="min-h-screen">
            <div className="mx-auto px-4 sm:px-6 py-4 sm:py-6 md:py-8 max-w-7xl ">
                
                {/* Header */}
                <div className="mb-4 md:mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0">
                        {/* Title Section */}
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <Library className='w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10' color="#5b5b5b" strokeWidth={2}/>
                                <h1 className="text-[#5b5b5b] text-2xl md:text-[1.8rem] font-medium">My Library</h1>
                            </div>
                            <p className="text-gray-500 text-xs sm:text-sm">Organize videos across categories and collections.</p>
                        </div>

                        {/* Action Icons */}
                        <div className="flex items-center gap-2 sm:gap-3 self-end sm:self-auto">
                            {/* Search */}
                            <SearchModal />

                            {/* Reorder Categories */}
                            <ReorderCategoriesButton initialCategories={initialCategories} />

                            {/* New Category */}
                            <AddCategoryButton />

                            {/* Add Video */}
                            <AddVideoButton />
                        </div>
                    </div>
                </div>

                {/* Divider Line */}
                <hr className="border-t border-gray-200 mb-4 md:mb-6" />

                {/* Category Collections Wrapper Component */}
                <CategoryCollectionsWrapper initialCategories={initialCategories} />
            </div>
        </div>
    );
}