'use client'

import { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import { AddTopicRequest } from '../types';
import DemoDisabled from '@/app/components/DemoDisabled';
import { DEMO_MODE } from '@/lib/demo';

interface AddTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AddTopicRequest) => void;
  isSubmitting?: boolean;
}

export default function AddTopicModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false
}: AddTopicModalProps) {
  const [formData, setFormData] = useState<AddTopicRequest>({
    name: '',
    overview: '',
    duration: '',
  });

  const isFormValid = useMemo(() => {
    return (
      formData.name.trim() !== '' &&
      formData.overview.trim() !== '' &&
      formData.duration.trim() !== ''
    );
  }, [formData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (DEMO_MODE) return; // the read-only demo shows the form but saves nothing (Enter submits it too)
    if (isFormValid && !isSubmitting) {
      onSubmit(formData);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData({
        name: '',
        overview: '',
        duration: '',
      });
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-[#f9f5ed] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#f9f5ed] border-gray-200 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-700">Add Topic</h2>
            <p className="text-sm text-gray-500 mt-1">Add a new learning topic to your roadmap</p>
          </div>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="hover:bg-stone-200 p-2 rounded-full transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Topic Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Topic Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Advanced React Patterns"
              className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm"
              disabled={isSubmitting}
            />
          </div>

          {/* Overview */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Overview <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.overview}
              onChange={(e) => setFormData(prev => ({ ...prev, overview: e.target.value }))}
              placeholder="Brief description of what this topic covers..."
              rows={3}
              className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm resize-none"
              disabled={isSubmitting}
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duration <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.duration}
              onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
              placeholder="e.g., 2-3 days, 1 week"
              className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm"
              disabled={isSubmitting}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-stone-200 rounded-full transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <div className="relative group">
              <DemoDisabled>
              <button
                type="submit"
                disabled={!isFormValid || isSubmitting}
                className="px-6 py-2 text-sm font-medium text-white button-color hover:bg-orange-700 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Adding...' : 'Add Topic'}
              </button>
              </DemoDisabled>
              {!isFormValid && !isSubmitting && !DEMO_MODE && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  Please fill in all required fields
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
