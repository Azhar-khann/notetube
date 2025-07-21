'use client'
import { useState, useEffect } from 'react';
import { Smartphone, Tablet, Laptop, X } from 'lucide-react';

export function MobileWarningModal() {
    // State to control modal visibility
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const hasSeenWarning = sessionStorage.getItem('notetube-mobile-warning-seen');
    // Check if the user is on a mobile device
    const checkAndShowModal = () => {
        const isMobile = window.innerWidth < 1024;
        if (isMobile && !hasSeenWarning) {
            setIsVisible(true);
        } else if (!isMobile) {
            setIsVisible(false); // Hide modal when screen becomes large
        }
    };

    // Initial check
    checkAndShowModal();

    // Listen for window resize
    window.addEventListener('resize', checkAndShowModal);
    return () => window.removeEventListener('resize', checkAndShowModal);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem('notetube-mobile-warning-seen', 'true');
  };
    // If not visible don't render the modal
  if (!isVisible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
      {/* Header with close button - sticky */}
      <div className="sticky top-0 z-10 flex justify-between items-center p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-orange-500" />
          <span className="font-medium text-gray-900">Small Screen Notice</span>
        </div>
        <button
          onClick={handleDismiss}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X className="h-5 w-5 text-gray-500" />
        </button>
      </div>

      {/* Main content - scrollable */}
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] p-6 text-center">
        {/* Warning icon */}
        <div className="mb-6">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-orange-100 rounded-full flex items-center justify-center mb-4">
            <Smartphone className="h-8 w-8 sm:h-10 sm:w-10 text-orange-600" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 px-4">
          Better Experience on Larger Screens
        </h1>

        {/* Description */}
        <p className="text-sm sm:text-base text-gray-600 mb-6 max-w-sm leading-relaxed px-4">
          Notetube is not optimisized for small screens.
          For the best experience with dashboard, videos, and AI features, we recommend using a larger screen.
        </p>

        {/* Device recommendations */}
        <div className="grid grid-cols-2 gap-3 mb-6 max-w-xs px-4">
          <div className="flex flex-col items-center p-3 bg-green-50 rounded-lg border border-green-200">
            <Tablet className="h-6 w-6 sm:h-8 sm:w-8 text-green-600 mb-2" />
            <span className="text-xs sm:text-sm font-medium text-green-800">Large Tablet</span>
            <span className="text-xs text-green-600">Good</span>
          </div>
          <div className="flex flex-col items-center p-3 bg-green-50 rounded-lg border border-green-200">
            <Laptop className="h-6 w-6 sm:h-8 sm:w-8 text-green-600 mb-2" />
            <span className="text-xs sm:text-sm font-medium text-green-800">Laptop/Desktop</span>
            <span className="text-xs text-green-600">Good</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-3 w-full max-w-sm px-4">
          <button
            onClick={handleDismiss}
            className="w-full bg-gray-900 hover:bg-gray-800 text-white font-medium py-3 px-6 rounded-lg transition-colors"
          >
            Continue on Small Screen
          </button>
          <p className="text-xs text-gray-500">
            You can continue using Notetube, but the design is not well optimized and features are limited on smaller screens.
          </p>
        </div>

        {/* Footer note */}
        <div className="mt-6 p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200 max-w-sm mx-4">
          <p className="text-xs sm:text-sm text-blue-800">
            💡 <strong>Tip:</strong> Bookmark Notetube and return when you&apos;re on a larger device for the full experience!
          </p>
        </div>

        {/* Bottom padding for safe scrolling */}
        <div className="h-8"></div>
      </div>
    </div>
  );
}