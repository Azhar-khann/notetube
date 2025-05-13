'use client'
import React from 'react';
import { ScrollArea } from "@/app/external/components/scroll-area";
import StyledMarkdown from '@/app/components/StyledMarkdown';
import { cn } from "@/lib/utils";
import { Button } from "@/app/external/components/button";
import { RefreshCw, AlertCircle } from 'lucide-react';

interface ContentViewerProps {
  notes: string;
  className?: string;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
  contentType?: 'notes' | 'summary'; // Add this prop
}

export default function ContentViewer({ 
  notes, 
  className, 
  onRegenerate, 
  isRegenerating,
  contentType = 'notes' // Default to notes if not specified
}: ContentViewerProps) {
  return (
    <div className='h-[91vh]'>
      <div className="relative h-full md:px-3 pt-4 flex flex-col items-center">
        {onRegenerate && (
          <>
            {/* Responsive container for alert and button */}
            <div className="w-full mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4">
              {/* Alert message */}
              <div className=" w-full text-center text-gray-600">
                <span className="text-xs sm:text-sm inline-flex items-center gap-1 ml-[10%]">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 text-blue-500" />
                  Seeing formatting issues? Regenerate to fix errors in your {contentType}
                </span>
              </div>
              
              {/* Button - now part of the flex layout instead of absolute positioning */}
              <Button
                onClick={onRegenerate}
                disabled={isRegenerating}
                variant="outline"
                size="sm"
                className="flex items-center gap-1 bg-white hover:bg-gray-50 w-full sm:w-auto mt-2 sm:mt-0"
              >
                <RefreshCw className={cn("h-3 w-3", isRegenerating && "animate-spin")} />
                <span className="whitespace-nowrap text-xs sm:text-sm">
                  {isRegenerating ? "Regenerating..." : `Regenerate ${contentType.charAt(0).toUpperCase() + contentType.slice(1)}`}
                </span>
              </Button>
            </div>
          </>
        )}
        
        <ScrollArea className={cn("h-[93%] w-[95%] md:w-[92%] bg-white border-[1px] rounded-lg drop-shadow-md border-gray-300 px-5 sm:px-10 xl:px-15 2xl:px-20", className)}>
          <StyledMarkdown content={notes} />
        </ScrollArea>
      </div>
    </div>
  );
}