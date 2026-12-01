'use client'
import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { addPlaylist, addVideo, fetchCategories } from '../library/apiCalls';
import { Category, Collection } from '../library/types';
import { useToast } from '@/app/external/hooks/use-toast';
import DemoDisabled from '@/app/components/DemoDisabled';
import { DEMO_MODE, DEMO_TOOLTIPS } from '@/lib/demo';

interface AddContentProps {
    contentType: 'video' | 'playlist';
    link: string;
    className?: string;
}

export default function AddContent({ contentType, link, className }: AddContentProps) {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [showDropdown, setShowDropdown] = useState(false);
    const [, setSelectedId] = useState('');
    const [categories, setCategories] = useState<Category[]>([]);
    const [collections, setCollections] = useState<Collection[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Fetch categories or collections when dropdown opens
    useEffect(() => {
        const loadData = async () => {
            if (showDropdown && (categories.length === 0 && collections.length === 0)) {
                setIsLoading(true);
                try {
                    const cachedCategories = queryClient.getQueryData<Category[]>(['categories']);
                    
                    if (cachedCategories) {
                        setCategories(cachedCategories);
                        // Extract all collections from categories for video selection
                        if (contentType === 'video') {
                            const allCollections = cachedCategories.flatMap(cat => cat.collections);
                            setCollections(allCollections);
                        }
                    } else {
                        const fetchedCategories = await fetchCategories();
                        setCategories(fetchedCategories);
                        queryClient.setQueryData(['categories'], fetchedCategories);
                        
                        if (contentType === 'video') {
                            const allCollections = fetchedCategories.flatMap(cat => cat.collections);
                            setCollections(allCollections);
                        }
                    }
                } catch {
                    toast({
                        title: "Error",
                        description: "Failed to load data.",
                        variant: "destructive",
                    });
                } finally {
                    setIsLoading(false);
                }
            }
        };

        loadData();
    }, [showDropdown, categories.length, collections.length, queryClient, toast, contentType]);

    // Add content mutation
    const addContentMutation = useMutation({
        mutationFn: async (id: string) => {
            if (contentType === 'playlist') {
                return addPlaylist({
                    youtubePlaylistLink: link,
                    categoryId: id,
                });
            } else {
                return addVideo({
                    youtubeVideoLink: link,
                    collectionId: id,
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            queryClient.invalidateQueries({ queryKey: ['recommendedContent'] });
            toast({
                title: "Success",
                description: `${contentType === 'video' ? 'Video' : 'Playlist'} added successfully.`,
            });
            setShowDropdown(false);
        },
        onError: (error) => {
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : `Failed to add ${contentType}.`,
                variant: "destructive",
            });
        }
    });

    const handleSelect = (id: string) => {
        setSelectedId(id);
        addContentMutation.mutate(id);
    };

    const getSubjectColorClasses = (subject: string) => {
        const colorMap = {
            mathematics: 'bg-yellow-500/10 text-yellow-700',
            science: 'bg-blue-400/10 text-blue-600',
            engineering: 'bg-emerald-500/10 text-emerald-600',
            'social science': 'bg-rose-500/10 text-rose-600',
            humanities: 'bg-orange-500/10 text-orange-600',
            'computer science': 'bg-violet-500/10 text-violet-600',
        };
        return colorMap[subject.toLowerCase() as keyof typeof colorMap] || 'bg-gray-100 text-gray-600';
    };

    return (
        <div className="relative">
            <button
                onClick={() => setShowDropdown(!showDropdown)}
                disabled={addContentMutation.isPending}
                className={className || "p-1.5 rounded-full bg-[#eceae6] hover:bg-[#e0ded9] text-[#797e8b] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"}
            >
                {addContentMutation.isPending ? (
                    <div className="w-4 h-4 border-2 border-[#797e8b] border-t-transparent rounded-full animate-spin" />
                ) : (
                    <Plus className="w-4 h-4" strokeWidth={2.5} />
                )}
            </button>

            {showDropdown && (
                <>
                    <div 
                        className="fixed inset-0 z-10" 
                        onClick={() => setShowDropdown(false)} 
                    />
                    <div className="absolute right-0 top-full mt-2 bg-[#fbf6ec] border border-gray-200 rounded-2xl shadow-lg min-w-[220px] max-w-[280px] z-20">
                        <div className="px-3 py-2 border-b border-gray-200">
                            <p className="text-xs font-semibold text-gray-700">
                                Select {contentType === 'video' ? 'Collection' : 'Category'}
                            </p>
                            {/* Picking one adds the video, so the read-only demo lists them but adds nothing. */}
                            {DEMO_MODE && <p className="mt-0.5 text-[11px] text-gray-500">{DEMO_TOOLTIPS.addVideo}</p>}
                        </div>
                        <div className="max-h-64 overflow-y-auto p-2">
                            {isLoading ? (
                                <div className="px-4 py-3 text-sm text-gray-500 text-center">
                                    <div className="w-5 h-5 border-2 border-gray-300 border-t-orange-500 rounded-full animate-spin mx-auto" />
                                </div>
                            ) : contentType === 'playlist' ? (
                                // Show categories for playlist
                                categories.length === 0 ? (
                                    <div className="px-4 py-3 text-sm text-gray-500 text-center">
                                        No categories available
                                    </div>
                                ) : (
                                    categories.map((category) => (
                                        <DemoDisabled key={category.id} tooltip={DEMO_TOOLTIPS.addVideo} className="flex w-full">
                                        <button
                                            onClick={() => handleSelect(category.id)}
                                            className="w-full py-3 px-3 rounded-full text-left hover:bg-orange-100 transition-colors flex items-center justify-between"
                                        >
                                            <div className="flex items-center gap-2">
                                                <div
                                                    className="w-3 h-3 rounded-full"
                                                    style={{ backgroundColor: category.color }}
                                                />
                                                <span className="text-sm font-medium text-gray-700">{category.name}</span>
                                            </div>
                                        </button>
                                        </DemoDisabled>
                                    ))
                                )
                            ) : (
                                // Show collections for video (grouped by category)
                                collections.length === 0 ? (
                                    <div className="px-4 py-3 text-sm text-gray-500 text-center">
                                        No collections available
                                    </div>
                                ) : (
                                    categories.map((category) => {
                                        const categoryCollections = category.collections;
                                        if (categoryCollections.length === 0) return null;
                                        
                                        return (
                                            <div key={category.id} className="mb-2">
                                                <div className="px-3 py-1.5 text-[10px] font-semibold text-gray-500 uppercase">
                                                    {category.name}
                                                </div>
                                                {categoryCollections.map((collection) => (
                                                    <DemoDisabled key={collection.id} tooltip={DEMO_TOOLTIPS.addVideo} className="flex w-full">
                                                    <button
                                                        onClick={() => handleSelect(collection.id)}
                                                        className="w-full py-2.5 px-3 rounded-full text-left hover:bg-orange-100 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                                            <span className="text-sm text-gray-700 font-medium truncate">
                                                                {collection.title}
                                                            </span>
                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${getSubjectColorClasses(collection.subject)} flex-shrink-0`}>
                                                                {collection.subject}
                                                            </span>
                                                        </div>
                                                    </button>
                                                    </DemoDisabled>
                                                ))}
                                            </div>
                                        );
                                    })
                                )
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}