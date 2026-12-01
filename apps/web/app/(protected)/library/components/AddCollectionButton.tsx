'use client'
import { useState, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { addCollection } from '../apiCalls';
import { CollectionFormData } from '../types';
import { CirclePlus } from 'lucide-react';
import { useToast } from '@/app/external/hooks/use-toast';
import DemoDisabled from '@/app/components/DemoDisabled';
import { DEMO_MODE } from '@/lib/demo';

interface AddCollectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    categoryId: string;
}

export default function AddCollectionButton({ isOpen, onClose, categoryId }: AddCollectionModalProps) {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [newCollectionForm, setNewCollectionForm] = useState<CollectionFormData>({
        title: '',
        description: '',
    });

    // Check if form is valid
    const isFormValid = useMemo(() => {
        return newCollectionForm.title.trim() !== '';
    }, [newCollectionForm.title]);

    // Add collection mutation
    const addCollectionMutation = useMutation({
        mutationFn: ({ categoryId, data }: { categoryId: string; data: CollectionFormData }) => addCollection(categoryId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            toast({
                title: "Collection added",
                description: "Your new collection has been successfully created.",
            });
            handleClose();
        },
        onError: (error) => {
            toast({
                variant: "destructive",
                title: "Failed to add collection",
                description: error instanceof Error ? error.message : "Please try again.",
            });
        }
    });

    const handleSaveCollection = () => {
        if (!isFormValid) {
            return;
        }

        addCollectionMutation.mutate({
            categoryId,
            data: newCollectionForm
        });
    };

    const handleClose = () => {
        setNewCollectionForm({
            title: '',
            description: '',
        });
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-[#f9f5ed] rounded-2xl p-6 w-full max-w-md mx-4">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-600">Add New Collection</h3>
                    <button
                        onClick={handleClose}
                        className="bg-[#eeebe8] hover:bg-[#e8e3e0] p-2 rounded-full text-gray-400 hover:text-gray-500"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-4">
                    {/* Title Input */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={newCollectionForm.title}
                            onChange={(e) => setNewCollectionForm({ ...newCollectionForm, title: e.target.value })}
                            className="w-full border-b bg-transparent border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-orange-600 transition-colors"
                            placeholder="Enter collection title"
                        />
                    </div>

                    {/* Description Input */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description
                        </label>
                        <textarea
                            value={newCollectionForm.description}
                            onChange={(e) => setNewCollectionForm({ ...newCollectionForm, description: e.target.value })}
                            className="w-full border-b bg-transparent border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-orange-600 resize-none transition-colors"
                            rows={2}
                            placeholder="Enter collection description (optional)"
                        />
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 mt-6 w-[50%] mx-auto">
                    <div className="relative group flex-1">
                        <DemoDisabled className="flex w-full">
                        <button
                            onClick={handleSaveCollection}
                            disabled={!isFormValid || addCollectionMutation.isPending}
                            className="w-full button-color hover:bg-orange-700 text-white py-2 rounded-full text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
                        >
                            <CirclePlus className="w-4 h-4" />
                            {addCollectionMutation.isPending ? 'Adding...' : 'Add Collection'}
                        </button>
                        </DemoDisabled>
                        
                        {/* Tooltip (the read-only demo shows its own) */}
                        {!isFormValid && !DEMO_MODE && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                                Please enter a collection title
                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-800"></div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}