'use client'

import { IconLock, IconPlus } from "@tabler/icons-react"

interface LimitReachedButtonProps {
  subscription: 'free' | 'pro'
  type: 'collection' | 'video'
}

export function LimitReachedButton({ subscription, type }: LimitReachedButtonProps) {
  const messages = {
    collection: {
      free: "Upgrade to Pro for unlimited collections",
      pro: "Reactivate your subscription to add more collections",
      button: "Add collection"
    },
    video: {
      free: "Upgrade to Pro for unlimited videos",
      pro: "Reactivate your subscription to add more Videos",
      button: "Add Videos"
    }
  }

  const message = subscription === 'free' 
    ? messages[type].free
    : messages[type].pro

  return (
    <div className="relative group">
      <button 
        disabled
        className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 sm:py-4 bg-gray-100 border border-gray-200 rounded-lg cursor-not-allowed transition-colors"
      >
        <IconPlus className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400" />
        <IconLock className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
        <span className="text-xs sm:text-sm font-medium text-gray-400">
          {messages[type].button}
        </span>
      </button>
      
      <div className="absolute right-0 w-48 sm:w-64 p-2 mt-2 bg-gray-900 text-white text-xs rounded-md 
        opacity-0 group-hover:opacity-100 transition-opacity duration-200 
        -bottom-12 shadow-lg z-50">
        {message}
      </div>
    </div>
  )
}