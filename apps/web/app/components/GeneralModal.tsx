'use client'

import { X } from 'lucide-react';

interface GeneralModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
}

export default function GeneralModal({ isOpen, onClose, title, description }: GeneralModalProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Modal Overlay */}
      <div 
        className="fixed inset-0 bg-black/50 z-50 animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div 
            className="relative w-full max-w-2xl rounded-3xl shadow-2xl animate-in zoom-in-95 duration-200 p-8"
            style={{ backgroundColor: '#f9f5ed' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              onClick={onClose}
              className="absolute top-6 right-6 p-2 hover:bg-stone-200/50 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>

            {/* Content */}
            <div className="pr-8">
              <h2 className="text-2xl font-medium font-serif text-[#635c4b] mb-6 leading-relaxed">
                {title}
              </h2>
              
              <p className="text-base text-[#67645c] leading-relaxed whitespace-pre-wrap">
                {description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}