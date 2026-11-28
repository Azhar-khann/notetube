'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, X, MoveDiagonal2 } from 'lucide-react';

interface DraggableYouTubePlayerProps {
  videoId: string;
  videoTitle?: string;
  onClose?: () => void;
}

const MIN_WIDTH = 320;
const MIN_HEIGHT = 180;
const MAX_WIDTH = 1280;
const MAX_HEIGHT = 720;

export default function DraggableYouTubePlayer({ videoId, videoTitle, onClose }: DraggableYouTubePlayerProps) {
  const [position, setPosition] = useState({ x: 20, y: 15 });
  const [size, setSize] = useState({ width: 400, height: 225 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const playerRef = useRef<HTMLDivElement>(null);

  // Set initial position when component mounts
  useEffect(() => {
    const playerHeight = 225 + 44; // video height + header height
    setPosition({
      x: window.innerWidth - 420, // 400px width + 20px margin
      y: window.innerHeight - playerHeight - 60, // margin from bottom
    });
  }, []);

  // Handle drag start
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  }, [position]);

  // Handle resize start
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsResizing(true);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: size.width,
      height: size.height,
    });
  }, [size]);

  // Handle mouse move for dragging and resizing
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const newX = e.clientX - dragStart.x;
        const newY = e.clientY - dragStart.y;

        // Keep within viewport bounds
        const maxX = window.innerWidth - size.width;
        const maxY = window.innerHeight - size.height - 44; // 44px for header

        setPosition({
          x: Math.max(0, Math.min(newX, maxX)),
          y: Math.max(0, Math.min(newY, maxY)),
        });
      }

      if (isResizing) {
        const deltaX = e.clientX - resizeStart.x;
        const deltaY = e.clientY - resizeStart.y;

        let newWidth = resizeStart.width + deltaX;
        let newHeight = resizeStart.height + deltaY;

        // Maintain 16:9 aspect ratio
        const aspectRatio = 16 / 9;
        newHeight = newWidth / aspectRatio;

        // Enforce min/max constraints
        newWidth = Math.max(MIN_WIDTH, Math.min(newWidth, MAX_WIDTH));
        newHeight = Math.max(MIN_HEIGHT, Math.min(newHeight, MAX_HEIGHT));

        // Keep within viewport
        if (position.x + newWidth > window.innerWidth) {
          newWidth = window.innerWidth - position.x;
          newHeight = newWidth / aspectRatio;
        }
        if (position.y + newHeight + 44 > window.innerHeight) {
          newHeight = window.innerHeight - position.y - 44;
          newWidth = newHeight * aspectRatio;
        }

        setSize({ width: newWidth, height: newHeight });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
      document.body.style.cursor = isDragging ? 'grabbing' : 'nwse-resize';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
  }, [isDragging, isResizing, dragStart, resizeStart, position, size]);

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div
      ref={playerRef}
      className="fixed z-50 bg-white rounded-2xl shadow-2xl overflow-hidden"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: `${size.width}px`,
        pointerEvents: 'auto',
      }}
    >
      {/* Header - Draggable */}
      <div
        className="bg-gray-800 text-white px-4 py-2 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        onMouseDown={handleDragStart}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Play className="w-4 h-4 text-white flex-shrink-0" />
          <span className="text-sm font-medium truncate">
            {videoTitle || 'Video Player'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleClose}
            className="p-1.5 hover:bg-gray-700 rounded-full transition-colors"
            title="Close"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Video Player */}
      <div className="relative bg-black" style={{ height: `${size.height}px` }}>
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title={videoTitle || 'YouTube video player'}
        />
      </div>

      {/* Resize Handle - Outside the iframe container */}
      <div
        className="absolute bottom-0 right-0 w-6 h-6 cursor-nwse-resize group z-10"
        onMouseDown={handleResizeStart}
        style={{ 
          background: 'linear-gradient(135deg, transparent 50%, rgba(255,255,255,0.3) 50%)',
        }}
      >
        <div className="absolute bottom-0.5 right-0.5 w-3 h-3 flex flex-col gap-0.5 items-end justify-end">
          <MoveDiagonal2 className="w-3 h-3 text-white opacity-50 group-hover:opacity-100" />
        </div> 
      </div> 
    </div>
  );
}