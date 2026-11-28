'use client'

import React from 'react';
import { CheckCircle, Clock, BarChart3, ChartBar } from 'lucide-react';
import { IconPercentage } from '@tabler/icons-react';
import { Quiz } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { getTopicColor } from '../../constants/colors';

interface QuizChartsProps {
  quiz: Quiz;
  totalQuestions: number;
  chartView: 'topics' | 'performance';
  onChartViewChange: (view: 'topics' | 'performance') => void;
}

export default function Charts({
  quiz,
  totalQuestions,
  chartView,
  onChartViewChange
}: QuizChartsProps) {
  
  const getTopicData = () => {
    return quiz.topics.map((t) => ({
      topic: t.name.length > 12 ? t.name.substring(0, 12) + '...' : t.name,
      fullTopic: t.name,
      questions: t.questions.length
    }));
  };

  const getPerformanceData = () => {
    if (!quiz.isSubmitted) return [];
    return quiz.topics.map((t) => {
      const total = t.questions.length;
      const correct = t.questions.filter(q =>
        q.correctAnswer !== undefined &&
        q.userAnswer !== null &&
        q.userAnswer === q.correctAnswer
      ).length;
      const percentage = total === 0 ? 0 : Math.round((correct / total) * 100);

      return {
        topic: t.name.length > 12 ? t.name.substring(0, 12) + '...' : t.name,
        fullTopic: t.name,
        total,
        correct,
        percentage
      };
    });
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return 'text-green-600';
    if (percentage >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltipTopics = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-2 rounded shadow">
          <div className="text-sm font-medium text-gray-900">{data.fullTopic}</div>
          <div className="text-xs text-gray-600">Questions: {data.questions}</div>
        </div>
      );
    }
    return null;
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const CustomTooltipPerformance = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-2 rounded shadow">
          <div className="text-sm font-medium text-gray-900">{data.fullTopic}</div>
          <div className="text-xs text-gray-600">Score: {data.percentage}% ({data.correct}/{data.total})</div>
        </div>
      );
    }
    return null;
  };

  const topicData = getTopicData();
  const performanceData = getPerformanceData();
  const maxQuestions = Math.max(1, ...topicData.map((d) => d.questions));
  const yTicksTopics = Array.from({ length: maxQuestions }, (_, i) => i + 1);
  const yTicksPerformance = [0, 20, 40, 60, 80, 100];

  const percentage = quiz.isSubmitted ? Math.round((quiz.score / totalQuestions) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-20 sm:w-[88%] w-full mx-auto">
      {/* Chart area */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-gray-500" strokeWidth={2}/>
            <h2 className="sm:text-lg text-sm font-medium text-gray-500">
              {chartView === 'topics' ? 'Topics Asked' : 'Performance by Topic'}
            </h2>
          </div>

          <div className="flex gap-2 bg-gray-100 rounded-full">
            <button
              onClick={() => onChartViewChange('topics')}
              className={`px-3 py-2 rounded-full text-sm ${
                chartView === 'topics' 
                  ? 'button-color text-white' 
                  : 'text-gray-600 hover:bg-gray-200'
              }`}
            >
              Topics
            </button>
            <button
              onClick={() => onChartViewChange('performance')}
              disabled={!quiz.isSubmitted}
              className={`px-3 py-2 rounded-full text-sm ${
                chartView === 'performance' && quiz.isSubmitted 
                  ? 'button-color text-white' 
                  : quiz.isSubmitted 
                    ? 'text-gray-600 hover:bg-gray-200' 
                    : 'text-gray-400 cursor-not-allowed'
              }`}
            >
              Performance
            </button>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={400}>
          {chartView === 'topics' ? (
            <BarChart data={topicData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }} maxBarSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="topic" 
                tick={{ fontSize: 12, fill: '#47566b' }} 
                angle={-30} 
                textAnchor="end" 
                height={50} 
              />
              <YAxis 
                ticks={yTicksTopics} 
                allowDecimals={false} 
                domain={[0, maxQuestions]} 
                tick={{ fontSize: 12, fill: '#47566b' }} 
                width={70} 
                label={{ value: 'Number of Questions', angle: -90, position: 'center', offset: -20 }} 
              />
              <Tooltip content={<CustomTooltipTopics />} />
              <Bar dataKey="questions" radius={[6,6,0,0]} barSize={35}>
                {topicData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getTopicColor(index)} fillOpacity={0.88} />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <BarChart data={performanceData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }} maxBarSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="topic" 
                tick={{ fontSize: 12, fill: '#47566b' }} 
                angle={-30} 
                textAnchor="end" 
                height={50} 
              />
              <YAxis 
                ticks={yTicksPerformance} 
                domain={[0,100]} 
                tick={{ fontSize: 12, fill: '#47566b' }} 
                width={70} 
                label={{ value: 'Score %', angle: -90, position: 'center', offset: -20 }} 
              />
              <Tooltip content={<CustomTooltipPerformance />} />
              <Bar dataKey="percentage" radius={[6,6,0,0]} barSize={35}>
                {performanceData.map((entry, index) => (
                  <Cell key={`cell-p-${index}`} fill={getTopicColor(index)} fillOpacity={0.88} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Overview / score */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <ChartBar className="w-6 h-6 text-gray-500" />
          <h2 className="text-lg font-medium text-gray-500">Quiz Overview</h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Status</span>
            <div className="flex items-center gap-2">
              {quiz.isSubmitted ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium text-green-600">Completed</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 text-orange-500" />
                  <span className="text-sm font-medium text-orange-600">In Progress</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Total Questions</span>
            <span className="text-sm font-medium text-gray-500">{totalQuestions}</span>
          </div>

          <div aria-hidden className="h-px bg-gray-200 w-full mb-2" />
        </div>

        {/* Circular score */}
        <div className="pt-6 mt-4">
          <div className="flex items-center gap-2 mb-3">
            <IconPercentage fill='gray' className="w-5 h-5 text-gray-500" />
            <h3 className="text-lg font-medium text-gray-500">Score Overview</h3>
          </div>

          <div className="flex flex-col items-center">
            <div className="relative">
              <ResponsiveContainer width={200} height={200}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Correct', value: quiz.score, color: '#10B981' },
                      { name: 'Incorrect', value: totalQuestions - quiz.score, color: '#E5E7EB' }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={98}
                    startAngle={90}
                    endAngle={450}
                    dataKey="value"
                  >
                    {[
                      { name: 'Correct', value: quiz.score, color: '#10B981' },
                      { name: 'Incorrect', value: totalQuestions - quiz.score, color: '#E5E7EB' }
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className={`text-2xl font-bold ${getScoreColor(percentage)}`}>{percentage}%</div>
                <div className="text-sm text-gray-500">{quiz.score}/{totalQuestions}</div>
              </div>
            </div>

            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#10B981' }} />
                <span className="text-sm text-gray-600">Correct ({quiz.score})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-300" />
                <span className="text-sm text-gray-600">Incorrect ({totalQuestions - quiz.score})</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}