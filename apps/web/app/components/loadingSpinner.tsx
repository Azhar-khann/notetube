// LoadingSpinner.tsx
import { useEffect, useState } from 'react';

export const LoadingSpinner = () => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 400);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-full flex items-center justify-center">
      <div className='w-[70%] sm:w-[70%] md:w-[50%] lg:w-[40%] xl:w-[25%] mb-32'>
        <div className="flex flex-col items-center space-y-4 sm:space-y-8 bg-white border-[1px] border-gray-200 p-6 sm:p-10 lg:p-16 rounded-md shadow-md">
          {/* Main loader animation */}
          <div className="relative">
            <div className="flex space-x-1 sm:space-x-2">
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="w-2 sm:w-3 h-8 sm:h-12 bg-gray-600 rounded-full animate-pulse"
                  style={{
                    animationDelay: `${i * 0.15}s`,
                    animation: 'pulse 1.5s ease-in-out infinite'
                  }}
                />
              ))}
            </div>
            
            {/* Circular progress */}
            <div className="absolute -inset-3 sm:-inset-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full sm:border-4 border-gray-800 border-t-gray-300 animate-spin " />
            </div>
          </div>

          {/* Loading text */}
          <div className="space-y-1 sm:space-y-2 text-center">
            <p className="text-base sm:text-lg text-gray-700 font-medium tracking-wide">
              Checking for content{dots}
            </p>
            <p className="text-xs sm:text-sm text-gray-600 font-light">
              This may take a moment
            </p>
          </div>

          {/* Decorative elements */}
          <div className="flex space-x-0.5 sm:space-x-1 mt-2 sm:mt-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-gray-800"
                style={{
                  animation: 'pulse 1s ease-in-out infinite',
                  animationDelay: `${i * 0.2}s`
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};


