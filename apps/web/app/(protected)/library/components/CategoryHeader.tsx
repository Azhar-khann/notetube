import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import { IconEdit } from '@tabler/icons-react';
import { updateCategory, deleteCategory } from '../apiCalls';
import { Category } from '../types';
import { truncateText } from '@/lib/utils';
import AddCollectionButton from './AddCollectionButton';
import GeneralModal from '@/app/components/GeneralModal';
import AlertDialog from '@/app/components/AlertDialog';
import { useAuth } from '@clerk/nextjs';

// Available color options
const COLOR_OPTIONS = [
    '#60A5FA', // Blue
    '#EAB308', // Yellow
    '#10B981', // Green
    '#F43F5E', // Rose
    '#F97316', // Orange
    '#8B5CF6', // Purple
];

interface CategoryHeaderProps {
    category: Category;
}

export default function CategoryHeader({
    category,
}: CategoryHeaderProps) {
    const queryClient = useQueryClient();
    const { getToken } = useAuth();
    const [editingCategory, setEditingCategory] = useState(false);
    const [categoryEditForm, setCategoryEditForm] = useState({ 
        name: category.name,
        description: category.description,
        color: category.color
    });
    const [openCategoryDropdown, setOpenCategoryDropdown] = useState(false);

    // Add collection modal state
    const [showAddModal, setShowAddModal] = useState(false);

    // Modal state for full content
    const [showContentModal, setShowContentModal] = useState(false);

    // Delete confirmation dialog state
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);

    // Get color from category data or edit form
    const categoryColor = editingCategory ? categoryEditForm.color : category.color;

    // Update category mutation
    const updateCategoryMutation = useMutation({
        mutationFn: async ({ categoryId, data }: { categoryId: string; data: { name: string; description: string; color: string } }) => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return updateCategory(token, categoryId, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            setEditingCategory(false);
        },
        onError: (error) => {
            console.error('Failed to update category:', error);
            alert('Failed to update category. Please try again.');
        }
    });

    // Delete category mutation
    const deleteCategoryMutation = useMutation({
        mutationFn: async (categoryId: string) => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return deleteCategory(token, categoryId);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
        },
        onError: (error) => {
            console.error('Failed to delete category:', error);
            alert('Failed to delete category. Please try again.');
        }
    });

    const handleEditCategory = () => {
        setEditingCategory(true);
        setCategoryEditForm({ 
            name: category.name,
            description: category.description,
            color: category.color
        });
        setOpenCategoryDropdown(false);
    };

    const handleSaveCategoryEdit = () => {
        updateCategoryMutation.mutate({
            categoryId: category.id,
            data: categoryEditForm
        });
    };

    const handleDeleteCategory = () => {
        setShowDeleteDialog(true);
        setOpenCategoryDropdown(false);
    };

    const handleConfirmDelete = () => {
        deleteCategoryMutation.mutate(category.id);
    };

    const handleCancelEdit = () => {
        setEditingCategory(false);
        setCategoryEditForm({ 
            name: category.name,
            description: category.description,
            color: category.color
        });
    };

    const handleColorSelect = (color: string) => {
        setCategoryEditForm({ ...categoryEditForm, color });
    };

    const handleAddCollection = () => {
        setShowAddModal(true);
    };

    const isTitleTruncated = category.name.length > 35;
    const isDescriptionTruncated = category.description.length > 215;

    return (
        <>
            <div className="mb-6 md:mb-8" data-category-id={category.id}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 md:gap-0 mb-2 md:mb-2">
                    <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                        {editingCategory ? (
                            <div className="flex flex-col gap-2 md:gap-3 w-full">
                                {/* Color Picker */}
                                <div className="flex items-center gap-2">
                                    <div className="flex gap-1 md:gap-1.5 bg-gray-100/75 p-1.5 md:p-2 px-2 md:px-3 rounded-3xl overflow-x-auto">
                                        {COLOR_OPTIONS.map((color) => (
                                            <button
                                                key={color}
                                                onClick={() => handleColorSelect(color)}
                                                className={`w-5 h-5 md:w-6 md:h-6 rounded-full transition-all hover:scale-125 flex-shrink-0 ${
                                                    categoryEditForm.color === color 
                                                        ? 'ring-2 ring-gray-300 ring-offset-1' 
                                                        : 'hover:ring-2 hover:ring-gray-200 hover:ring-offset-1'
                                                }`}
                                                style={{ backgroundColor: color }}
                                                title={`Select ${color}`}
                                            />
                                        ))}
                                    </div>
                                </div>
                                
                                {/* Title and Actions */}
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:gap-3">
                                    <input
                                        type="text"
                                        value={categoryEditForm.name}
                                        onChange={(e) => setCategoryEditForm({ ...categoryEditForm, name: e.target.value })}
                                        className="text-xl md:text-[1.6rem] font-medium font-serif text-[#635c4b] border-b border-gray-200 px-2 md:px-3 py-1 bg-transparent outline-none w-full sm:w-auto"
                                    />
                                    
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleSaveCategoryEdit}
                                            disabled={updateCategoryMutation.isPending}
                                            className="px-2.5 md:px-3 py-1 button-color text-white text-xs md:text-sm rounded-full hover:bg-orange-700 disabled:opacity-50"
                                        >
                                            {updateCategoryMutation.isPending ? 'Saving...' : 'Save'}
                                        </button>
                                        <button
                                            onClick={handleCancelEdit}
                                            className="px-2.5 md:px-3 py-1 bg-gray-200 text-gray-700 text-xs md:text-sm rounded-full hover:bg-gray-300"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div 
                                    className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full flex-shrink-0" 
                                    style={{ backgroundColor: categoryColor }}
                                />
                                <div
                                    className={`group transition-all duration-200 ${
                                        isTitleTruncated ? 'cursor-pointer hover:bg-stone-200/50 hover:rounded-2xl hover:px-2 md:hover:px-3 hover:py-1' : ''
                                    }`}
                                    onClick={() => isTitleTruncated && setShowContentModal(true)}
                                >
                                    <h2 className="text-[1.3rem] md:text-[1.6rem] font-normal text-[#635c4b] font-serif">
                                        {truncateText(category.name,  35)}
                                    </h2>
                                </div>
                                <span className="bg-gray-100 text-gray-600 px-1.5 md:px-2 py-0.5 md:py-1 rounded text-[10px] md:text-xs font-medium">
                                    {category.collections.length}
                                </span>
                            </>
                        )}
                    </div>

                    {/* Category Actions */}
                    <div className="flex items-center gap-2 md:gap-3 self-end sm:self-auto">
                        {/* Add Collection Button */}
                        <button 
                            onClick={handleAddCollection}
                            data-add-collection
                            className="text-gray-600 border border-gray-200 p-1.5 md:p-2 rounded-full transition-colors flex items-center justify-center hover:border-yellow-600 hover:text-yellow-700"
                        >
                            <Plus className="w-4 h-4 md:w-5 md:h-5" strokeWidth={2.5}/>
                        </button>

                        {/* Category Options Menu */}
                        {!editingCategory && (
                            <div className="relative">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpenCategoryDropdown(!openCategoryDropdown);
                                    }}
                                >
                                    <div className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 md:px-3 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-medium transition-colors flex items-center gap-1">
                                        <IconEdit className="w-3 h-3 md:w-4 md:h-4" strokeWidth={1.5}/>
                                        <span className="hidden sm:inline">edit</span>
                                    </div>
                                </button>
                                
                                {/* Category Dropdown Menu */}
                                {openCategoryDropdown && (
                                    <div className="absolute -right-3 top-full mt-1  border border-gray-200 rounded-2xl shadow-md bg-[#f9f5ed]  px-1 py-3 min-w-[100px] md:min-w-[120px] z-10">
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleEditCategory();
                                            }}
                                            className="w-full px-2 md:px-3 py-1.5 md:py-2 text-left text-xs md:text-sm text-gray-600 hover:bg-orange-100 hover:rounded-3xl flex items-center gap-1.5 md:gap-2"
                                        >
                                            <Edit3 className="w-3 h-3" />
                                            Edit
                                        </button>
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteCategory();
                                            }}
                                            disabled={deleteCategoryMutation.isPending}
                                            className="w-full px-2 md:px-3 py-1.5 md:py-2 text-left text-xs md:text-sm text-[#bf6332]  hover:bg-orange-100 hover:rounded-3xl flex items-center gap-1.5 md:gap-2 disabled:opacity-50"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                            {deleteCategoryMutation.isPending ? 'Deleting...' : 'Delete'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Category Description */}
                {editingCategory ? (
                    <textarea
                        value={categoryEditForm.description}
                        onChange={(e) => setCategoryEditForm({ ...categoryEditForm, description: e.target.value })}
                        className="text-sm md:text-base text-[#747061f3] w-full sm:w-[70%] md:w-[45%] border-b border-gray-200 px-2 md:px-3 py-1.5 md:py-2 bg-transparent outline-none resize-none"
                        rows={3}
                    />
                ) : (
                    <div
                        className={`ml-0 sm:ml-6 w-full sm:w-[80%] md:w-[70%] lg:w-[60%] xl:w-[55%] 2xl:w-[50%] group transition-all duration-200 ${
                            isDescriptionTruncated ? 'cursor-pointer hover:bg-stone-200/50 hover:rounded-2xl hover:px-2 md:hover:px-3 hover:py-1.5 md:hover:py-2' : ''
                        }`}
                        onClick={() => isDescriptionTruncated && setShowContentModal(true)}
                    >
                        <p className="text-sm md:text-[0.95rem] text-[#67645c] line-clamp-3">
                            {category.description}
                        </p>
                    </div>
                )}
            </div>

            {/* Click outside to close dropdown */}
            {openCategoryDropdown && (
                <div 
                    className="fixed inset-0 z-0" 
                    onClick={() => setOpenCategoryDropdown(false)}
                />
            )}

            {/* Add Collection Modal */}
            <AddCollectionButton
                isOpen={showAddModal}
                onClose={() => setShowAddModal(false)}
                categoryId={category.id}
            />

            {/* General Modal for Full Content */}
            <GeneralModal
                isOpen={showContentModal}
                onClose={() => setShowContentModal(false)}
                title={category.name}
                description={category.description}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog
                isOpen={showDeleteDialog}
                onClose={() => setShowDeleteDialog(false)}
                onConfirm={handleConfirmDelete}
                title="Delete Category"
                description="Are you sure you want to delete this category? This will delete all collections in this category."
                variant="danger"
                confirmText="Delete"
                cancelText="Cancel"
            />
        </>
    );
}

