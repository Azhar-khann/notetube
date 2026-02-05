'use client'
import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X, CirclePlus, ChevronDown, Check, Sparkles, Loader2 } from 'lucide-react';
import { IconPlus } from '@tabler/icons-react';
import { addVideo, addPlaylist, fetchUser, fetchCategories } from '../(protected)/library/apiCalls';
import { Category, AddVideoFormData, AddPlaylistFormData } from '../(protected)/library/types';
import { User } from '@/app/types';
import { useToast } from '@/app/external/hooks/use-toast';
import UpgradeModal from '@/app/components/UpgradeModal';
import { useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';


type ContentType = 'video' | 'playlist';

interface AddVideoButtonProps {
    variant?: 'icon' | 'button' | 'sidebar';
    className?: string;
    collectionId?: string;
    expanded?: boolean;
}

export default function AddVideoButton({ variant = 'icon', className, collectionId, expanded }: AddVideoButtonProps) {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { getToken } = useAuth();
    const router = useRouter();
    const [showModal, setShowModal] = useState(false);
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [upgradeReason, setUpgradeReason] = useState<'video-limit' | 'playlist-access' | 'general-upgrade'>('video-limit');
    const [showDropdown, setShowDropdown] = useState(false);
    const [contentType, setContentType] = useState<ContentType>('video');
    const [mounted, setMounted] = useState(false);
    
    const [videoLink, setVideoLink] = useState('');
    const [playlistLink, setPlaylistLink] = useState('');
    const [selectedCollectionId, setSelectedCollectionId] = useState('');
    const [selectedCategoryId, setSelectedCategoryId] = useState('');

    // Ensure component is mounted (for portal)
    useEffect(() => {
        setMounted(true);
    }, []);

    // Fetch user data - REQUIRED
    const { data: user, isLoading: isUserLoading, error: userError } = useQuery<User>({
        queryKey: ['user'],
        queryFn: async () => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return fetchUser(token);
        },
        retry: 3,
        staleTime: 5 * 60 * 1000,
    });

    // Fetch categories
    const { data: categories = [] } = useQuery<Category[]>({
        queryKey: ['categories'],
        queryFn: async () => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return fetchCategories(token);
        },
        staleTime: 5 * 60 * 1000,
    });

    // Calculate these values (even if user is loading/error, to maintain hook order)
    const isFreeUser = user?.subscription === 'free';
    const hasReachedLimit = isFreeUser && (user?.videosAdded || 0) >= 1;
    const canAddPlaylist = !isFreeUser;

    // Validation - only link is required
    const isFormValid = useMemo(() => {
        if (contentType === 'video' && !videoLink.trim()) return false;
        if (contentType === 'playlist' && !playlistLink.trim()) return false;
        return true;
    }, [contentType, videoLink, playlistLink]);

    // Determine if we should show the dropdown
    const shouldShowDropdown = !collectionId;

    // Add video mutation
    const addVideoMutation = useMutation({
        mutationFn: async (data: AddVideoFormData) => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return addVideo(token, data);
        },
        onSuccess: (response) => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            queryClient.invalidateQueries({ queryKey: ['collection-videos', response.collectionId] });
            queryClient.invalidateQueries({ queryKey: ['user'] });
            
            toast({
                title: "Success",
                description: "Video added successfully. Redirecting...",
            });
            
            handleClose();
            
            // Route to the video page
            router.push(`/collection/${response.collectionId}/video/${response.videoId}`);
        },
        onError: (error) => {
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to add video.",
                variant: "destructive",
            });
        }
    });

    // Add playlist mutation
    const addPlaylistMutation = useMutation({
        mutationFn: async (data: AddPlaylistFormData) => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return addPlaylist(token, data);
        },
        onSuccess: (response) => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            queryClient.invalidateQueries({ queryKey: ['user'] });
            
            // Invalidate collection-videos for the target collection
            if (response.videosAdded > 0) {
                queryClient.invalidateQueries({ queryKey: ['collection-videos', response.collectionId] });
            }
            
            toast({
                title: "Success",
                description: "Playlist added successfully. Redirecting to first video...",
            });
            
            handleClose();
            
            // Route to the first video in the playlist
            router.push(`/collection/${response.collectionId}/video/${response.videoId}`);
        },
        onError: (error) => {
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to add playlist.",
                variant: "destructive",
            });
        }
    });

    const handleAddVideo = () => {
        // Check if free user has reached limit
        if (hasReachedLimit) {
            setUpgradeReason('video-limit');
            setShowUpgradeModal(true);
            return;
        }
        setShowModal(true);
    };

    const handleSave = () => {
        if (!isFormValid) return;

        if (contentType === 'video') {
            addVideoMutation.mutate({
                youtubeVideoLink: videoLink,
                collectionId: collectionId || selectedCollectionId || undefined,
                categoryId: !collectionId && !selectedCollectionId ? selectedCategoryId || undefined : undefined,
            });
        } else if (contentType === 'playlist') {
            addPlaylistMutation.mutate({
                youtubePlaylistLink: playlistLink,
                collectionId: collectionId || selectedCollectionId || undefined,
                categoryId: !collectionId && !selectedCollectionId ? selectedCategoryId || undefined : undefined,
            });
        }
    };

    const handleClose = () => {
        setVideoLink('');
        setPlaylistLink('');
        setSelectedCollectionId('');
        setSelectedCategoryId('');
        setContentType('video');
        setShowModal(false);
        setShowDropdown(false);
    };

    const handleContentTypeChange = (type: ContentType) => {
        // Check if user is trying to select playlist
        if (type === 'playlist' && !canAddPlaylist) {
            setUpgradeReason('playlist-access');
            setShowUpgradeModal(true);
            return;
        }

        setContentType(type);
        if (type === 'video') {
            setPlaylistLink('');
        } else {
            setVideoLink('');
        }
    };

    const handleSelectCategory = (categoryId: string) => {
        setSelectedCategoryId(categoryId);
        setSelectedCollectionId('');
        setShowDropdown(false);
    };

    const handleSelectCollection = (collectionId: string) => {
        setSelectedCollectionId(collectionId);
        setSelectedCategoryId('');
        setShowDropdown(false);
    };

    const getSelectedName = () => {
        // Check collection first
        if (selectedCollectionId) {
            for (const category of categories) {
                const collection = category.collections.find(c => c.id === selectedCollectionId);
                if (collection) return collection.title;
            }
        }
        
        // Then check category
        if (selectedCategoryId) {
            const category = categories.find(c => c.id === selectedCategoryId);
            return category?.name || 'Choose a category or collection';
        }
        
        return 'Choose a category or collection';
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

    const isPending = addVideoMutation.isPending || addPlaylistMutation.isPending;

    // Loading/error states
    if (isUserLoading) {
        if (variant === 'sidebar') {
            return (
                <button className={`group w-full transition-all duration-200 ${
                    expanded 
                        ? 'rounded-full border border-dashed border-gray-300 p-3' 
                        : 'flex justify-center'
                }`} disabled>
                    {expanded ? (
                        <div className="flex items-center gap-3 ml-3">
                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                                <Loader2 className="w-4 h-4 text-gray-600 animate-spin" />
                            </div>
                            <div className="text-left overflow-hidden">
                                <p className="text-sm font-medium text-gray-700 whitespace-nowrap">Loading...</p>
                            </div>
                        </div>
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                            <Loader2 className="w-4 h-4 text-gray-600 animate-spin" />
                        </div>
                    )}
                </button>
            );
        }
        
        return variant === 'icon' ? (
            <div className="relative group">
                <button 
                    disabled
                    className="p-2.5 rounded-full button-color text-white cursor-not-allowed"
                >
                    <Loader2 className="w-5 h-5 animate-spin" />
                </button>
            </div>
        ) : (
            <button 
                disabled
                className={`px-6 py-2.5 rounded-2xl button-color text-white cursor-not-allowed flex items-center gap-2 ${className || ''}`}
            >
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
            </button>
        );
    }

    if (userError || !user) {
        if (variant === 'sidebar') {
            return (
                <button className={`group w-full transition-all duration-200 ${
                    expanded 
                        ? 'rounded-full border border-dashed border-red-300 p-3 opacity-60' 
                        : 'flex justify-center'
                }`} disabled>
                    {expanded ? (
                        <div className="flex items-center gap-3 ml-3">
                            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                                <X className="w-4 h-4 text-red-600" />
                            </div>
                            <div className="text-left overflow-hidden">
                                <p className="text-sm font-medium text-red-700 whitespace-nowrap">Error</p>
                            </div>
                        </div>
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                            <X className="w-4 h-4 text-red-600" />
                        </div>
                    )}
                </button>
            );
        }
        
        return variant === 'icon' ? (
            <div className="relative group">
                <button 
                    disabled
                    className="p-2.5 rounded-full bg-red-200 text-red-600 cursor-not-allowed"
                >
                    <X className="w-5 h-5" />
                </button>
                <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 px-3 py-1 bg-gray-800 text-white text-xs rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    Failed to load user data
                </div>
            </div>
        ) : (
            <button 
                disabled
                className={`px-6 py-2.5 rounded-2xl bg-red-200 text-red-600 cursor-not-allowed flex items-center gap-2 ${className || ''}`}
            >
                <X className="w-4 h-4" />
                Error
            </button>
        );
    }

    // Render button based on variant
    const renderButton = () => {
        if (variant === 'sidebar') {
            return (
                <button 
                    onClick={handleAddVideo}
                    className={`group w-full transition-all duration-200 ${
                        expanded 
                            ? 'rounded-full border border-dashed border-gray-300 hover:border-orange-300 hover:bg-orange-50/50 p-3' 
                            : 'flex justify-center'
                    }`}
                >
                    {expanded ? (
                        <div className={`flex items-center gap-3 ml-3 transition-opacity duration-300 ${expanded ? 'opacity-100' : 'opacity-0'}`}>
                            <div className="w-8 h-8 rounded-full bg-gray-100 group-hover:bg-orange-100 flex items-center justify-center transition-colors flex-shrink-0">
                                <IconPlus className="w-4 h-4 text-gray-600 group-hover:text-orange-600" strokeWidth={2} />
                            </div>
                            <div className="text-left overflow-hidden">
                                <p className="text-sm font-medium text-gray-700 group-hover:text-orange-700 whitespace-nowrap">Add Video</p>
                                <p className="text-xs text-gray-500 whitespace-nowrap">Upload new content</p>
                            </div>
                        </div>
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-[#e7e5e473] hover:bg-orange-100 flex items-center justify-center transition-colors">
                            <IconPlus className="w-4 h-4 text-gray-600 hover:text-orange-600" strokeWidth={2} />
                        </div>
                    )}
                </button>
            );
        }
        
        if (variant === 'button') {
            return (
                <button 
                    onClick={handleAddVideo}
                    className={`px-6 py-2.5 rounded-3xl button-color hover:bg-orange-700 text-white transition-colors shadow-sm hover:shadow-md flex items-center gap-2 font-medium text-sm ${className || ''}`}
                >
                    <Plus className="w-4 h-4" strokeWidth={2.5} />
                    Add Video
                </button>
            );
        }

        // Default icon variant
        return (
            <div className="relative group">
                <button 
                    onClick={handleAddVideo}
                    className="p-2.5 rounded-full button-color hover:bg-orange-600 text-white transition-colors shadow-sm hover:shadow-md"
                >
                    <Plus className="w-5 h-5" strokeWidth={2.5} />
                </button>
                <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 px-3 py-1 bg-gray-800 text-white text-xs rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    Add Video {isFreeUser && `(${user.videosAdded || 0}/1)`}
                </div>
            </div>
        );
    };

    // Modal content
    const modalContent = showModal && mounted ? (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[99999]">
            <div className="bg-[#f9f5ed] rounded-2xl p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-800">Add Content</h3>
                        {isFreeUser && (
                            <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full font-medium">
                                Free Plan
                            </span>
                        )}
                    </div>
                    <button
                        onClick={handleClose}
                        className="bg-[#eeebe8] hover:bg-[#e2ddda] p-1 rounded-full text-gray-400 hover:text-gray-500 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Free Plan Banner */}
                {isFreeUser && (
                    <div className="mb-5 p-3 bg-orange-50 border border-orange-200 rounded-xl">
                        <p className="text-xs text-orange-800">
                            <Sparkles className="w-3 h-3 inline mr-1" />
                            Free plan allows 1 video.
                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    setUpgradeReason(hasReachedLimit ? 'video-limit' : 'general-upgrade');
                                    setShowUpgradeModal(true);
                                }}
                                className="ml-1 underline font-medium hover:text-orange-900"
                            >
                                Upgrade for unlimited!
                            </button>
                        </p>
                    </div>
                )}

                <div className="space-y-5">
                    {/* Content Type Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                            What would you like to add? <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => handleContentTypeChange('video')}
                                className={`p-4 rounded-lg border transition-all ${
                                    contentType === 'video'
                                        ? 'border-orange-500'
                                        : 'border-gray-300 hover:border-gray-400'
                                }`}
                            >
                                <div className="text-sm font-semibold text-gray-900">Single Video</div>
                                <div className="text-xs text-gray-500 mt-1">Add one video</div>
                            </button>
                            <button
                                onClick={() => handleContentTypeChange('playlist')}
                                disabled={!canAddPlaylist}
                                className={`p-4 rounded-lg border transition-all relative ${
                                    contentType === 'playlist'
                                        ? 'border-orange-500'
                                        : !canAddPlaylist
                                        ? 'border-gray-300 opacity-60 cursor-not-allowed'
                                        : 'border-gray-300 hover:border-gray-400'
                                }`}
                            >
                                <div className="text-sm font-semibold text-gray-900 flex justify-center items-center gap-1">
                                    Playlist
                                    {!canAddPlaylist && (
                                        <span className="text-orange-500">
                                            <Sparkles className="w-3 h-3" />
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    {!canAddPlaylist ? 'Pro only' : 'Add multiple videos'}
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* YouTube Link Input */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            YouTube {contentType === 'video' ? 'Video' : 'Playlist'} Link <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={contentType === 'video' ? videoLink : playlistLink}
                            onChange={(e) => {
                                if (contentType === 'video') {
                                    setVideoLink(e.target.value);
                                } else {
                                    setPlaylistLink(e.target.value);
                                }
                            }}
                            className="w-full bg-transparent border-b border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-orange-600 transition-colors placeholder:text-gray-400"
                            placeholder={contentType === 'video' 
                                ? "https://www.youtube.com/watch?v=..." 
                                : "https://www.youtube.com/playlist?list=..."}
                        />
                    </div>

                    {/* Optional Dropdown Selection */}
                    {shouldShowDropdown && (
                        <div className="relative">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Where would you like to add?
                            </label>

                            <button
                                type="button"
                                onClick={() => setShowDropdown(!showDropdown)}
                                disabled={categories.length === 0}
                                className={`w-full border-b border-gray-300 px-4 py-3 text-sm text-left flex items-center justify-between transition-all ${
                                    categories.length === 0
                                        ? 'opacity-50 cursor-not-allowed'
                                        : 'hover:border-orange-400 focus:border-orange-500 focus:outline-none'
                                }`}
                            >
                                <span className={(selectedCollectionId || selectedCategoryId) ? 'text-gray-900' : 'text-gray-400'}>
                                    {getSelectedName()}
                                </span>
                                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
                            </button>

                            {showDropdown && (
                                <>
                                <div className="fixed inset-0 z-10" onClick={() => setShowDropdown(false)} />
                                <div className="absolute bg-[#f9f5ed] -bottom-full mt-3 left-0 right-0 border border-gray-200 rounded-2xl shadow-lg max-h-60 overflow-y-auto z-20">
                                    {categories.map((category) => (
                                        <div key={category.id} className='p-2'>
                                            <button
                                                onClick={() => handleSelectCategory(category.id)}
                                                className="w-full px-4 py-3 rounded-3xl text-left hover:bg-orange-100 transition-colors flex items-center justify-between border-b border-gray-100"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div
                                                        className="w-2.5 h-2.5 rounded-full"
                                                        style={{ backgroundColor: category.color }}
                                                    />
                                                    <span className="text-sm font-medium text-gray-900">{category.name}</span>
                                                    <span className="text-xs text-gray-500">(Category)</span>
                                                </div>
                                                {selectedCategoryId === category.id && (
                                                    <Check className="w-4 h-4 text-orange-600" />
                                                )}
                                            </button>
                                            
                                            {category.collections.length > 0 && (
                                                <div className="p-2">
                                                    {category.collections.map((collection) => (
                                                        <button
                                                            key={collection.id}
                                                            onClick={() => handleSelectCollection(collection.id)}
                                                            className="w-full px-4 py-2.5 text-left hover:bg-orange-100 rounded-3xl transition-colors flex items-center justify-between"
                                                        >
                                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                                                <span className="text-sm text-gray-700 truncate">
                                                                    {collection.title}
                                                                </span>
                                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${getSubjectColorClasses(collection.subject)} flex-shrink-0`}>
                                                                    {collection.subject}
                                                                </span>
                                                            </div>
                                                            {selectedCollectionId === collection.id && (
                                                                <Check className="w-4 h-4 text-orange-600 flex-shrink-0 ml-2" />
                                                            )}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* Action Button */}
                <div className="mt-6 flex flex-col items-center">
                    <button
                        onClick={handleSave}
                        disabled={!isFormValid || isPending}
                        className="button-color hover:bg-orange-700 text-white px-12 py-3 rounded-full text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                        {isPending ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Adding...</span>
                            </>
                        ) : (
                            <>
                                <CirclePlus className="w-4 h-4" />
                                <span>Add</span>
                            </>
                        )}
                    </button>
                    {isPending && (
                        <p className="text-xs text-gray-500 mt-3">
                            This may take a few moments
                        </p>
                    )}
                </div>
            </div>
        </div>
    ) : null;

    return (
        <>
            {renderButton()}

            {/* Render modal using Portal */}
            {mounted && modalContent && createPortal(modalContent, document.body)}

            <UpgradeModal
                isOpen={showUpgradeModal}
                onClose={() => setShowUpgradeModal(false)}
                reason={upgradeReason}
                userId={user.id}
            />
        </>
    );
}