'use client'
import { X, List, Zap, Library, PlayCircle } from 'lucide-react';
import { redirectToLemonSqueezyCheckout } from '@/lib/lemonsqueezy';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason: 'start-trial' | 'subscribe' | 'general-upgrade';
  userId: string;
}

export default function UpgradeModal({ isOpen, onClose, reason, userId }: UpgradeModalProps) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const handleUpgrade = async () => {
    if (!userId) {
      console.error('User ID is required for checkout');
      return;
    }
    
    console.log('Initiating upgrade process for user:', userId);
    setIsRedirecting(true);
    try {
      const checkoutUrl = await redirectToLemonSqueezyCheckout({ userId });
      window.location.href = checkoutUrl;
    } catch (error) {
      console.error('Failed to redirect to checkout:', error);
      setIsRedirecting(false);
    }
  };

  const getMessage = () => {
    if (reason === 'start-trial') {
      return {
        title: "Start your free trial",
        description: "Get 7 days of full access — unlimited videos, playlists, AI features, and more. No charge until your trial ends.",
      };
    }
    if (reason === 'subscribe') {
      return {
        title: "Your trial has ended",
        description: "Subscribe to continue adding videos and unlock all features.",
      };
    }
    return {
      title: "Upgrade to Pro",
      description: "Unlock unlimited videos, playlists, and more with a Pro subscription!",
    };
  };

  const message = getMessage();

  return createPortal(
    <>
      {/* Modal Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-[100] animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="fixed inset-0 z-[101] overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div 
            className="relative w-full max-w-lg rounded-3xl shadow-2xl animate-in zoom-in-95 duration-200 p-8 bg-[#f9f5ed]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button 
              onClick={onClose}
              className="absolute top-6 right-6 p-2 hover:bg-white/50 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>

            {/* Content */}
            <div className="text-center">
              {/* Icon */}
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto">
                <Zap className="w-10 h-10 text-gray-600" strokeWidth={1.5}/>
              </div>

              {/* Title */}
              <h2 className="text-2xl font-medium font-serif text-gray-600 mb-3">
                {message.title}
              </h2>
              
              {/* Description */}
              <p className="text-gray-600 text-sm w-[80%] mx-auto mb-8">
                {message.description}
              </p>

              {/* Pro Features */}
              <div className="p-6 mb-8 text-left">
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-gray-600" strokeWidth={1.5}/>
                  Pro Features
                </h3>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <PlayCircle className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" strokeWidth={1.5}/>
                    <div>
                      <div className="font-medium text-gray-600 text-sm">Unlimited Videos</div>
                      <div className="text-sm text-gray-600">Add as many videos as you want</div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <List className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" strokeWidth={1.5}/>
                    <div>
                      <div className="font-medium text-gray-600 text-sm">AI-Powered Features</div>
                      <div className="text-sm text-gray-600">AI assistance, key insights, and more</div>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Library className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" strokeWidth={1.5}/>
                    <div>
                      <div className="font-medium text-gray-600 text-sm">Grow Your Library</div>
                      <div className="text-sm text-gray-600">Build an unlimited collection of videos</div>
                    </div>
                  </li>
                </ul>
              </div>

              {/* CTA Button */}
              <button
                onClick={handleUpgrade}
                disabled={isRedirecting || !userId}
                className="w-[45%] mx-auto px-2 py-3 button-color text-white rounded-full font-medium hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRedirecting ? 'Redirecting...' : reason === 'start-trial' ? 'Start Free Trial' : 'Subscribe Now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}