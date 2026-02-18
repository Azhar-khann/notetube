'use client'
import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X, CirclePlus, ChevronDown, Check, Sparkles, Loader2 } from 'lucide-react';
import { IconPlus } from '@tabler/icons-react';
import { addVideo, addPlaylist, fetchUser, fetchCategories } from '../(protected)/library/apiCalls';
import { Category, AddVideoFormData, AddPlaylistFormData } from '../(protected)/library/types';
import { User } from '@/app/types';
import { fetchActiveTasks } from '@/app/shared/apiCalls/generationTasks';
import { useToast } from '@/app/external/hooks/use-toast';
import UpgradeModal from '@/app/components/UpgradeModal';
import { useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';


type ContentType = 'video' | 'playlist';

interface StepDef {
    id: string;
    label: string;
    /** How many seconds the bar takes to fill to ~85% when active */
    fillDuration: number;
}

const VIDEO_STEPS: StepDef[] = [
    { id: 'fetching_details', label: 'Fetching video details', fillDuration: 9 },
    { id: 'generating_breakdown', label: 'Analyzing video content', fillDuration: 48 },
    { id: 'generating_chapters', label: 'Generating chapters', fillDuration: 18 },
    { id: 'generating_description', label: 'Creating video summary', fillDuration: 3 },
    { id: 'creating_collection', label: 'Setting up collection', fillDuration: 5 },
    { id: 'saving', label: 'Saving video', fillDuration: 2 },
];

const PLAYLIST_STEPS: StepDef[] = [
    { id: 'fetching_playlist', label: 'Fetching playlist details', fillDuration: 9 },
    { id: 'creating_collection', label: 'Setting up collection', fillDuration: 5 },
    { id: 'processing_first_video', label: 'Processing first video', fillDuration: 60 },
    { id: 'adding_remaining_videos', label: 'Adding remaining videos', fillDuration: 15 },
    { id: 'saving', label: 'Finalizing playlist', fillDuration: 2 },
];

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
    const [currentStepId, setCurrentStepId] = useState<string | null>(null);
    const [stepStartTime, setStepStartTime] = useState<number>(0);
    // Controls whether the active bar animates (false = elapsed%, true = 85%)
    const [barAnimating, setBarAnimating] = useState(false);
    const isRestoringFromTaskRef = useRef(false);
    const isActivelyProcessingRef = useRef(false);

    // Ensure component is mounted (for portal)
    useEffect(() => {
        setMounted(true);
    }, []);

    // Record when a new step starts (skip if restoring from task — timestamp already set)
    useEffect(() => {
        if (currentStepId) {
            if (isRestoringFromTaskRef.current) {
                isRestoringFromTaskRef.current = false;
            } else {
                setStepStartTime(Date.now());
            }
        }
    }, [currentStepId]);

    // Trigger bar animation: first frame renders at elapsed%, second frame transitions to 85%
    // Re-triggers on step change AND modal reopen so the bar resumes correctly
    useEffect(() => {
        if (!currentStepId || !showModal) {
            setBarAnimating(false);
            return;
        }
        setBarAnimating(false);
        let id2: number;
        const id1 = requestAnimationFrame(() => {
            id2 = requestAnimationFrame(() => {
                setBarAnimating(true);
            });
        });
        return () => {
            cancelAnimationFrame(id1);
            cancelAnimationFrame(id2);
        };
    }, [currentStepId, showModal]);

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
        onSuccess: () => {
            isActivelyProcessingRef.current = true;
            setCurrentStepId('fetching_details');
            queryClient.invalidateQueries({ queryKey: ['generation-tasks', 'add_video'] });
        },
        onError: (error) => {
            setCurrentStepId(null);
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
        onSuccess: () => {
            isActivelyProcessingRef.current = true;
            setCurrentStepId('fetching_playlist');
            queryClient.invalidateQueries({ queryKey: ['generation-tasks', 'add_video'] });
        },
        onError: (error) => {
            setCurrentStepId(null);
            toast({
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to add playlist.",
                variant: "destructive",
            });
        }
    });

    const handleAddVideo = () => {
        // If already processing, just reopen modal to show progress
        if (isPending) {
            setShowModal(true);
            return;
        }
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
        setShowModal(false);
        setShowDropdown(false);
        // Only reset form state when not processing
        if (!isPending) {
            setVideoLink('');
            setPlaylistLink('');
            setSelectedCollectionId('');
            setSelectedCategoryId('');
            setContentType('video');
            setCurrentStepId(null);
        }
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

    // Poll for active add_video/add_playlist tasks (detects resumed progress after refresh/navigation)
    const { data: activeTasks } = useQuery({
        queryKey: ['generation-tasks', 'add_video'],
        queryFn: async () => {
            const token = await getToken();
            if (!token) return { tasks: [] };
            const [videoTasks, playlistTasks] = await Promise.all([
                fetchActiveTasks(token, 'add_video'),
                fetchActiveTasks(token, 'add_playlist'),
            ]);
            return { tasks: [...(videoTasks.tasks || []), ...(playlistTasks.tasks || [])] };
        },
        refetchInterval: (query) => {
            const tasks = query.state.data?.tasks || [];
            return tasks.some((t: { status: string }) => t.status === 'processing') ? 2000 : false;
        },
    });

    const activeVideoTask = activeTasks?.tasks?.find((t: { status: string }) => t.status === 'processing');
    const completedVideoTask = activeTasks?.tasks?.find((t: { status: string; result: unknown }) => t.status === 'completed' && t.result);
    const erroredVideoTask = activeTasks?.tasks?.find((t: { status: string }) => t.status === 'error');
    const isPending = addVideoMutation.isPending || addPlaylistMutation.isPending || !!activeVideoTask || !!currentStepId;

    // Redirect when task completes (only if this instance initiated or resumed processing)
    useEffect(() => {
        if (!completedVideoTask?.result || !isActivelyProcessingRef.current) return;
        isActivelyProcessingRef.current = false;

        const { videoId, collectionId } = completedVideoTask.result as { videoId: string; collectionId: string };
        setCurrentStepId(null);
        queryClient.invalidateQueries({ queryKey: ['categories'] });
        queryClient.invalidateQueries({ queryKey: ['user'] });
        queryClient.invalidateQueries({ queryKey: ['collection-videos', collectionId] });
        toast({ title: "Success", description: "Video added successfully. Redirecting..." });

        // Reset form
        setVideoLink('');
        setPlaylistLink('');
        setSelectedCollectionId('');
        setSelectedCategoryId('');
        setContentType('video');
        setShowModal(false);
        setShowDropdown(false);

        router.push(`/collection/${collectionId}/video/${videoId}`);
    }, [completedVideoTask, queryClient, router, toast]);

    // Detect failed tasks from polling and show error toast
    useEffect(() => {
        if (!erroredVideoTask || !isActivelyProcessingRef.current) return;
        isActivelyProcessingRef.current = false;

        setCurrentStepId(null);
        toast({
            title: "Error",
            description: (erroredVideoTask as { errorMessage?: string }).errorMessage || "Processing failed.",
            variant: "destructive",
        });
    }, [erroredVideoTask, toast]);

    // Restore step progress from DB task (use server timestamp to preserve elapsed time)
    useEffect(() => {
        if (activeVideoTask && !addVideoMutation.isPending && !addPlaylistMutation.isPending) {
            if (activeVideoTask.currentStep) {
                isActivelyProcessingRef.current = true;
                isRestoringFromTaskRef.current = true;
                setStepStartTime(new Date(activeVideoTask.updatedAt).getTime());
                setCurrentStepId(activeVideoTask.currentStep);
            }
            if (activeVideoTask.type === 'add_playlist') setContentType('playlist');
        }
    }, [activeVideoTask, addPlaylistMutation.isPending, addVideoMutation.isPending]);

    // Warn before leaving page during processing
    useEffect(() => {
        if (!isPending) return;
        const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [isPending]);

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
                {isFreeUser && !isPending && (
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

                {isPending ? (
                    /* Processing Progress View — per-step bars */
                    <div className="py-4 space-y-4">
                        {(contentType === 'video' ? VIDEO_STEPS : PLAYLIST_STEPS).map((step) => {
                            const steps = contentType === 'video' ? VIDEO_STEPS : PLAYLIST_STEPS;
                            const currentIdx = steps.findIndex(s => s.id === currentStepId);
                            const stepIdx = steps.indexOf(step);

                            const status: 'completed' | 'active' | 'pending' =
                                currentStepId === null ? 'pending' :
                                stepIdx < currentIdx ? 'completed' :
                                stepIdx === currentIdx ? 'active' : 'pending';

                            // Calculate elapsed progress for the active step
                            const elapsedSec = (status === 'active' && stepStartTime)
                                ? (Date.now() - stepStartTime) / 1000 : 0;
                            const elapsedPercent = Math.min(95, (elapsedSec / step.fillDuration) * 95);
                            const remainingSec = Math.max(0.5, step.fillDuration - elapsedSec);

                            // Bar width: completed=100%, active starts at elapsed% then animates to 95%, pending=0%
                            const barWidth =
                                status === 'completed' ? '100%' :
                                status === 'active' ? (barAnimating ? '95%' : `${elapsedPercent}%`) : '0%';

                            // Transition: completed snaps fast, active fills over remaining time, pending none
                            const barTransition =
                                status === 'completed' ? 'width 0.4s ease-out' :
                                (status === 'active' && barAnimating) ? `width ${remainingSec}s ease-out` : 'none';

                            return (
                                <div key={step.id} className="space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        {status === 'completed' ? (
                                            <div className="w-4 h-4 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
                                                <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                                            </div>
                                        ) : status === 'active' ? (
                                            <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                                        ) : (
                                            <div className="w-4 h-4 rounded-full border-2 border-gray-300 flex-shrink-0" />
                                        )}
                                        <span className={`text-xs ${
                                            status === 'completed' ? 'text-gray-500' :
                                            status === 'active' ? 'text-gray-800 font-medium' :
                                            'text-gray-400'
                                        }`}>
                                            {step.label}
                                        </span>
                                    </div>
                                    <div className="ml-[22px] bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                        <div
                                            className="button-color h-1.5 rounded-full"
                                            style={{ width: barWidth, transition: barTransition }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                        <p className="text-xs text-gray-400 text-center pt-2">
                            This may take a few moments
                        </p>
                    </div>
                ) : (
                    /* Normal Form View */
                    <>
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
                            <CirclePlus className="w-4 h-4" />
                            <span>Add</span>
                        </button>
                    </div>
                    </>
                )}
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