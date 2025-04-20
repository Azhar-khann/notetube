'use client'

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/external/components/card';
import { Button } from '@/app/external/components/button';
import { Brain, CheckCircle2, XCircle } from 'lucide-react';
import { quiz } from './types';
import { Loader2 } from "lucide-react"
import { QuestionAnswers, Difficulty } from './types';
import { cn } from '@/lib/utils';
import StyledMarkdown from '@/app/components/StyledMarkdown';

const getDifficultyColor = (difficulty: Difficulty): string => {
  switch (difficulty) {
    case 'Beginner':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'Intermediate':
      return 'bg-amber-50 text-amber-700 border border-amber-200';
    case 'Advanced':
      return 'bg-red-50 text-red-700 border border-red-200';
    default:
      return 'bg-gray-50 text-gray-700 border border-gray-200';
  }
};

interface QuizProps {
	quiz: quiz;
	submit: (answers: QuestionAnswers) => void
	submittedAnswers: QuestionAnswers
	isLoading: boolean
}

export default function Quiz({ quiz, submit, isLoading, submittedAnswers }:QuizProps) {

	const {questions, isSubmitted, score} = quiz
	const [answers, setAnswers] = useState<(QuestionAnswers)>(submittedAnswers);

	const handleAnswerSelect = (questionId: number, choiceIndex: number) => {
		if (isSubmitted) return;	
		const newAnswers = {...answers};
		newAnswers[questionId] = choiceIndex;
		setAnswers(newAnswers);
	};
	 
	const handleSubmit = () => {
		if (Object.values(answers).includes(null)) return
		submit(answers)
	};


    return (
		
		<div className="w-full max-w-5xl mx-auto p-2 sm:p-4 pt-4 sm:pt-8">
			<Card className="shadow-lg mb-4 sm:mb-6">
				<CardHeader className="space-y-1 p-4 sm:p-6">
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
					
					<CardTitle className="text-xl sm:text-2xl font-[500]"> 
						<div className='flex items-center gap-2'>
						<Brain className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500" />  
						<h2>Test Your Knowledge</h2>
						</div>
					</CardTitle>
					<div className={`${getDifficultyColor(quiz.difficulty)} px-4 py-2 rounded-full text-sm inline-flex items-center gap-2`}>
					  <span className="text-gray-500 font-normal">Difficulty:</span>
					  <span className="font-medium">{quiz.difficulty}</span>
					</div>
				</div>
				
				{isSubmitted && (
					<div className="text-lg font-medium text-green-600">
					Final Score: {score}/{questions.length}
					</div>
				)}
				</CardHeader>
			</Card>

			<div className="space-y-8">
				{questions.map((question, questionIndex) => (
				<Card key={question.id} className="shadow-md">
					<CardContent className="pt-6">
					<div className="text-lg font-medium flex items-baseline gap-x-4 mb-8">
						{questionIndex + 1}. 
						<StyledMarkdown content={question.question} className='leading-relaxed text-base' variant='quiz'></StyledMarkdown>
					</div>
					
					<div className="space-y-3">
						{question.choices.map((choice, index) => (
						<Button
							key={index}
							variant={
							isSubmitted
								? choice.choiceIndex === question.correctAnswer
								? "default"
								: choice.choiceIndex === answers[question.id]
								? "destructive"
								: "outline"
								: answers[question.id] === choice.choiceIndex
								? "secondary"  // Changed from "default" to "secondary" for dark blue
								: "outline"
							}
							className={cn(
								"w-full justify-start h-auto p-3 text-left hover:bg-gray-100 whitespace-normal",
								// Add blue highlight when selected but not submitted
								answers[question.id] === choice.choiceIndex && 
								"bg-slate-700 text-white hover:bg-slate-800"
							)}
							onClick={() => handleAnswerSelect(question.id, choice.choiceIndex)}
							disabled={isSubmitted}
						>
							<div className="flex items-center gap-2">
							{isSubmitted && choice.choiceIndex === question.correctAnswer && (
								<CheckCircle2 className="w-5 h-5 text-green-500" />
							)}
							{isSubmitted && 
								choice.choiceIndex === answers[question.id] && 
								choice.choiceIndex !== question.correctAnswer && (
								<XCircle className="w-5 h-5 text-red-500" />
							)}
							<span className='font-normal' > 
								<StyledMarkdown content={choice.choice} variant='quiz' className='text-sm '></StyledMarkdown> 
							</span>
							</div>
						</Button>
						))}
					</div>

					{isSubmitted && (
						<div className="mt-4 text-sm">
						{answers[question.id] === question.correctAnswer ? (
							<p className="text-green-600">Correct! ✓</p>
						) : (
							<p className="text-red-600">
								The correct answer was:{" "}
								<StyledMarkdown 
									content={question.choices.find(choice => choice.choiceIndex === question.correctAnswer)?.choice || ''} 
									variant='quiz' 
									className='text-sm inline'
								/>
							</p>
						)}
						</div>
					)}
					</CardContent>
				</Card>
				))}
			</div>

			{!isSubmitted && (

				<div className=' flex justify-center mt-3'>
					{isLoading ? 
						<Loader2 className="animate-spin h-10 w-10 mx-auto mt-6 mb-8"/>
						:
						
						<Button 
						className="w-[30%] mx-auto  mt-6 mb-8 py-7 text-xl bg-slate-900 disabled:opacity-100 disabled:bg-slate-600 font-bold text-white"
						onClick={() => handleSubmit()}
						disabled={Object.values(answers).includes(null)}
						>
						Submit Quiz
						</Button>
						
					}
				</div>
			)} 
			
			{isSubmitted && (
				<Card className="mt-6 mb-8 bg-gray-50">
				<CardContent className="pt-6">
					<div className="text-center">
					<h3 className="text-2xl font-bold mb-2">Quiz Complete!</h3>
					<p className="text-lg">
						You scored {score} out of {questions.length}
						{' '}({((score / questions.length) * 100).toFixed(1)}%)
					</p>
					</div>
				</CardContent>
				</Card>
			)}
		</div>
  		
    );
}
