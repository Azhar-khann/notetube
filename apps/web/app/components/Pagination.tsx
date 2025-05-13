'use client'

import { Button } from "@/app/external/components/button";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  hasMore?: boolean;
  onPageChange: (page: number) => void;
  className?: string;
  variant?: 'default' | 'compact' | 'minimal';
}

export function Pagination({ 
  currentPage, 
  totalPages, 
  hasMore = false,
  onPageChange, 
  className = '',
  variant = 'default'
}: PaginationProps) {
  
  if (totalPages <= 1) return null;

  return (
    <div className={`flex justify-center mt-8 mb-4 ${className}`}>
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="border-gray-300 text-gray-800 hover:bg-gray-50 bg-white"
        >
          Previous
        </Button>
        
        <div className="flex items-center gap-1">
          {totalPages <= 5 ? (
            // Show all pages if 5 or fewer
            Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => onPageChange(i + 1)}
                className={`h-8 w-8 flex items-center justify-center rounded-md text-sm bg-white
                  ${currentPage === i + 1 
                    ? 'text-gray-900 font-medium border border-gray-300 shadow-md' 
                    : 'text-gray-700 hover:bg-gray-100 border border-transparent hover:border-gray-200'
                  }`}
              >
                {i + 1}
              </button>
            ))
          ) : (
            // Show pagination with ellipsis for many pages
            <>
              {/* First page */}
              <button
                onClick={() => onPageChange(1)}
                className={`h-8 w-8 flex items-center justify-center rounded-md text-sm bg-white
                  ${currentPage === 1 
                    ? 'text-gray-900 font-medium border border-gray-300 shadow-md' 
                    : 'text-gray-700 hover:bg-gray-100 border border-transparent hover:border-gray-200'
                  }`}
              >
                1
              </button>
              
              {/* Left ellipsis */}
              {currentPage > 3 && (
                <span className="text-gray-400">...</span>
              )}
              
              {/* Current page and neighbors */}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(page => Math.abs(page - currentPage) <= 1 && page !== 1 && page !== totalPages)
                .map(page => (
                  <button
                    key={page}
                    onClick={() => onPageChange(page)}
                    className={`h-8 w-8 flex items-center justify-center rounded-md text-sm bg-white
                      ${currentPage === page 
                        ? 'text-gray-900 font-medium border border-gray-300 shadow-md' 
                        : 'text-gray-700 hover:bg-gray-100 border border-transparent hover:border-gray-200'
                      }`}
                  >
                    {page}
                  </button>
                ))
              }
              
              {/* Right ellipsis */}
              {currentPage < totalPages - 2 && (
                <span className="text-gray-400">...</span>
              )}
              
              {/* Last page */}
              <button
                onClick={() => onPageChange(totalPages)}
                className={`h-8 w-8 flex items-center justify-center rounded-md text-sm bg-white
                  ${currentPage === totalPages 
                    ? 'text-gray-900 font-medium border border-gray-300 shadow-md' 
                    : 'text-gray-700 hover:bg-gray-100 border border-transparent hover:border-gray-200'
                  }`}
              >
                {totalPages}
              </button>
            </>
          )}
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!hasMore}
          className="border-gray-300 text-gray-800 hover:bg-gray-50 bg-white"
        >
          Next
        </Button>
      </div>
    </div>
  );
}