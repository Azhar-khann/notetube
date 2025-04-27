'use client'
import React from 'react';
import { QuestionAnswers, Difficulty } from './types';
import { DifficultySelector } from  './difficultSelector';
import Quiz from './quiz';
import { createQuiz, fetchQuestions, submitQuiz } from '@/lib/apicalls';
import Loader from './loader';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { MutationStateManager } from '@/lib/utils';



const AIQuizContainer = () => {

	const { collectionId, videoId } = useParams() as { collectionId: string, videoId: string }
	const queryClient = useQueryClient()
	const mutationState = new MutationStateManager(queryClient);

	const handlegeneratequestions = (difficulty: Difficulty) => {
		mutationState.setState("quiz", true);
		generateQuestions.mutate(difficulty);
	}


	const {data : quiz, isLoading: isChecking} = useQuery({
		queryKey: ['quiz'],
		queryFn: () => fetchQuestions({collectionId, videoId}),
		retry:1
	})

	
    const generateQuestions = useMutation({
        mutationFn: (difficulty: Difficulty) =>  createQuiz({ collectionId, videoId, difficulty}),
        onSuccess: () =>{
			queryClient.invalidateQueries({queryKey:['quiz']}) 
			mutationState.setState("quiz", false);
        },
    })

	const submitQuestions = useMutation({
        mutationFn: (QuestionAnswers: QuestionAnswers) => submitQuiz({ collectionId, videoId, QuestionAnswers}),
        onSuccess: () =>{
            queryClient.invalidateQueries({queryKey:['quiz']}) 
			mutationState.setState("quiz", false);
        },
    })

	const isquizgenerating = mutationState.getState("quiz");

	if (isChecking) {
		return <Loader type="checking" />;
	  }
	
	  // Show the generating loader during question generation
	if (isquizgenerating) {
		return <Loader type="generating" />;
	}

	// Show difficulty selector if no questions loaded
	if (!quiz) {
		return <DifficultySelector onSelect={handlegeneratequestions}/>;
	}

	const submittedAnswers: QuestionAnswers = {}
	quiz.questions.map((question) => {
		submittedAnswers[question.id] = question.userAnswer
	})


	return (
		<Quiz quiz={quiz} submit={submitQuestions.mutate} isLoading = {submitQuestions.isPending} submittedAnswers = {submittedAnswers}/>
	);
};

export default AIQuizContainer;


