'use client'
import { useState, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FolderPlus, X, CirclePlus } from 'lucide-react';
import { addCategory } from '../apiCalls';
import { CategoryFormData } from '../types';
import { useToast } from '@/app/external/hooks/use-toast';
import DemoDisabled from '@/app/components/DemoDisabled';
import { DEMO_MODE } from '@/lib/demo';

// Available color options
const COLOR_OPTIONS = [
    '#60A5FA', // Blue
    '#EAB308', // Yellow
    '#10B981', // Green
    '#F43F5E', // Rose
    '#F97316', // Orange
    '#8B5CF6', // Purple
];

export default function AddCategoryButton() {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [showModal, setShowModal] = useState(false);
    const [newCategoryForm, setNewCategoryForm] = useState<CategoryFormData>({
        name: '',
        description: '',
        color: '#EAB308' // Default color (Yellow)
    });

    // Check if form is valid (only name is required)
    const isFormValid = useMemo(() => {
        return newCategoryForm.name.trim() !== '';
    }, [newCategoryForm.name]);

    // Add category mutation
    const addCategoryMutation = useMutation({
        mutationFn: (data: CategoryFormData) => addCategory(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            toast({
                title: "Category created",
                description: "Your new category has been successfully created.",
            });
            handleClose();
        },
        onError: (error) => {
            toast({
                variant: "destructive",
                title: "Failed to create category",
                description: error instanceof Error ? error.message : "Please try again.",
            });
        }
    });

    const handleAddCategory = () => {
        setShowModal(true);
    };

    const handleSaveCategory = () => {
        if (!isFormValid) {
            return;
        }

        addCategoryMutation.mutate(newCategoryForm);
    };

    const handleClose = () => {
        setNewCategoryForm({
            name: '',
            description: '',
            color: '#EAB308'
        });
        setShowModal(false);
    };

    const handleColorSelect = (color: string) => {
        setNewCategoryForm({ ...newCategoryForm, color });
    };

    return (
        <>
            <div className="relative group">
                <button 
                    onClick={handleAddCategory}
                    className="p-2.5 rounded-full border border-gray-300 hover:border-orange-500 hover:bg-orange-50 text-gray-700 hover:text-orange-600 transition-colors"
                >
                    <FolderPlus className="w-5 h-5" strokeWidth={2} />
                </button>
                <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 px-3 py-1 bg-gray-800 text-white text-xs rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    New Category
                </div>
            </div>

            {/* Add Category Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-[#f9f5ed] rounded-2xl p-6 w-full max-w-md mx-4">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-600">Add New Category</h3>
                            <button
                                onClick={handleClose}
                                className="bg-[#eeebe8] hover:bg-[#e8e3e0] p-2 rounded-full text-gray-400 hover:text-gray-500"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            {/* Color Picker */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Color coding
                                </label>
                                <div className="flex gap-2 bg-gray-100/75 p-2 px-3 rounded-2xl w-fit">
                                    {COLOR_OPTIONS.map((color) => (
                                        <button
                                            key={color}
                                            onClick={() => handleColorSelect(color)}
                                            className={`w-7 h-7 rounded-full transition-all hover:scale-110 ${
                                                newCategoryForm.color === color 
                                                    ? 'ring-2 ring-gray-400 ring-offset-2' 
                                                    : 'hover:ring-2 hover:ring-gray-300 hover:ring-offset-2'
                                            }`}
                                            style={{ backgroundColor: color }}
                                            title={`Select ${color}`}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Name Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={newCategoryForm.name}
                                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, name: e.target.value })}
                                    className="w-full border-b bg-transparent border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-orange-600 transition-colors"
                                    placeholder="Enter category name"
                                />
                            </div>

                            {/* Description Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Description
                                </label>
                                <textarea
                                    value={newCategoryForm.description}
                                    onChange={(e) => setNewCategoryForm({ ...newCategoryForm, description: e.target.value })}
                                    className="w-full border-b bg-transparent border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-orange-600 resize-none transition-colors"
                                    rows={3}
                                    placeholder="Enter category description (optional)"
                                />
                            </div>
                        </div>

                        {/* Action Button */}
                        <div className="flex gap-3 mt-6 w-[40%] mx-auto">
                            <div className="relative group flex-1">
                                <DemoDisabled className="flex w-full">
                                <button
                                    onClick={handleSaveCategory}
                                    disabled={!isFormValid || addCategoryMutation.isPending}
                                    className="w-full button-color hover:bg-orange-700 text-white py-2 rounded-full text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
                                >
                                    <CirclePlus className="w-4 h-4" />
                                    {addCategoryMutation.isPending ? 'Adding...' : 'Add Category'}
                                </button>
                                </DemoDisabled>
                                
                                {/* Tooltip (the read-only demo shows its own) */}
                                {!isFormValid && !DEMO_MODE && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                                        Please enter a category name
                                        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-800"></div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}