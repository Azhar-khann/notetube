'use client'

import React, { useState, useEffect } from 'react';
import { Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { IconBaselineDensityMedium } from '@tabler/icons-react';
import { QuestionAnswers, Quiz, Question } from './types';
import QuizCard from './components/QuizCard';
import QuizCharts from './components/Charts';
import GenerateQuiz from './components/GenerateQuiz';
import { Noto_Serif } from 'next/font/google';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchQuiz, submitQuiz } from './apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { getTopicColor } from '../constants/colors';
import { DEMO_MODE } from '@/lib/demo';

const notoSerif = Noto_Serif({
  weight: ['400','500','600','700'],
  subsets: ['latin'],
});

export default function QuizPage({params}: {params: { collectionId: string; videoId: string }}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [answers, setAnswers] = useState<QuestionAnswers>({});
  const [chartView, setChartView] = useState<'topics' | 'performance'>('topics');
  const [collapsedTopics, setCollapsedTopics] = useState<Set<number>>(new Set());

  // Fetch quiz data
  const { data: quiz, isLoading } = useQuery<Quiz | null>({
    queryKey: ['quiz', params.videoId],
    queryFn: () => fetchQuiz(params.videoId),
  });

  // Initialize all topics as collapsed when quiz loads
  useEffect(() => {
    if (quiz) {
      setCollapsedTopics(new Set(quiz.topics.map((_, index) => index)));
    }
  }, [quiz]);

  // Submit quiz mutation
  const submitQuizMutation = useMutation({
    mutationFn: (data: { answers: QuestionAnswers }) => submitQuiz(params.videoId, data),
    onSuccess: (response) => {
      toast({
        title: "Quiz Submitted!",
        description: `You scored ${response.quiz.score} out of ${getAllQuestions(response.quiz).length}`,
      });

      // Update the query data with the submitted quiz (includes correct answers)
      queryClient.setQueryData(['quiz', params.videoId], response.quiz);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit quiz.",
        variant: "destructive",
      });
    }
  });

  // Helper functions
  const getAllQuestions = (quizData: Quiz): Question[] => {
    return quizData.topics.flatMap((t) => t.questions);
  };

  const totalQuestions = () => quiz ? getAllQuestions(quiz).length : 0;

  const handleAnswerSelect = (questionId: number, answerIndex: number) => {
    if (quiz?.isSubmitted) return;
    setAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    await submitQuizMutation.mutateAsync({ answers });
  };

  // Read-only demo: start the quiz over in the browser (the API grades without saving, and the
  // demo user's own result, if any, stays as it is).
  const handleTryAgain = () => {
    setAnswers({});
    queryClient.setQueryData<Quiz | null>(['quiz', params.videoId], (current) => current && {
      ...current,
      isSubmitted: false,
      score: 0,
      topics: current.topics.map((topic) => ({
        ...topic,
        questions: topic.questions.map((q) => ({ ...q, correctAnswer: undefined, userAnswer: null })),
      })),
    });
  };

  const toggleTopic = (index: number) => {
    setCollapsedTopics(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  // Loading state
  if (isLoading) return

  // No quiz state
  if (!quiz) {
    return (
      <GenerateQuiz 
        videoId={params.videoId}
      />
    );
  }

  const canSubmit = Object.keys(answers).length === totalQuestions();

  return (
    <div className="space-y-8 mx-auto sm:w-[80%] w-[95%] mt-6">
      {/* Header */}
      <div className="text-center mt-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-500 rounded-full text-sm font-medium mb-4">
          <IconBaselineDensityMedium className="w-4 h-4 text-gray-400" />
          {quiz.topics.length} Topics
        </div>
        <h1 className={`sm:text-4xl text-3xl font-normal text-gray-600/90 mb-4 ${notoSerif.className}`}>{quiz.title}</h1>
        <p className="text-[0.9rem] text-gray-500 mb-4 max-w-2xl mx-auto text-center">
          Test your knowledge and understanding of the concepts covered in this video. 
          Answer all questions to receive your score and detailed performance analysis.
        </p>
        <div className="w-24 h-1 bg-gradient-to-r from-yellow-600 to-yellow-600 mx-auto rounded-full mb-20" />
      </div>

      {/* Charts + Overview */}
        <QuizCharts
          quiz={quiz}
          totalQuestions={totalQuestions()}
          chartView={chartView}
          onChartViewChange={setChartView}
        />

        {/* Grouped Questions */}
        <div className="space-y-4 w-full mx-auto">
          {quiz.topics.map((topic, tIndex) => {
            const topicColor = getTopicColor(tIndex);
            const isCollapsed = collapsedTopics.has(tIndex);
            
            const answeredCount = topic.questions.filter(q => {
              return quiz.isSubmitted
                ? q.userAnswer !== null
                : answers[q.id] !== undefined;
            }).length;

            const correctCount = topic.questions.filter(q =>
              q.correctAnswer !== undefined &&
              q.userAnswer !== null &&
              q.userAnswer === q.correctAnswer
            ).length;

            const total = topic.questions.length;

            // Show correctness after submission, completion before
            const progressPercentage = total === 0 ? 0 :
              quiz.isSubmitted
                ? Math.round((correctCount / total) * 100)
                : Math.round((answeredCount / total) * 100);

            return (
          <div key={tIndex} className="rounded-3xl p-2 sm:p-4">
            {/* Topic Header */}
            <button
              onClick={() => toggleTopic(tIndex)}
              className="w-full flex items-center justify-between cursor-pointer rounded-full transition-colors hover:bg-gray-100 p-2 pl-3 focus:outline-none"
              aria-expanded={!isCollapsed}
              aria-controls={`topic-questions-${tIndex}`}
            >
              <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: topicColor }} />
            <h2 className={`text-base sm:text-lg font-medium text-gray-500 ${notoSerif.className} truncate`}>
              {topic.name}
            </h2>
            <span className="text-xs text-gray-500 whitespace-nowrap hidden sm:inline">
              {answeredCount}/{total} answered
              {quiz.isSubmitted && ` • ${correctCount} correct`}
            </span>
            <div className="hidden lg:block w-36 bg-gray-200 rounded-full h-2 overflow-hidden flex-shrink-0">
              <div
                className="h-2 rounded-full transition-all"
                style={{ width: `${progressPercentage}%`, backgroundColor: topicColor }}
              />
            </div>
            {isCollapsed && (
              <span className="ml-2 text-xs italic text-gray-400 select-none hidden lg:inline">Click to view</span>
            )}
              </div>

              <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <span className="text-xs text-gray-500">{total} Q</span>
            {isCollapsed ? (
              <ChevronDown className="w-5 h-5 text-gray-600" strokeWidth={3} />
            ) : (
              <ChevronUp className="w-5 h-5 text-gray-600" strokeWidth={3} />
            )}
              </div>
            </button>

            {/* Mobile Progress Bar */}
            <div className="lg:hidden mt-2 px-3">
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="h-2 rounded-full transition-all"
              style={{ width: `${progressPercentage}%`, backgroundColor: topicColor }}
            />
              </div>
              <span className="text-xs text-gray-500 mt-1 block sm:hidden">
            {answeredCount}/{total} answered
            {quiz.isSubmitted && ` • ${correctCount} correct`}
              </span>
            </div>

            {/* Questions List */}
            {!isCollapsed && (
              <div 
            id={`topic-questions-${tIndex}`} 
            className="mt-6 animate-in fade-in slide-in-from-top-2 duration-300"
              >
            <div className="grid grid-cols-1 w-full lg:w-[90%] mx-auto gap-4">
              {topic.questions.map((question, qIndex) => {
                const overallIndex = quiz.topics
              .slice(0, tIndex)
              .reduce((acc, t) => acc + t.questions.length, 0) + qIndex;
                
                return (
              <QuizCard
                key={question.id}
                question={question}
                questionIndex={overallIndex}
                selectedAnswer={quiz.isSubmitted ? question.userAnswer : answers[question.id] ?? null}
                isSubmitted={quiz.isSubmitted}
                onAnswerSelect={handleAnswerSelect}
                topicColor={topicColor}
              />
                );
              })}
            </div>
              </div>
            )}
          </div>
            );
          })}
        </div>

        {/* Submit */}
        {!quiz.isSubmitted && (
          <div className="flex justify-center pt-6 px-4">
            <button
          onClick={handleSubmitQuiz}
          disabled={!canSubmit || submitQuizMutation.isPending}
          className={`px-6 sm:px-8 py-3 rounded-full font-medium transition-colors flex items-center gap-2 text-sm sm:text-base ${
            canSubmit && !submitQuizMutation.isPending
              ? 'button-color text-white hover:bg-orange-600'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
            >
          {submitQuizMutation.isPending ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Submitting...
            </>
          ) : (
            'Submit Quiz'
          )}
            </button>
          </div>
        )}

        {DEMO_MODE && (
          <div className="flex flex-col items-center gap-3 pt-6 px-4 text-center text-xs sm:text-sm text-gray-500">
            <p>Read-only demo: your answers are graded but not saved.</p>
            {quiz.isSubmitted && (
              <button
                onClick={handleTryAgain}
                className="px-6 sm:px-8 py-3 rounded-full font-medium button-color text-white hover:bg-orange-600 text-sm sm:text-base"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {/* Info */}
        <div className="text-center text-xs sm:text-sm text-gray-500 pb-8 px-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>No time limit</span>
            </div>
            <div className="hidden sm:block">•</div>
            <div>Answer all questions before submitting</div>
          </div>
        </div>
    </div>
  );
}