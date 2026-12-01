'use client'

import { useState, useEffect } from 'react';
import { X, ChevronUp, ChevronDown } from 'lucide-react';
import { Category } from '../types';
import DemoDisabled from '@/app/components/DemoDisabled';

interface ReorderCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSave: (positions: { id: string; position: number }[]) => void;
  isSaving: boolean;
}

export default function ReorderCategoriesModal({
  isOpen,
  onClose,
  categories,
  onSave,
  isSaving
}: ReorderCategoriesModalProps) {
  // Local state for reordering within the modal
  const [orderedCategories, setOrderedCategories] = useState<Category[]>([]);

  // Initialize ordered categories when modal opens
  useEffect(() => {
    if (isOpen) {
      setOrderedCategories([...categories]);
    }
  }, [isOpen, categories]);

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newOrder = [...orderedCategories];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    setOrderedCategories(newOrder);
  };

  const handleMoveDown = (index: number) => {
    if (index === orderedCategories.length - 1) return;
    const newOrder = [...orderedCategories];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setOrderedCategories(newOrder);
  };

  const handleSave = () => {
    // Create positions array based on new order
    const positions = orderedCategories.map((cat, index) => ({
      id: cat.id,
      position: index
    }));
    onSave(positions);
  };

  const handleCancel = () => {
    setOrderedCategories([...categories]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Modal Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-50 animate-in fade-in duration-200"
        onClick={handleCancel}
      />

      {/* Modal Content */}
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div
            className="relative w-full max-w-md rounded-3xl shadow-2xl animate-in zoom-in-95 duration-200 p-6"
            style={{ backgroundColor: '#f9f5ed' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-medium font-serif text-[#635c4b]">
                Reorder Categories
              </h2>
              <button
                onClick={handleCancel}
                className="p-2 hover:bg-stone-200/50 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Categories List */}
            <div className="space-y-2 mb-6 max-h-[400px] overflow-y-auto">
              {orderedCategories.map((category, index) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-3  rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="text-sm text-[#635c4b] font-medium truncate max-w-[200px]">
                      {category.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMoveUp(index)}
                      disabled={index === 0}
                      className="p-1.5 rounded-lg hover:bg-orange-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronUp className="w-4 h-4 text-gray-600" />
                    </button>
                    <button
                      onClick={() => handleMoveDown(index)}
                      disabled={index === orderedCategories.length - 1}
                      className="p-1.5 rounded-lg hover:bg-orange-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronDown className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3">
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-sm text-gray-600 bg-stone-200 rounded-full hover:bg-stone-300 transition-colors"
              >
                Cancel
              </button>
              <DemoDisabled>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-4 py-2 text-sm text-white button-color rounded-full hover:bg-orange-700 transition-colors disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save'}
              </button>
              </DemoDisabled>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
