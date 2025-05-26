'use client'
import React from 'react';
import { Button } from '../external/components/button';
import { Folder, Files } from "lucide-react";
import { useQuery } from '@tanstack/react-query';
import { redirectToLemonSqueezyCheckout } from '@/lib/lemonsqueezy';
import { useAuth } from '@clerk/nextjs'
import { useState } from 'react';
import { Loader2 } from 'lucide-react';


interface UpgradeBannerProps {
  type: 'collection' | 'video';
  limit: number;
}

const UpgradeBanner = ({ type, limit }: UpgradeBannerProps) => {
    const Icon = type === 'collection' ? Folder : Files;
    const { userId } = useAuth()
    const [isLoading, setIsLoading] = useState(false)

    const { data: collections, isLoading:collectionsLoading } = useQuery<Record<string, unknown>[]>({
        queryKey: ['collections'],
        enabled: type === 'collection',
        initialData: [],
    });

    const { data: videos, isLoading:videosloading } = useQuery<Record<string, unknown>[]>({
        queryKey: ['videos'],
        enabled: type === 'video',
        initialData: [],
    });

    async function upgradeToPro() {
        try {
          setIsLoading(true);
          const checkoutUrl = await redirectToLemonSqueezyCheckout({userId:userId!})
          window.location.href = checkoutUrl as string;
        } catch (error) {
          console.error('Error upgrading to pro:', error);
          setIsLoading(false);
        }
    }

  if (type === 'collection' && collectionsLoading && collections?.length != 0) return null;
  if (type === 'video' && videosloading && videos?.length != 0) return null;
  
  const getMessage = () => {
    const itemType = type === 'collection' ? 'collection' : 'Video';
    return {
      title: `Free Plan Limit: ${limit} ${itemType}${limit > 1 ? 's' : ''}`,
      description: `Upgrade to Pro to create unlimited ${itemType.toLowerCase()}s`
    };
  };

  const { title, description } = getMessage();

  return (
    <div className="mt-6 mb-8 flex justify-center">
      <div className="w-96 flex flex-col items-center justify-center rounded-lg border bg-white p-6 text-center shadow-sm">
        <Icon className="h-10 w-10 text-gray-800" />
        <h3 className="mt-3 text-base font-medium text-gray-900">
          {title}
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          {description}
        </p>
        <Button 
          className="mt-4 bg-black text-white hover:bg-gray-800"
          size="sm"
          onClick={upgradeToPro}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin mr-2" />
              Redirecting...
            </>
          ) : (
            'Upgrade to Pro'
          )}
        </Button>
      </div>
    </div>
  );
};

export default UpgradeBanner;