'use client'
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Category } from '../types';
import Link from 'next/link';


export default function SearchModal() {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const queryClient = useQueryClient();

    // Get cached categories data
    const categories = queryClient.getQueryData<Category[]>(['categories']) || [];

    // Filter collections based on search term
    const filteredResults = categories.flatMap(category => 
        category.collections
            .filter(collection =>
                collection.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                collection.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                collection.subject.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .map(collection => ({
                ...collection,
                categoryName: category.name
            }))
    );

    const handleOpen = () => {
        setIsOpen(true);
    };

    const handleClose = () => {
        setIsOpen(false);
        setSearchTerm('');
    };

    const getSubjectColorClasses = (subject: string) => {
        const colorMap = {
            mathematics: 'bg-yellow-500/10 text-yellow-600',
            science: 'bg-blue-400/10 text-blue-500',
            engineering: 'bg-emerald-500/10 text-emerald-500',
            'social science': 'bg-rose-500/10 text-rose-500',
            humanities: 'bg-orange-500/10 text-orange-600',
            'computer science': 'bg-violet-500/10 text-violet-500',
        };
        return colorMap[subject.toLowerCase() as keyof typeof colorMap] || 'bg-gray-50 text-gray-600';
    };

    return (
        <>
            {/* Search Button */}
            <div className="relative group">
                <button 
                    onClick={handleOpen}
                    className="p-2.5 rounded-full border border-gray-300 hover:border-yellow-600 hover:bg-yellow-50 text-gray-700 hover:text-yellow-700 transition-colors"
                >
                    <Search className="w-5 h-5" strokeWidth={2} />
                </button>
                <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 px-3 py-1 bg-gray-800 text-white text-xs rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    Search collections
                </div>
            </div>

            {/* Search Modal */}
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black/20 backdrop-blur-[1px] flex items-start justify-center z-10 pt-20"
                    onClick={handleClose}
                >
                    <div 
                        className="w-full max-w-2xl mx-4 flex flex-col gap-3"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Search Bar - Separated */}
                        <div className="bg-[#faf6ee] rounded-full shadow-2xl ">
                            <div className="p-5">
                                <div className="flex items-center gap-3">
                                    <Search className="w-5 h-5 text-yellow-700/60" strokeWidth={2.5} />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="Search collections..."
                                        className="flex-1 bg-transparent outline-none text-gray-800 placeholder:text-gray-500/60 font-medium"
                                        autoFocus
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Search Results - Separated */}
                        {searchTerm.trim() !== '' && (
                            <div className="bg-[#faf6ee] rounded-2xl shadow-2xl  max-h-[calc(80vh-100px)] overflow-hidden flex flex-col">
                                <div className="flex-1 overflow-y-auto p-4">
                                    {filteredResults.length === 0 ? (
                                        <div className="text-center py-16 text-gray-500">
                                            <p className="text-sm">No collections found matching &quot;{searchTerm}&quot;</p>
                                        </div>
                                    ) 
                                    : 
                                    (
                                    <div className="space-y-2">
                                        {filteredResults.map((collection) => (
                                            <Link
                                                key={collection.id}
                                                href={
                                                    // Same target as CollectionCard: the last watched video, or the collection page
                                                    collection.lastWatchedVideo
                                                        ? `/collection/${collection.id}/video/${collection.lastWatchedVideo.id}`
                                                        : `/collection/${collection.id}`
                                                }
                                                onClick={handleClose}
                                                className="block p-4 rounded-2xl border border-transparent hover:bg-[#fcfaf573] hover:border-yellow-500/75 transition-all cursor-pointer group"
                                            >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1.5">
                                                        <h3 className="font-semibold text-gray-800 group-hover:text-yellow-700 text-sm">
                                                            {collection.title}
                                                        </h3>
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getSubjectColorClasses(collection.subject)}`}>
                                                            {collection.subject}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-600 mb-2 line-clamp-1">
                                                        {collection.description}
                                                    </p>
                                                    <div className="flex items-center gap-2 text-[11px] text-gray-500">
                                                        <span>{collection.videoCount} videos</span>
                                                        <span>•</span>
                                                        <span>{collection.completedVideos} done</span>
                                                        {collection.overallQuizScore && collection.overallQuizScore > 0 && (
                                                            <>
                                                                <span>•</span>
                                                                <span className="text-green-600 font-semibold">
                                                                    {collection.overallQuizScore}%
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            </Link>
                                        ))}
                                    </div>
                                    )}
                                </div>

                               
                            </div>
                        )}

                        {/* Empty state when no search term */}
                        {searchTerm.trim() === '' && (
                            <div className="bg-[#faf6ee] rounded-2xl  p-8">
                                <div className="text-center py-8 text-gray-500">
                                    <Search className="w-12 h-12 mx-auto mb-4 text-yellow-600/20" strokeWidth={1.5} />
                                    <p className="text-sm font-medium">Start typing to search collections...</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}