'use client'

import { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import { AddResourceRequest } from '../types';
import DemoDisabled from '@/app/components/DemoDisabled';
import { DEMO_MODE } from '@/lib/demo';

interface AddResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  topicName: string;
  onSubmit: (data: AddResourceRequest) => void;
  isSubmitting?: boolean;
}

// Auto-detect resource type from YouTube URL
function detectResourceType(url: string): 'video' | 'playlist' | null {
  try {
    const urlObj = new URL(url);

    // Playlist detection
    if (urlObj.searchParams.has('list')) {
      return 'playlist';
    }

    // Video detection
    if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
      return 'video';
    }

    return null; // Unknown - fallback to manual selection
  } catch {
    return null; // Invalid URL
  }
}

export default function AddResourceModal({
  isOpen,
  onClose,
  topicName,
  onSubmit,
  isSubmitting = false
}: AddResourceModalProps) {
  const [formData, setFormData] = useState<AddResourceRequest>({
    name: '',
    overview: '',
    link: '',
    rating: 4.0,
    totalduration: '',
    type: 'video',
  });

  const [manualTypeSelection, setManualTypeSelection] = useState(false);

  // Auto-detect type when link changes
  const handleLinkChange = (link: string) => {
    setFormData(prev => ({ ...prev, link }));

    const detectedType = detectResourceType(link);
    if (detectedType) {
      setFormData(prev => ({ ...prev, type: detectedType }));
      setManualTypeSelection(false);
    } else {
      setManualTypeSelection(true);
    }
  };

  const isFormValid = useMemo(() => {
    return (
      formData.name.trim() !== '' &&
      formData.overview.trim() !== '' &&
      formData.link.trim() !== '' &&
      formData.rating > 0 &&
      formData.rating <= 5 &&
      formData.totalduration.trim() !== ''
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
        link: '',
        rating: 4.0,
        totalduration: '',
        type: 'video',
      });
      setManualTypeSelection(false);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-[#f9f5ed] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#f9f5ed]  border-gray-200 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-700">Add Resource</h2>
            <p className="text-sm text-gray-500 mt-1">to {topicName}</p>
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
          {/* Resource Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Resource Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Introduction to Machine Learning"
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
              placeholder="Brief description of what this resource covers..."
              rows={3}
              className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm resize-none"
              disabled={isSubmitting}
            />
          </div>

          {/* Link */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              YouTube Link <span className="text-red-500">*</span>
            </label>
            <input
              type="url"
              value={formData.link}
              onChange={(e) => handleLinkChange(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm"
              disabled={isSubmitting}
            />
            {formData.link && !manualTypeSelection && (
              <p className="text-xs text-green-600 mt-1">
                ✓ Detected as {formData.type}
              </p>
            )}
          </div>

          {/* Manual Type Selection (fallback) */}
          {manualTypeSelection && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Resource Type <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value="video"
                    checked={formData.type === 'video'}
                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as 'video' | 'playlist' }))}
                    className="text-orange-600 focus:ring-orange-500"
                    disabled={isSubmitting}
                  />
                  <span className="text-sm text-gray-700">Video</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="type"
                    value="playlist"
                    checked={formData.type === 'playlist'}
                    onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as 'video' | 'playlist' }))}
                    className="text-orange-600 focus:ring-orange-500"
                    disabled={isSubmitting}
                  />
                  <span className="text-sm text-gray-700">Playlist</span>
                </label>
              </div>
            </div>
          )}

          {/* Rating and Duration Row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rating (0-5) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={formData.rating}
                onChange={(e) => setFormData(prev => ({ ...prev, rating: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm"
                disabled={isSubmitting}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.totalduration}
                onChange={(e) => setFormData(prev => ({ ...prev, totalduration: e.target.value }))}
                placeholder="e.g., ≈ 3 h"
                className="w-full px-3 py-2 border-b bg-transparent border-gray-300 focus:border-orange-600 focus:outline-none text-sm"
                disabled={isSubmitting}
              />
            </div>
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
                {isSubmitting ? 'Adding...' : 'Add Resource'}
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
