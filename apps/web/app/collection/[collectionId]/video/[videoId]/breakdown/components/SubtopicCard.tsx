"use client";

import React from "react";
import { Clock, Maximize2, PlayCircle } from "lucide-react";
import StyledMarkdown from "@/app/collection/[collectionId]/video/[videoId]/components/StyledMarkdown";
import { Subtopic } from "../types";
import DemoDisabled from "@/app/components/DemoDisabled";
import { DEMO_TOOLTIPS } from "@/lib/demo";

interface SubtopicCardProps {
  subtopic: Subtopic;
  mainTopicColor: string;
  onOpenModal: (subtopic: Subtopic, mainTopicColor: string) => void;
}

export default function SubtopicCard({
  subtopic,
  mainTopicColor,
  onOpenModal,
}: SubtopicCardProps) {
  return (
    <article className="flex rounded-3xl border hover:shadow-md overflow-hidden transition-all">
      <div className="flex-1 p-6">
        {/* Header with title and expand button */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-lg font-medium text-gray-600 font-serif flex-1">
            {subtopic.title}
          </h3>
          {/* Expand Button (opens AI-generated details, off in the read-only demo) */}
          <DemoDisabled tooltip={DEMO_TOOLTIPS.subtopicDetails} side="bottom" align="end" className="flex-shrink-0">
          <button
            onClick={() => onOpenModal(subtopic, mainTopicColor)}
            className="flex-shrink-0 p-2 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700 transition-all"
            title="View details"
          >
            <Maximize2 className="w-4 h-4" strokeWidth={2} />
          </button>
          </DemoDisabled>
        </div>

        {/* Timestamp and duration */}
        <div className="flex items-center gap-2 text-sm text-[#915a43] mb-3">
          <span className="inline-flex items-center gap-1">
            <PlayCircle className="w-3 h-3" />
            {subtopic.timestamp}
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {subtopic.duration}
          </span>
        </div>

        {/* Description */}
        <div className="text-sm text-gray-600 mb-4">
          <StyledMarkdown
            content={subtopic.description}
            className="[&>p]:text-sm [&>p]:m-0 [&>p]:mb-0"
          />
        </div>

        {/* Key Points */}
        <ul className="space-y-1.5 mb-4">
          {subtopic.keyPoints?.map((point: string, pointIndex: number) => (
            <li key={pointIndex} className="flex items-start gap-2">
              <span
                className="text-lg leading-none mt-0.5"
                style={{ color: mainTopicColor }}
              >
                •
              </span>
              <span className="text-sm text-gray-600 leading-relaxed flex-1">
                <StyledMarkdown
                  content={point}
                  className="[&>p]:inline [&>p]:text-sm [&>p]:m-0 [&_.katex]:text-sm"
                />
              </span>
            </li>
          ))}
        </ul>

        {/* Tags */}
        <div className="flex items-center gap-2 flex-wrap">
          {subtopic.tags?.map((tag: string, tagIndex: number) => (
            <span
              key={tagIndex}
              className="text-xs px-2 py-1 rounded-full"
              style={{
                backgroundColor: `${mainTopicColor}20`,
                color: "#565e69",
                border: `1px solid ${mainTopicColor}30`,
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}