'use client'

import React, { useState } from 'react';
import { ExternalLink, Clock, Check, Award, Info } from 'lucide-react';
import { Reading } from '../types';
import DemoDisabled from '@/app/components/DemoDisabled';

interface ReadingCardProps {
  reading: Reading;
  topicColor: string;
  onToggleCompletion: (reading: Reading) => void;
  isUpdating: boolean;
}

// helper to produce a soft pill background from a hex topic color
function hexToRgba(hex: string, alpha = 0.12) {
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0,2),16);
  const g = parseInt(c.substring(2,4),16);
  const b = parseInt(c.substring(4,6),16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// helper to get authority badge info
function getAuthorityBadge(authority?: 'high' | 'medium' | 'unknown') {
  switch(authority) {
    case 'high':
      return { icon: Award, color: '#36982b', bgColor: 'rgba(150, 156, 166, 0.1)', text: 'High Authority' };
    case 'medium':
      return { icon: Award, color: '#6B7280', bgColor: 'rgba(107, 114, 128, 0.1)', text: 'Trusted Source' };
    case 'unknown':
      return null;
    default:
      return null;
  }
}

export default function ReadingCard({ reading, topicColor, onToggleCompletion, isUpdating }: ReadingCardProps) {
  const [openTooltip, setOpenTooltip] = useState(false);
  
  const isCompleted = reading.completed ?? false;
  const authorityBadge = getAuthorityBadge(reading.sourceAuthority);

  const toggleTooltip = () => {
    setOpenTooltip(prev => !prev);
  };

  return (
    <div className="relative">
      <article 
        className={`flex rounded-3xl border hover:shadow-md overflow-hidden transition-all ${isCompleted ? 'border-amber-400' : ''}`}
      >
        <div className="flex-1 p-6">
          {/* Header with title and completion */}
          <div className="flex items-start justify-between gap-3 mb-2">
            <a 
              href={reading.url} 
              target="_blank" 
              rel="noreferrer" 
              className="text-lg font-medium hover:underline text-gray-600 flex-1"
            >
              {reading.title} <ExternalLink className="w-4 h-4 inline-block ml-1 text-gray-400" strokeWidth={1.5} />
            </a>
            <div className="flex items-center gap-2">
              {/* Info icon for learning outcomes */}
              {reading.learningOutcomes && reading.learningOutcomes.length > 0 && (
                <button
                  onClick={toggleTooltip}
                  className={`flex-shrink-0 p-2 rounded-lg transition-all ${
                    openTooltip
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-blue-500'
                  }`}
                  title="View learning outcomes"
                >
                  <Info className="w-4 h-4" strokeWidth={2}/>
                </button>
              )}
              {/* Completion button (saves, so it's off in the read-only demo) */}
              <DemoDisabled side="bottom" align="end">
              <button
                onClick={() => onToggleCompletion(reading)}
                disabled={isUpdating}
                className={`flex-shrink-0 p-2 rounded-lg transition-all ${
                  isCompleted
                    ? 'bg-yellow-600 text-white '
                    : 'bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-600'
                } `}
                title={isCompleted ? 'Mark as unread' : 'Mark as completed'}
              >
                <Check className="w-4 h-4" />
              </button>
              </DemoDisabled>
            </div>
          </div>

          {/* Source info with credentials and authority */}
          <div className="flex items-center gap-2 flex-wrap text-sm text-gray-500 mb-3">
            <span>{reading.source}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> 
              {reading.readMinutes ?? '—'} min
            </span>
            {authorityBadge && (
              <>
                <span>•</span>
                <div 
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{ 
                    backgroundColor: authorityBadge.bgColor,
                    color: authorityBadge.color 
                  }}
                >
                  <authorityBadge.icon className="w-3 h-3" />
                  {authorityBadge.text}
                </div>
              </>
            )}
          </div>

          {/* Author credentials */}
          {reading.authorCredentials && (
            <div className="text-xs text-gray-500 mb-3 italic">
              By {reading.authorCredentials}
            </div>
          )}

          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{reading.excerpt}</p>

          {/* Tags */}
          <div className="flex items-center gap-2 flex-wrap">
            {reading.tags?.slice(0, 4).map(tag => (
              <span
                key={tag}
                className="text-xs px-2 py-1 rounded-full"
                style={{
                  backgroundColor: hexToRgba(topicColor, 0.12),
                  color: '#565e69',
                  border: `1px solid ${hexToRgba(topicColor, 0.18)}`
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </article>

      {/* Learning outcomes tooltip */}
      {reading.learningOutcomes && reading.learningOutcomes.length > 0 && openTooltip && (
        <>
          {/* Backdrop to close tooltip */}
          <div 
            className="fixed inset-0 z-10"
            onClick={() => setOpenTooltip(false)}
          />
          <div 
            className="learning-tooltip absolute left-[55%] top-[70%] ml-4 w-72 bg-[#fbf6ec] border rounded-2xl shadow-lg p-4 transition-all duration-200 z-20 pointer-events-none transform -translate-y-1/2"
          >
            <h4 className="text-sm font-semibold text-gray-600 mb-3 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: topicColor }} />
              You&apos;ll Learn:
            </h4>
            <ul className="space-y-2">
              {reading.learningOutcomes.map((outcome, idx) => (
                <li key={idx} className="text-sm text-gray-600 font-normal flex items-start gap-2">
                  <Check className="w-3 h-3 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}