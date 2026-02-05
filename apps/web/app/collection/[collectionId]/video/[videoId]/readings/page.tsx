'use client'

import React from 'react';
import { Clock } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs'; // or your auth provider
import { fetchReadings, updateReadingStatus } from './apiCalls';
import { Reading } from './types';
import { useToast } from '@/app/external/hooks/use-toast';
import ReadingCard from './components/ReadingCard';
import { getTopicColor } from '../constants/colors';
import GenerateReadings from './components/GenerateReadings';

export default function ReadingsPage({ params }: { params: { collectionId: string; videoId: string } }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();

  // Fetch readings data
  const { data: readingsData, isLoading } = useQuery({
    queryKey: ['readings', params.videoId],
    queryFn: async () => {
      const token = await getToken();
      return fetchReadings(params.videoId, token || '');
    },
  });

  // Mutation for updating reading status with optimistic updates
  const updateStatusMutation = useMutation({
    mutationFn: async ({ readingId, completed }: { readingId: number; completed: boolean }) => {
      const token = await getToken();
      return updateReadingStatus(params.videoId, readingId, completed, token || '');
    },
    onMutate: async ({ readingId, completed }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['readings', params.videoId] });

      // Snapshot the previous value
      const previousReadings = queryClient.getQueryData(['readings', params.videoId]);

      // Optimistically update the cache
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      queryClient.setQueryData(['readings', params.videoId], (old: any) => {
        if (!old) return old;
        
        return {
          ...old,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          readings: old.readings.map((topicGroup: any) => ({
            ...topicGroup,
            readings: topicGroup.readings.map((reading: Reading) =>
              reading.id === readingId
                ? { ...reading, completed }
                : reading
            ),
          })),
        };
      });

      // Return context with the previous value
      return { previousReadings };
    },
    onSuccess: (updatedReading) => {
      toast({
        title: updatedReading.completed ? "Marked as completed" : "Marked as unread",
        description: `"${updatedReading.title}" status updated.`,
      });
    },
    onError: (error, variables, context) => {
      // Rollback to the previous value on error
      if (context?.previousReadings) {
        queryClient.setQueryData(['readings', params.videoId], context.previousReadings);
      }
      
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update reading status.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      // Refetch to ensure we're in sync with the server
      queryClient.invalidateQueries({ queryKey: ['readings', params.videoId] });
    },
  });

  const toggleCompletion = (reading: Reading) => {
    updateStatusMutation.mutate({
      readingId: reading.id,
      completed: !reading.completed,
    });
  };

  // Loading state
  if (isLoading) return null;

  // No readings - show generate component
  if (!readingsData || readingsData.readings.length === 0) {
    return <GenerateReadings videoId={params.videoId} />;
  }

  const readingTopics = readingsData.readings;

  // Create topic color map
  const topicColorMap: Record<string, string> = {};
  readingTopics.forEach((topicGroup, i) => {
    topicColorMap[topicGroup.topic] = getTopicColor(i);
  });

  // Calculate per-topic totals and overall total read time (minutes)
  const topicTotals = readingTopics.map(topicGroup => {
    const minutes = topicGroup.readings.reduce((s, r) => s + (r.readMinutes ?? 0), 0);
    return { 
      name: topicGroup.topic, 
      value: minutes, 
      color: topicColorMap[topicGroup.topic] 
    };
  });

  const totalReadTime = topicTotals.reduce((s, t) => s + t.value, 0);

  return (
    <div className="mx-auto sm:w-[80%] mt-6 space-y-8">
      <header className="text-center">
        <h1 className="sm:text-[2.5rem] text-3xl font-normal text-gray-600/90 font-serif">Complementary Readings</h1>
        <div className="w-24 h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full mb-6 mt-6" />
        <p className="text-md text-gray-500 max-w-3xl mx-auto mt-6 leading-relaxed mb-6">
          Curated and AI‑recommended readings to deepen your understanding of the concepts covered in this module.
          Each item includes an estimated read time, the original source, and quick tags so you can pick short refreshers
          or deeper explanations.
        </p>

        {/* Read-time pie breakdown (total in center) */}
        <div className="mt-6 mx-auto w-[80%]">
          <div className="p-4 pb-1 ">
            <div className="text-center mb-4">
                <div className="text-sm text-gray-500 bg-gray-100 rounded-full p-1 px-3 inline-flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4" />
                    <span>Total estimated read time</span>
                </div>
            </div>

            <div className="w-full sm:h-[19rem] h-[16rem] relative font-semibold text-sm">
              <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                data={topicTotals}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={120}
                paddingAngle={2}
                labelLine={false}
                label={({ name, value }) => {
                  // Hide labels on mobile screens
                  if (typeof window !== 'undefined' && window.innerWidth < 640) {
                  return null;
                  }
                  return `${name}: ${value}m`;
                }}
                className="text-xs sm:text-sm"
                >
                {topicTotals.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={entry.color} />
                ))}
                </Pie>
                <Tooltip 
                contentStyle={{ fontSize: '12px' }}
                formatter={(value: number, name: string) => [`${value} min`, name]}
                />
              </PieChart>
              </ResponsiveContainer>
              {/* Center overlay */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="text-xs sm:text-sm text-gray-500 font-medium">Total</div>
                <div className="text-base sm:text-lg font-bold text-gray-600">{totalReadTime} min</div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Topic strips with reading cards */}
      <div className="space-y-12">
        {readingTopics.map((topicGroup) => {
          const color = topicColorMap[topicGroup.topic];

          return (
            <section key={topicGroup.topic} className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <div
                    className="w-3 h-10 rounded-full"
                    style={{ background: color }}
                  />
                  <h2 className="text-[1.45rem] font-medium font-serif text-gray-600/90">{topicGroup.topic}</h2>
                </div>
                
                <p className="text-sm text-gray-500 ml-7 max-w-3xl leading-relaxed">
                  {topicGroup.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {topicGroup.readings.map(reading => (
                  <ReadingCard
                    key={reading.id}
                    reading={reading}
                    topicColor={color}
                    onToggleCompletion={toggleCompletion}
                    isUpdating={updateStatusMutation.isPending}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}