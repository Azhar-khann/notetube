'use client'

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpDown } from 'lucide-react';
import ReorderCategoriesModal from './ReorderCategoriesModal';
import { fetchCategories, reorderCategories } from '../apiCalls';
import { Category } from '../types';

interface ReorderCategoriesButtonProps {
  initialCategories: Category[];
}

export default function ReorderCategoriesButton({ initialCategories }: ReorderCategoriesButtonProps) {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);

  // Use same query key as CategoryCollectionsWrapper to share cache
  const { data: categories = initialCategories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(),
    initialData: initialCategories,
    staleTime: 1000 * 60 * 5,
  });

  // Reorder mutation
  const reorderMutation = useMutation({
    mutationFn: (positions: { id: string; position: number }[]) => reorderCategories(positions),
    onMutate: async (newPositions) => {
      await queryClient.cancelQueries({ queryKey: ['categories'] });
      const previousCategories = queryClient.getQueryData(['categories']);

      queryClient.setQueryData(['categories'], (old: Category[] | undefined) => {
        if (!old) return old;
        const updated = [...old];
        newPositions.forEach(({ id, position }) => {
          const cat = updated.find(c => c.id === id);
          if (cat) cat.position = position;
        });
        return updated.sort((a, b) => a.position - b.position);
      });

      return { previousCategories };
    },
    onError: (err, newPositions, context) => {
      if (context?.previousCategories) {
        queryClient.setQueryData(['categories'], context.previousCategories);
      }
      alert('Failed to reorder categories. Please try again.');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onSuccess: () => {
      setShowModal(false);
    },
  });

  const handleSave = (positions: { id: string; position: number }[]) => {
    reorderMutation.mutate(positions);
  };

  // Don't render if less than 2 categories
  if (categories.length < 2) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="text-gray-600 border border-gray-300 p-2.5 rounded-full transition-colors flex items-center justify-center hover:border-yellow-600 hover:text-yellow-700"
        title="Reorder categories"
      >
        <ArrowUpDown className="w-4 h-4 md:w-5 md:h-5" strokeWidth={2} />
      </button>

      <ReorderCategoriesModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        categories={categories}
        onSave={handleSave}
        isSaving={reorderMutation.isPending}
      />
    </>
  );
}
