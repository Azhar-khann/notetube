'use client'

import { useState } from 'react';
import { Clock } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import TopicTree from './components/TopicTree';
import SubtopicModal from './components/SubtopicModal';
import SubtopicCard from './components/SubtopicCard';
import GenerateBreakdown from './components/GenerateBreakdown';
import StyledMarkdown from '@/app/collection/[collectionId]/video/[videoId]/components/StyledMarkdown';
import { fetchBreakdown } from './apiCalls';
import { getTopicColor } from '../constants/colors';
import type { Breakdown, Subtopic } from './types';

// Helper to format seconds to MM:SS
const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
        <p className="font-medium text-gray-900">{payload[0].name}</p>
        <p className="text-sm text-gray-600">{payload[0].value}% of lesson</p>
      </div>
    );
  }
  return null;
}; 

export default function BreakdownPage({ params }: { params: { collectionId: string; videoId: string } }) {
  const [selectedSubtopic, setSelectedSubtopic] = useState<Subtopic | null>(null);
  const [selectedMainTopicColor, setSelectedMainTopicColor] = useState<string>('#000');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { getToken } = useAuth();

  // Fetch breakdown data
  const { data: breakdownData, isLoading, error } = useQuery<Breakdown | null>({
    queryKey: ['breakdown', params.videoId],
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error('No authentication token');
      return fetchBreakdown(token, params.videoId);
    },
  });

  const handleOpenModal = (subtopic: Subtopic, mainTopicColor: string) => {
    setSelectedSubtopic(subtopic);
    setSelectedMainTopicColor(mainTopicColor);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTimeout(() => {
      setSelectedSubtopic(null);
    }, 200);
  };

  if (isLoading) return

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">Failed to load breakdown</p>
          <p className="text-gray-600 text-sm">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  // No breakdown - show generate component
  if (!breakdownData) {
    return <GenerateBreakdown videoId={params.videoId} />;
  }

  // Calculate topic breakdown percentages
  const topicBreakdown = breakdownData.mainTopics.map((topic) => ({
    name: topic.name,
    value: Math.round((topic.duration / breakdownData.videoDuration) * 100),
  }));

  return (
    <div className=''>
    <div className="sm:w-[80%] mx-auto sm:px-8 px-2 py-12 ">
      
      {/* Video Title - Centered */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-600 rounded-full text-sm font-medium mb-4">
          <Clock className="w-4 h-4" />
          {formatDuration(breakdownData.videoDuration)}
        </div>
        <h1 className="sm:text-[2.6rem] text-3xl font-normal text-gray-600/90 font-serif mb-6">
          {breakdownData.title}
        </h1>
        <div className="w-24 h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full"></div>
      </div>

      {/* Brief Overview */}
      <div className="max-w-4xl mx-auto mb-4">
        <div className="sm:p-8 py-6 px-4">
          <div className="flex items-start gap-4 mb-4">
            <h2 className="text-2xl font-medium text-gray-600/90 font-serif">Lesson Overview</h2>
          </div>
          <div className="text-[1rem] text-gray-600 leading-relaxed">
            <StyledMarkdown 
              content={breakdownData.overview}
              className="[&>p]:text-[1rem] [&>p]:text-gray-600 [&>p]:leading-relaxed [&>p]:mb-4 [&>p:last-child]:mb-0"
            />
          </div>
        </div>
      </div>

    {/* Topic Breakdown Pie Chart */}
    <div className="mb-4">
      <div className="p-8 ">
      <div className="text-center">
      <h2 className="sm:text-4xl text-3xl font-medium text-gray-600/90 font-serif mb-2">Topic Breakdown</h2>
      <p className="text-gray-500 sm:text-base text-sm">How time is distributed across different concepts</p>
      </div>
      
      <div className="w-full sm:w-[80%] mx-auto sm:h-[24rem] h-[20rem]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
        <Pie
        data={topicBreakdown}
        cx="50%"
        cy="50%"
        outerRadius={130}
        innerRadius={60}
        paddingAngle={2}
        dataKey="value"
        label={({ value }) => `${value}%`}
        labelLine={false}
        style={{ fontWeight: 'bold' }}
        className="sm:text-base text-xs"
        >
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {topicBreakdown.map((entry: any, index: number) => (
          <Cell key={`cell-${index}`} fill={getTopicColor(index)} />
        ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend 
        verticalAlign="bottom"
        height={30}
        iconType="circle"
        iconSize={10}
        wrapperStyle={{ fontSize: 'clamp(12px, 2.5vw, 15px)' }}
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter={(value, _entry: any, index: number) => {
          const colorIndex = topicBreakdown.findIndex(item => item.name === value);
          return (
          <span style={{ color: getTopicColor(colorIndex !== -1 ? colorIndex : index), fontWeight: 500, marginRight: 8 }}>
              {value} 
          </span>
          );
        }}
        />
        </PieChart>
      </ResponsiveContainer>
      </div>
      </div>
    </div>

      {/* Core Concepts Grid */}
      <div>
        <div className="text-center mb-20 mt-14">
          <h2 className="sm:text-5xl text-3xl font-medium text-gray-600/90 font-serif mb-3">Core Concepts</h2>
          <p className="text-gray-500">Key ideas and principles covered in this lesson</p>
        </div>

        <div className="space-y-16">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {breakdownData.mainTopics.map((mainTopic: any, topicIndex: number) => (
            <section key={topicIndex} className="space-y-6">
            {/* Main Topic Header */}
            <div className="space-y-3">
                <div className="flex items-center gap-4">
                <div
                    className="w-3 h-10 rounded-full"
                    style={{ background: getTopicColor(topicIndex) }}
                />
                <h2 className="text-2xl font-medium font-serif text-gray-600/90">
                    {mainTopic.name}
                </h2>
                </div>
                <p className="text-gray-600 text-base leading-relaxed ml-7 max-w-2xl">
                {mainTopic.description}
                </p>
            </div>

            {/* Subtopics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {mainTopic.subtopics.map((subtopic: Subtopic) => (
                <div key={subtopic.id} className="relative">
                    <SubtopicCard
                      subtopic={subtopic}
                      mainTopicColor={getTopicColor(topicIndex)}
                      onOpenModal={handleOpenModal}
                    />
                </div>
                ))}
            </div>
            </section>
            ))}
            </div>
        </div>

      {/* Topic Progress Section */}
      {breakdownData.conceptMap && (
        <div className="mb-16">
          <TopicTree data={breakdownData.conceptMap} />
        </div>
      )}

      {/* Key Takeaways Section */}
    <div className="mt-16 mb-12">
      <div className="text-center mb-12">
        <h2 className="sm:text-4xl text-3xl font-medium text-gray-600/90 font-serif mb-2">Key Takeaways</h2>
        <p className="text-gray-500">The most important insights from this lesson</p>
        <div className="w-24 h-1 mt-4 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full"></div>
      </div>
      
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {breakdownData.keyTakeaways.map((takeaway: any, index: number) => (
          <div 
            key={index} 
            className="group relative  rounded-2xl border border-gray-200 hover:border-yellow-500/50 p-6 transition-all duration-300 hover:shadow-lg"
          >
            
            
            
            
            <div className="ml-2">
              {/* Title */}
              <h3 className="text-xl font-medium font-serif text-gray-700 mb-4 flex items-center gap-2">
                {takeaway.title}
              </h3>
              
              {/* Points */}
              <ul className="space-y-3">
                {takeaway.description.map((point: string, pointIndex: number) => (
                  <li key={pointIndex} className="flex items-start gap-3">
                    <span 
                      className="flex-shrink-0 w-2 h-2 bg-gray-300/90 rounded-full mt-2"
                      
                    />
                    <span className="text-gray-600 leading-relaxed flex-1 text-[0.95rem]">
                      <StyledMarkdown 
                        content={point}
                        className="[&>p]:inline [&>p]:m-0 [&_.katex]:text-base"
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
      
      
    </div>
    </div>

    {/* Modal */}
    <SubtopicModal
      isOpen={isModalOpen}
      onClose={handleCloseModal}
      subtopic={selectedSubtopic}
      mainTopicColor={selectedMainTopicColor}
      videoId={params.videoId}
    />
    </div>
  );
}