import React from 'react';

type LoadingVariant = 'default' | 'spinner' | 'dots' | 'shimmer' | 'chart' | 'list';

interface CardLoadingProps {
  variant?: LoadingVariant;
  className?: string;
  showAvatar?: boolean;
  showTitle?: boolean;
  showSubtitle?: boolean;
  lines?: number;
  height?: string | number;
  animated?: boolean;
  count?: number;
  // Quantity controls for different elements
  listItems?: number;
  chartBars?: number;
  avatarCount?: number;
  titleLines?: number;
}

const CardLoading: React.FC<CardLoadingProps> = ({ 
  variant = 'default', 
  className = '',
  showAvatar = false,
  showTitle = true,
  showSubtitle = false,
  lines = 3,
  height = 'auto',
  animated = true,
  count = 1,
  // Quantity controls
  listItems = 3,
  chartBars = 7,
  avatarCount = 1,
  titleLines = 1
}) => {
  
// Shimmer animation styles (more subtle)
const shimmerStyles = animated ? {
    background: 'linear-gradient(90deg, #f5f5f5 20%, #ececec 50%, #f5f5f5 80%)',
    backgroundSize: '200% 100%',
    backgroundPosition: '100% 0',
    animation: 'shimmer 2.8s cubic-bezier(0.4,0,0.2,1) infinite',
    opacity: 0.85
} : {
    background: '#f5f5f5',
    opacity: 0.85
};

  const baseClasses = "";
  const skeletonClasses = `rounded ${animated ? '' : 'bg-gray-200'}`;

  // Shimmer keyframes - we'll add this as a style tag
  const shimmerKeyframes = `
    @keyframes shimmer {
      0% {
        background-position: -200% 0;
      }
      100% {
        background-position: 200% 0;
      }
    }
  `;

  const renderDefault = () => (
    <div className={`${baseClasses} p-4 space-y-4 ${className}`} style={{ height }}>
      {animated && (
        <style>
          {shimmerKeyframes}
        </style>
      )}
      
      {showAvatar && (
        <div className="space-y-3">
          {Array.from({ length: avatarCount }, (_, i) => (
            <div key={i} className="flex items-center space-x-3">
              <div 
                className={`${skeletonClasses} h-10 w-10 rounded-full`}
                style={shimmerStyles}
              ></div>
              <div className="space-y-2 flex-1">
                <div 
                  className={`${skeletonClasses} h-4 w-3/4`}
                  style={shimmerStyles}
                ></div>
                <div 
                  className={`${skeletonClasses} h-3 w-1/2`}
                  style={shimmerStyles}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {showTitle && (
        <div className="space-y-2">
          {Array.from({ length: titleLines }, (_, i) => (
            <div 
              key={i} 
              className={`${skeletonClasses} h-6 w-${i === 0 ? '3/4' : '1/2'}`}
              style={shimmerStyles}
            ></div>
          ))}
        </div>
      )}
      
      {showSubtitle && (
        <div 
          className={`${skeletonClasses} h-4 w-1/2`}
          style={shimmerStyles}
        ></div>
      )}
      
      <div className="space-y-3">
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className={`${skeletonClasses} h-4`}
            style={{
              width: i === lines - 1 ? '60%' : '100%',
              ...shimmerStyles
            }}
          ></div>
        ))}
      </div>
    </div>
  );

  const renderSpinner = () => (
    <div className={`flex items-center justify-center p-8 ${className}`} style={{ height }}>
      <div className="relative">
        <div className={`w-12 h-12 border-4 border-gray-200 border-t-blue-500 rounded-full ${animated ? 'animate-spin' : ''}`}></div>
      </div>
    </div>
  );

  const renderDots = () => (
    <div className={`flex items-center justify-center p-8 ${className}`} style={{ height }}>
      <div className="flex space-x-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`w-3 h-3 bg-blue-500 rounded-full ${animated ? 'animate-bounce' : ''}`}
            style={animated ? {
              animationDelay: `${i * 0.1}s`,
              animationDuration: '0.6s'
            } : {}}
          ></div>
        ))}
      </div>
    </div>
  );

  const renderShimmer = () => (
    
    <div className={`${baseClasses} p-4 ${className}`} >
      {animated && (
        <style>
          {shimmerKeyframes}
        </style>
      )}
      <div 
        className="w-full h-full rounded-lg"
        style={shimmerStyles}
      ></div>
    </div>
  );

  const renderChart = () => (
    <div className={`${baseClasses} p-4 space-y-4 ${className}`} style={{ height }}>
      {animated && (
        <style>
          {shimmerKeyframes}
        </style>
      )}
      
      <div 
        className={`${skeletonClasses} h-6 w-1/2 mb-4`}
        style={shimmerStyles}
      ></div>
      
      <div className="flex items-end space-x-2 h-32">
        {Array.from({ length: chartBars }, (_, i) => (
          <div
            key={i}
            className={`${skeletonClasses} w-full`}
            style={{
              height: `${Math.random() * 60 + 40}%`,
              ...shimmerStyles
            }}
          ></div>
        ))}
      </div>
      
      <div className="flex justify-between">
        {Array.from({ length: chartBars }, (_, i) => (
          <div 
            key={i} 
            className={`${skeletonClasses} h-3 w-8`}
            style={shimmerStyles}
          ></div>
        ))}
      </div>
    </div>
  );

  const renderList = () => (
    <div className={`${baseClasses} p-4 space-y-3 ${className}`} style={{ height }}>
      {animated && (
        <style>
          {shimmerKeyframes}
        </style>
      )}
      
      {Array.from({ length: listItems }, (_, i) => (
        <div key={i} className="flex items-center space-x-3">
          <div 
            className={`${skeletonClasses} h-8 w-8 rounded`}
            style={shimmerStyles}
          ></div>
          <div className="flex-1 space-y-2">
            <div 
              className={`${skeletonClasses} h-4 w-3/4`}
              style={shimmerStyles}
            ></div>
            <div 
              className={`${skeletonClasses} h-3 w-1/2`}
              style={shimmerStyles}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );

  const variants: Record<LoadingVariant, () => JSX.Element> = {
    default: renderDefault,
    spinner: renderSpinner,
    dots: renderDots,
    shimmer: renderShimmer,
    chart: renderChart,
    list: renderList
  };

  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <React.Fragment key={i}>
          {variants[variant] ? variants[variant]() : renderDefault()}
        </React.Fragment>
      ))}
    </>
  );
};

export { CardLoading };


