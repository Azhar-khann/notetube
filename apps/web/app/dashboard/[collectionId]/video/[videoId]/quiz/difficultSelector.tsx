import React, { useState } from 'react';
import { Card, CardContent } from '@/app/external/components/card';
import { Brain, Rocket, Sparkles, MessagesSquare } from 'lucide-react';
import { Difficulty } from './types';

interface DifficultySelectorProps {
  onSelect: (difficulty: Difficulty) => void;
}

export const DifficultySelector: React.FC<DifficultySelectorProps> = ({onSelect}) => {

    const [hoveredLevel, setHoveredLevel] = useState<Difficulty | null>(null);
  
    const difficulties = [
    {
      level: 'Beginner' as Difficulty,
      title: 'Beginner',
      description: 'Start your journey',
      icon: Rocket,
      iconColor: 'text-blue-500',
      features: [
        'Basic concept questions',
        'Clear, straightforward answers',
        'Helpful explanations',
        'Perfect for learning'
      ]
    },
    {
      level: 'Intermediate' as Difficulty,
      title: 'Intermediate',
      description: 'Challenge yourself',
      icon: Brain,
      iconColor: 'text-green-500',
      features: [
        'Complex scenarios',
        'Detailed problem-solving',
        'Multiple concept integration',
        'Real-world applications'
      ]
    },
    {
      level: 'Advanced' as Difficulty,
      title: 'Advanced',
      description: 'Master the concepts',
      icon: Sparkles,
      iconColor: 'text-yellow-500',
      features: [
        'Expert-level questions',
        'Advanced topic coverage',
        'Edge case scenarios',
        'Deep technical challenges'
      ]
    }
    ];


    return (

        <div className=' h-[91vh] flex items-center'>
        <div className="w-full max-w-6xl ml-[5%] mr-[5%] xl:mx-auto my-auto xl:mb-52 bg-white p-12 py-20 border border[1px] rounded-lg shadow-lg">
        <div className="text-center mb-8">
            <h1 className="text-4xl font-medium mb-2">Choose Your Challenge Level</h1>
            <p className="text-gray-600">Select the difficulty that matches your expertise</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
            {difficulties.map(({ level, title, description, icon: Icon, features, iconColor }) => (
            <div
                key={level}
                className="relative group"
                onMouseEnter={() => setHoveredLevel(level)}
                onMouseLeave={() => setHoveredLevel(null)}
            >
                <div className={`
                absolute inset-0 bg-gradient-to-r opacity-0 
                group-hover:opacity-100 transition-opacity duration-300 rounded-xl
                `} />
                
                <Card className={`
                relative h-full transition-transform duration-300
                ${hoveredLevel === level ? 'transform scale-105' : ''}
                ${hoveredLevel && hoveredLevel !== level ? 'opacity-50' : ''}
                cursor-pointer hover:shadow-xl
                `}
                onClick={() => onSelect(level)}
                >
                    <CardContent className="p-6">
                        <div className="mb-6">
                        <Icon className={`
                            w-12 h-12 mb-4 ${iconColor} `} strokeWidth={1.5}/>
                        <h2 className={`
                            text-2xl  mb-2 
                        `}>
                            {title}
                        </h2>
                        <p className='text-gray-700'>
                            {description}
                        </p>
                        </div>

                        <ul className="space-y-3">
                        {features.map((feature, index) => (
                            <li 
                            key={index}
                            className={`
                                flex items-center space-x-2  text-gray-600
                            `}
                            >
                            <MessagesSquare className="w-4 h-4 flex-shrink-0" />
                            <span className="text-sm">{feature}</span>
                            </li>
                        ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>
            ))}
        </div>
        </div>
        </div>
    );
};