'use client'

import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import { Question } from '../types';
import { Noto_Serif } from 'next/font/google';
import StyledMarkdown from '@/app/collection/[collectionId]/video/[videoId]/components/StyledMarkdown';

interface QuizCardProps {
  question: Question;
  questionIndex: number;
  selectedAnswer: number | null;
  isSubmitted: boolean;
  onAnswerSelect: (questionId: number, answerIndex: number) => void;
  topicColor?: string;
}

const notoSerif = Noto_Serif({
  weight: ['400','500','600','700'],
  subsets: ['latin'],
});

function hexToRgba(hex: string, alpha = 1) {
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0,2),16);
  const g = parseInt(c.substring(2,4),16);
  const b = parseInt(c.substring(4,6),16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function QuizCard({
  question,
  questionIndex,
  selectedAnswer,
  isSubmitted,
  onAnswerSelect,
  topicColor = '#F59E0B'
}: QuizCardProps) {

  return (
    <div className="sm:p-6 px-1 py-6 space-y-4 rounded-xl">
      {/* Question */}
      <div className="flex items-start gap-3">
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 bg-gray-100 text-gray-600 mt-0.5">
          {questionIndex + 1}
        </div>
        <div className="flex-1">
          <StyledMarkdown 
            content={question.question}
            className={`
              ${notoSerif.className}
              [&>p]:text-[1rem] [&>p]:font-medium [&>p]:text-gray-600/90 [&>p]:leading-tight [&>p]:mb-0
              [&>*:first-child]:mt-0
              [&_.katex]:text-[1.05rem]
              [&_code]:text-[0.95rem]
            `}
          />
        </div>
      </div>

      {/* Options */}
      <div className="space-y-3">
        {question.choices.map((choice) => {
          const isSelected = selectedAnswer === choice.choiceIndex;
          const isCorrect = question.correctAnswer !== undefined && choice.choiceIndex === question.correctAnswer;
          const isWrong = isSubmitted && selectedAnswer === choice.choiceIndex && !isCorrect;
          const showCorrect = isSubmitted && isCorrect;

          // Get base styles
          const getContainerClass = () => {
            if (isSubmitted) {
              if (showCorrect) return 'border-green-500/50 bg-green-500/[0.06]';
              if (isWrong) return 'border-red-500/50 bg-red-500/[0.06]';
              return 'border-gray-200 bg-transparent';
            }
            if (isSelected) return 'bg-transparent';
            return 'border-gray-200 bg-transparent';
          };

          const getCircleClass = () => {
            if (isSubmitted) {
              if (showCorrect) return 'border-green-500 bg-green-500';
              if (isWrong) return 'border-red-500 bg-red-500';
              if (isSelected) return 'border-gray-300';
              return 'border-gray-300 bg-transparent';
            }
            if (isSelected) return 'bg-transparent';
            return 'border-gray-300 bg-transparent';
          };

          const getTextClass = () => {
            if (isSubmitted) {
              if (showCorrect) return 'text-green-800';
              if (isWrong) return 'text-red-800';
              return 'text-gray-600';
            }
            return 'text-gray-600';
          };

          // Inline styles only for dynamic topic color
          const containerStyle: React.CSSProperties = !isSubmitted ? {
            borderColor: isSelected ? hexToRgba(topicColor, 0.5) : undefined,
            backgroundColor: isSelected ? hexToRgba(topicColor, 0.08) : undefined,
          } : {};

          const circleStyle: React.CSSProperties = !isSubmitted && isSelected ? {
            borderColor: topicColor,
            backgroundColor: topicColor,
          } : {};

          const hoverStyle = !isSubmitted ? {
            '--hover-border': hexToRgba(topicColor, 0.5),
            '--hover-bg': hexToRgba(topicColor, 0.08),
          } as React.CSSProperties : {};

          return (
            <div
              key={choice.choiceIndex}
              onClick={() => !isSubmitted && onAnswerSelect(question.id, choice.choiceIndex)}
              className={`
                p-4 rounded-xl border transition-all duration-150 group
                ${isSubmitted ? 'cursor-default' : 'cursor-pointer hover:[border-color:var(--hover-border)] hover:[background-color:var(--hover-bg)]'}
                ${getContainerClass()}
              `}
              style={{ ...containerStyle, ...hoverStyle }}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`
                    w-5 h-5 rounded-full flex-shrink-0 mt-0.5 flex items-center justify-center border transition-all
                    ${!isSubmitted && !isSelected ? 'group-hover:[border-color:var(--hover-border)]' : ''}
                    ${getCircleClass()}
                  `}
                  style={circleStyle}
                >
                  {(isSelected || showCorrect || isWrong) && (
                    <div className="w-2 h-2 bg-white rounded-full" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <StyledMarkdown 
                    content={choice.choice}
                    className={`
                      ${getTextClass()}
                      [&>p]:text-sm [&>p]:font-normal [&>p]:leading-relaxed [&>p]:mb-0 [&>p]:${getTextClass()}
                      [&>*:first-child]:mt-0
                      [&_.katex]:text-sm
                      [&_code]:text-xs
                      [&_pre]:my-2
                    `}
                  />
                </div>

                {isSubmitted && showCorrect && (
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                )}
                {isSubmitted && isWrong && (
                  <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}