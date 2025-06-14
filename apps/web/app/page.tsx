'use client'

import { useState } from 'react';
import React from "react";
import { ContainerScroll } from "./external/components/container-scroll-animation";
import { Cover } from "./external/components/cover";
import { ArrowRight, Mail, FolderOpen, MessageSquare, FileText, HelpCircle, BarChart2 } from "lucide-react";
import Navbar from "./navbar";
import { Button } from "./external/components/button";
import { Input } from "./external/components/input";
import { Textarea } from "./external/components/textarea";
import { useToast } from "./external/hooks/use-toast";
import { ReloadIcon } from "@radix-ui/react-icons";
import emailjs from '@emailjs/browser';
import { Toaster } from './external/components/toaster';
import { SignUpButton } from '@clerk/nextjs';

export default function Home() { 
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [errors, setErrors] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const validateForm = () => {
    let valid = true;
    const newErrors = {
      name: '',
      email: '',
      message: ''
    };

    if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
      valid = false;
    }

    if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.email = 'Please enter a valid email address';
      valid = false;
    }

    if (formData.message.length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
      const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
      const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

      if (!serviceId || !templateId || !publicKey) {
        throw new Error('Missing EmailJS configuration');
      }

      await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: formData.name,
          reply_to: formData.email,
          message: formData.message,
          to_email: 'hello@notetubeai.com '
        },
        publicKey
      );
      
      toast({
        title: "Success!",
        description: "Your message has been sent. We'll get back to you soon.",
      });
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      console.error('Email error:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send message. Please try again.",
        variant: "destructive"
      });
    }
    setIsLoading(false);
  };

  return ( 
    <>
      <Navbar/>
      
        <main>
            {/* Hero Section with Simplified Learning Interface Preview */}
        <div className="flex flex-col overflow-hidden h-full w-full bg-white bg-[radial-gradient(#f0f0f0_1px,transparent_1px)] [background-size:16px_16px]">
            <ContainerScroll
                titleComponent={
                <>
                    <h1 className="text-[13px] mt-8 sm:mt-2 md:mt-0 sm:text-lg md:text-xl lg:text-xl font-normal text-gray-800 w-[95%] sm:w-[90%] mx-auto px-4 sm:px-0">
                    Transforming <span className='font-bold'>Youtube</span> into a <span className='font-bold bg-gray-100 p-1 rounded-md animate-pulse'>Complete Learning System</span><br />
                    <span  className="text-2xl  md:text-[6rem] font-bold mt-1 leading-none text-black">
                        The Future of <span className="text-red-700">YouTube</span> Learning
                    </span>
                    </h1>
                </>
                }
            >
                {/* Simplified Learning Interface - Responsive for mobile/landscape and desktop */}
                <div className="mx-auto w-full h-full">
                <div className="bg-white rounded-xl lg:rounded-2xl overflow-hidden border border-gray-300 shadow-lg h-full flex flex-col">
                    {/* Centered Static Tabs at the Top */}
                    <div className="flex justify-center py-1 sm:py-2 lg:py-3 border-b border-gray-200 bg-gray-100">
                    <div className="inline-flex rounded-md shadow-lg bg-gray-50 p-1 lg:p-2">
                        <div className="flex space-x-2 sm:space-x-4 lg:space-x-10">
                        <div className="px-1.5 sm:px-2 lg:px-3 py-0.5 lg:py-1 text-[7px] sm:text-[10px] lg:text-xs font-medium text-gray-600 whitespace-nowrap">Notes</div>
                        <div className="px-1.5 sm:px-2 lg:px-3 py-0.5 lg:py-1 text-[7px] sm:text-[10px] lg:text-xs font-medium rounded-md bg-black text-white whitespace-nowrap">Chat</div>
                        <div className="px-1.5 sm:px-2 lg:px-3 py-0.5 lg:py-1 text-[7px] sm:text-[10px] lg:text-xs font-medium text-gray-600 whitespace-nowrap">Quiz</div>
                        <div className="px-1.5 sm:px-2 lg:px-3 py-0.5 lg:py-1 text-[7px] sm:text-[10px] lg:text-xs font-medium text-gray-600 whitespace-nowrap">Summary</div>
                        </div>
                    </div>
                    </div>
                    
                    {/* Content Area - Changing to row layout on mobile for landscape, and allowing column on large screens */}
                    <div className="flex flex-row lg:flex-row flex-1 overflow-hidden">
                    {/* Left Side - Video Content */}
                    <div className="w-1/2 lg:w-1/2 border-r border-gray-100 flex flex-col overflow-hidden">
                        {/* Video Area */}
                        <div className="relative aspect-video bg-black flex-shrink-0">
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="relative w-full h-full">
                            <div className="absolute inset-0 opacity-20 bg-gradient-to-tr from-gray-700 to-gray-900"></div>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-2 sm:p-3 lg:p-6">
                                <div className="w-6 h-6 sm:w-8 sm:h-8 lg:w-12 lg:h-12 bg-red-600 rounded-full flex items-center justify-center mb-1 sm:mb-2 lg:mb-3 hover:bg-red-700 cursor-pointer transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-4 sm:w-4 lg:h-6 lg:w-6" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                </svg>
                                </div>
                                <h3 className="text-[8px] sm:text-sm lg:text-xl font-bold text-center">Learn Python Programming</h3>
                                <p className="text-[8px] sm:text-[10px] lg:text-sm opacity-80 mt-0.5 lg:mt-2 text-center">Introduction to Computer Science</p>
                            </div>
                            </div>
                        </div>
                        </div>

                        {/* Timeline */}
                        <div className="p-2 sm:p-3 lg:p-6 flex-1 overflow-y-auto">
                        <div className="flex items-center justify-between mb-2 lg:mb-4">
                            <h3 className="font-semibold text-[9px] sm:text-sm lg:text-base">Key Moments</h3>
                            <div className="flex space-x-1 sm:space-x-2">
                            <span className="text-[8px] sm:text-[9px] lg:text-xs bg-gray-100 text-gray-800 px-2 py-0.5 rounded-full hidden sm:block ">My Notes</span>
                            <span className="text-[8px] sm:text-[9px] lg:text-xs bg-gray-900 text-white px-2 py-0.5 rounded-full hidden sm:block">AI Timestamps</span>
                            </div>
                        </div>
                        
                        <div className="space-y-2 lg:space-y-4">
                            <div className="flex items-center">
                            <div className="w-6 h-6 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 ">
                                <span className="text-[6px] sm:text-[9px] lg:text-xs font-mono text-gray-500 ">00:29</span>
                            </div>
                            <div className="ml-2 lg:ml-3 flex-grow">
                                <div className="h-1 lg:h-1.5 bg-gray-100 rounded-full w-full">
                                <div className="h-1 lg:h-1.5 bg-gray-400 rounded-full" style={{width: '15%'}}></div>
                                </div>
                                <h4 className="text-[8px] sm:text-xs lg:text-sm font-medium mt-0.5">Course Introduction</h4>
                            </div>
                            </div>
                            
                            <div className="flex items-center">
                            <div className="w-6 h-6 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                <span className="text-[6px] sm:text-[9px] lg:text-xs font-mono text-gray-500">01:21</span>
                            </div>
                            <div className="ml-2 lg:ml-3 flex-grow">
                                <div className="h-1 lg:h-1.5 bg-gray-100 rounded-full w-full">
                                <div className="h-1 lg:h-1.5 bg-gray-400 rounded-full" style={{width: '28%'}}></div>
                                </div>
                                <h4 className="text-[8px] sm:text-xs lg:text-sm font-medium mt-0.5">Course Overview & Python Basics</h4>
                            </div>
                            </div>
                            
                            <div className="flex items-center">
                            <div className="w-6 h-6 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                <span className="text-[6px] sm:text-[9px] lg:text-xs font-mono text-gray-500">05:45</span>
                            </div>
                            <div className="ml-2 lg:ml-3 flex-grow">
                                <div className="h-1 lg:h-1.5 bg-gray-100 rounded-full w-full">
                                <div className="h-1 lg:h-1.5 bg-gray-400 rounded-full" style={{width: '62%'}}></div>
                                </div>
                                <h4 className="text-[8px] sm:text-xs lg:text-sm font-medium mt-0.5">Variables & Data Types</h4>
                            </div>
                            </div>

                        </div>
                        </div>
                    </div>
                    
                    {/* Right Side - AI Assistant */}
                    <div className="w-1/2 lg:w-1/2 flex flex-col overflow-hidden">
                        {/* Assistant Header */}
                        <div className="border-b border-gray-100 p-2 lg:p-4 flex-shrink-0">
                        <div className="flex items-center">
                            <div className="w-4 h-4 sm:w-7 sm:h-7 lg:w-8 lg:h-8 rounded-full bg-gradient-to-r from-gray-800 to-black flex items-center justify-center text-white">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM6.75 9.25a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5z" clipRule="evenodd" />
                            </svg>
                            </div>
                            <div className="ml-2"> 
                            <h3 className="font-bold text-[8px] lg:text-sm">Notetube.<span className="text-red-600">Ai</span> Assistant</h3>
                            <p className="text-[6px] sm:text-[9px] lg:text-xs text-gray-500">YouTube Learning Companion</p>
                            </div>
                        </div>
                        </div>

                        {/* Assistant Features */}
                        <div className="p-2 sm:p-3 lg:p-6 flex-1 overflow-y-auto">
                        <h4 className="font-medium mb-2 lg:mb-4 text-center text-[8px] sm:text-xs lg:text-sm">How can I help with your learning?</h4>
                        
                        {/* Feature Grid - 2x2 grid for all screen sizes */}
                        <div className="grid grid-cols-2 gap-2 lg:gap-4">
                            <div className="flex flex-col items-center p-1.5 sm:p-2 lg:p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-blue-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            <span className="text-[6px] sm:text-[9px] lg:text-xs font-medium text-center">Video Understanding</span>
                            </div>
                            
                            <div className="flex flex-col items-center p-1.5 sm:p-2 lg:p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-purple-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-[6px] sm:text-[9px] lg:text-xs font-medium text-center">Deeper Analysis</span>
                            </div>
                            
                            <div className="flex flex-col items-center p-1.5 sm:p-2 lg:p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-orange-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                            </svg>
                            <span className="text-[6px] sm:text-[9px] lg:text-xs font-medium text-center">Interactive Learning</span>
                            </div>
                            
                            <div className="flex flex-col items-center p-1.5 sm:p-2 lg:p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-green-500 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-[6px] sm:text-[9px] lg:text-xs font-medium text-center">Additional Resources</span>
                            </div>
                        </div>

                        {/* Chat Area */}
                        <div className="bg-gray-50 rounded-lg p-2 lg:p-4 mb-2 lg:mb-4 border border-gray-100 mt-4 lg:mt-8">
                            <div className="flex items-start">
                            <div className="w-4 h-4 sm:w-6 sm:h-6 lg:w-7 lg:h-7 rounded-full bg-gradient-to-r from-gray-800 to-black flex items-center justify-center text-white flex-shrink-0">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5 sm:h-3 sm:w-3 lg:h-3.5 lg:w-3.5" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-1.5 sm:ml-2 bg-white p-1.5 sm:p-2 lg:p-3 rounded-lg shadow-sm text-[8px] sm:text-[9px] lg:text-xs flex-grow border border-gray-100">
                              <p className="text-gray-600">Ask me any question about the video content, and I&apos;ll help you understand it better!</p>
                            </div>
                            </div>
                        </div>
                        </div>
                        
                        {/* Input Area */}
                        <div className="p-2 lg:p-4 border-t border-gray-100 flex-shrink-0">
                        <div className="relative">
                            <input
                            type="text"
                            placeholder="Ask about any part of the video..."
                            className="w-full py-1 sm:py-1.5 lg:py-2 pl-2 sm:pl-2.5 lg:pl-3 pr-7 sm:pr-8 lg:pr-10 rounded-full border border-gray-200 focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-transparent text-[5px] sm:text-[9px] lg:text-xs"
                            />
                            <button className=" absolute right-1 sm:right-1.5 lg:right-2 top-[55%] sm:top-1/2 transform -translate-y-1/2 w-3 h-3 sm:w-5 sm:h-5 lg:w-6 lg:h-6 rounded-full bg-black text-white flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-2 w-2 sm:h-2.5 sm:w-2.5 lg:h-3 lg:w-3" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                            </button>
                        </div>
                        </div>
                    </div>
                    </div>
                </div>
                </div>
            </ContainerScroll>
        </div>




       {/* What is Notetube */}
        <div className="flex items-center justify-center w-full flex-col px-4 mt-20 mb-25" id="Whatisnotetube">
          
          <h2 className=" text-center bg-gradient-to-b  to-neutral-700 dark:from-neutral-600 dark:to-white text-4xl md:text-6xl lg:text-7xl font-sans py-2 md:py-10 relative z-20 font-bold tracking-tight">
            What is <span className="max-w-md rounded-3xl px-2 bg-gradient-to-b from-blue-300 to-pink-300 dark:from-blue-800 dark:to-purple-800 mx-1"> Notetube</span>? 
          </h2>
          <p className="lg:max-w-4xl md:max-w-2xl w-[80%] mt-4 mx-auto text-sm md:text-lg text-neutral-700 dark:text-neutral-400 text-center">
            Notetube transforms <span className="text-red-600 font-semibold">YouTube</span> into a <span className="font-bold bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
                complete learning system</span> by combining <span className="font-semibold text-purple-700">
                organizational tools</span> with <span className="font-semibold text-blue-700">AI assistance</span>. Create 
                <span className='font-semibold text-amber-600'> structured collections</span>, track progress with interactive dashboards, and set learning goals—all 
                enhanced by <span className="font-semibold text-green-700">AI-generated notes</span>, 
                <span className="font-semibold text-yellow-700"> personalized quizzes</span>, 
                <span className="font-semibold text-purple-700"> key moment identification</span>, the ability to
                <span className="font-semibold text-sky-700"> chat about specific video moments</span>, and much more.
                Whether mastering <span className="font-semibold">skills</span> or <span className="font-semibold">
                following courses</span>, Notetube turns <span className="font-semibold text-blue-500">
                passive watching</span> into purposeful, effective learning that helps you retain information 
                and achieve your goals.
          </p>

          {/* Video Walkthrough */}
          <div className="mt-12 w-full max-w-4xl mx-auto">
            <div className="text-center mb-3">
              <p className="text-gray-500 text-sm md:text-base">Watch this quick walkthrough to see how Notetube transforms your YouTube learning experience</p>
            </div>
            
            <div className="relative rounded-xl overflow-hidden shadow-2xl border border-gray-200">
              <iframe 
                src="https://www.youtube.com/embed/2KoP_GJKAX8"
                title="Notetube Walkthrough"
                className="w-full aspect-video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>

        </div>







        {/* Features Section */}
        <div className="py-20 bg-gray-50 mt-28 bg-[radial-gradient(#e0e0e0_1px,transparent_1px)] [background-size:16px_16px] dark:from-neutral-950 dark:to-purple-950/20" id="features">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-bold mb-4">
                <Cover>Powerful Features</Cover>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Transform passive YouTube watching into active learning with these tools
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-5">
                  <FolderOpen className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Organized Learning</h3>
                <p className="text-gray-600">
                  Create collections to organize your learning journey, whether you&apos;re taking a course or learning a new skill.
                </p>
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Perfect for courses</span>
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">collection System</span>
                  </div>
                </div>
              </div>
              
              {/* Feature 2 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-5">
                  <MessageSquare className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Chat About Any Moment</h3>
                <p className="text-gray-600">
                  Ask questions about any specific parts of the video that you don&apos;t understand and get instant answers from our AI.
                </p>
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Time-stamped questions</span>
                    <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">Quizzes</span>
                  </div>
                </div>
              </div>


               {/* Feature 3 */}
               <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-5">
                  <FileText className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Detailed AI Notes</h3>
                <p className="text-gray-600">
                  Get comprehensive notes covering every topic discussed in the video in exceptional detail so you don&apos;t bother taking notes.
                </p>
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Complete topic coverage</span>
                    <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">AI Notes</span>
                  </div>
                </div>
              </div>
              
              {/* Feature 4 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-5">
                  <HelpCircle className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Test Your Knowledge</h3>
                <p className="text-gray-600">
                  Challenge yourself with AI-generated Quiz that range from easy to hard, and get instant feedback on your answers.
                </p>
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Adaptive difficulty</span>
                    <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">Quizzes</span>
                  </div>
                </div>
              </div>
              
              {/* Feature 5 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-5">
                  <BarChart2 className="h-6 w-6 text-yellow-600" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Concise Summaries</h3>
                <p className="text-gray-600">
                  Get the key points of any video distilled into a clear, concise summary for quick review.
                </p>
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Time-saving overviews</span>
                    <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">Summaries</span>
                  </div>
                </div>
              </div>

              {/*  Video Timestamps */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 transition-all hover:shadow-xl hover:-translate-y-1">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-3">Smart Timestamps</h3>
                <p className="text-gray-600">
                  Navigate videos efficiently with AI-generated key moments and timestamps. Click any timestamp to instantly jump to that exact part of the video.
                </p>
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Quick navigation</span>
                    <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full">Timestamps</span>
                  </div>
                </div>
              </div>
              
              {/* Feature 6 - Get Started */}
              <div className="bg-gray-900 rounded-xl p-10 shadow-md border border-gray-800 transition-all hover:shadow-lg hover:-translate-y-1 text-white">
                <h3 className="text-2xl font-semibold mb-3">Ready to transform your learning?</h3>
                <p className="mb-6 text-gray-300">
                  Join thousands of students who are revolutionizing how they learn from YouTube videos.
                </p>

                <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                    <Button className="bg-white hover:bg-gray-100 text-black w-full justify-center" >
                        Get Started for Free
                        <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                </SignUpButton>
                
              </div>
            </div>
          </div>
        </div>




        {/* Dashboard */}
        <div className="py-20 bg-white my-24">
        <div className="container mx-auto px-8 xl:px-12">
        <div className="flex flex-col lg:flex-row items-center gap-14">
            {/* Left side: Info */}
            <div className="lg:w-1/2">
            <h2 className="text-3xl md:text-4xl font-bold mb-10">Intelligent Learning Dashboard</h2>
            <p className="text-lg text-gray-600 mb-8">
                Track your progress, visualize your learning habits, and stay organized with our comprehensive dashboard.
            </p>
            
            <div className="space-y-10">
                <div className="flex items-start">
                <div className="mr-4 mt-1 bg-indigo-100 p-2 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                </div>
                <div>
                    <h3 className="font-semibold text-xl mb-2">Learning Activity Tracker</h3>
                    <p className="text-gray-600">Visualize your learning consistency with an interactive calendar that highlights your active days and motivates daily engagement.</p>
                </div>
                </div>
                
                <div className="flex items-start">
                <div className="mr-4 mt-1 bg-blue-100 p-2 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                </div>
                <div>
                    <h3 className="font-semibold text-xl mb-2">Personalized Learning Goals</h3>
                    <p className="text-gray-600">Set ambitious yet achievable targets with step-by-step milestones, deadline tracking, and satisfying progress indicators.</p>
                </div>
                </div>
                
                <div className="flex items-start">
                <div className="mr-4 mt-1 bg-teal-100 p-2 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                </div>
                <div>
                    <h3 className="font-semibold text-xl mb-2">Topic Exploration Hub</h3>
                    <p className="text-gray-600">Discover patterns in your learning journey through an organized view of your topics and skills, making it easy to fill knowledge gaps.</p>
                </div>
                </div>
            </div>
            </div>
            
            {/* Right side: Dashboard preview */}
            <div className="lg:w-1/2 mt-10 lg:mt-0">
            <div className="bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden">
                <div className="border-b border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                    <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <div className="mx-auto text-sm font-medium text-gray-500">Learning Dashboard</div>
                </div>
                </div>
                
                <div className="p-6">
                {/* Learning Stats */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                    <h3 className="text-lg font-bold">Learning Stats</h3>
                    </div>
                    <div className="flex gap-4">
                    <div className="text-center">
                        <span className="block text-2xl font-bold text-blue-600">5</span>
                        <span className="text-xs text-gray-500">Collections</span>
                    </div>
                    <div className="text-center">
                        <span className="block text-2xl font-bold text-indigo-600">27</span>
                        <span className="text-xs text-gray-500">Videos</span>
                    </div>
                    </div>
                </div>
                
                {/* Current Goal Preview */}
                <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100">
                    <div className="flex justify-between items-center mb-2">
                    <h4 className="text-sm font-medium text-blue-800">Current Goal: Web Development</h4>
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full">60% Complete</span>
                    </div>
                    <div className="h-2 bg-white rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full" style={{width: '60%'}}></div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-xs text-gray-600">
                    <svg className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2h2a2 2 0 002-2z" />
                    </svg>
                    <span>Target Date: 22/11/2025</span>
                    </div>
                </div>
                
                {/* Activity Calendar */}
                <div className="mb-6">
                    <h4 className="text-sm font-medium mb-3">Learning Activity - April</h4>
                    <div className="grid grid-cols-7 gap-1 mb-1">
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                        <div key={i} className="text-xs text-center text-gray-400">{day}</div>
                    ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                    {Array(35).fill(0).map((_, i) => {
                        // Create a pattern of activity
                        const isActive = [2, 5, 6, 9, 10, 13, 16, 17, 20, 24, 25, 30].includes(i);
                        return (
                        <div 
                            key={i} 
                            className={`h-6 rounded-sm ${i < 30 ? (isActive ? 'bg-green-500' : 'bg-gray-100') : 'bg-transparent'}`}
                        ></div>
                        );
                    })}
                    </div>
                </div>
                
                {/* Topics */}
                <div className="border-t pt-4">
                    <h4 className="text-sm font-medium mb-3">Topics You&apos;re Learning</h4>
                    <div className="flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 bg-teal-50 text-teal-700 text-xs rounded-full">
                        UX Design (3)
                    </span>
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                        Machine Learning (7)
                    </span>
                    <span className="px-2.5 py-1 bg-amber-50 text-amber-700 text-xs rounded-full">
                        History (6)
                    </span>
                    <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs rounded-full">
                        Public Speaking (3)
                    </span>
                    <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs rounded-full">
                        Philosophy (2)
                    </span>
                    </div>
                </div>

                </div>
            </div>
            </div>
        </div>
        </div>
        </div>




        {/* Timestamp Notes Feature Highlight */}
        <div className="py-20 bg-white my-24 bg-[radial-gradient(#f7e9d5_1px,transparent_1px)] [background-size:16px_16px]">
        <div className="container mx-auto px-4">
            <div className="text-center mb-16">
            <h2 className="text-3xl md:text-6xl font-normal mb-4">
                <span className="bg-gradient-to-r from-amber-900 to-amber-500 bg-clip-text text-transparent">Smart Timestamp Notes</span>
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 max-w-3xl mx-auto">
                Capture important moments with timestamps that link directly to specific video sections
            </p>
            </div>
            
            <div className="flex flex-col lg:flex-row items-center gap-10 max-w-6xl mx-auto">
            {/* Left side: Feature showcase */}
            <div className="lg:w-3/5">
                <div className="bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden">
                
                {/* Main content area */}
                <div className="flex flex-col md:flex-row md:w-full">
                    {/* Video side */}
                    <div className="md:w-1/2 bg-gray-800 aspect-video flex flex-col gap-4 items-center justify-center">
                        <div className=" w-12 h-12 bg-red-800 rounded-full flex items-center justify-center mb-1 sm:mb-2 lg:mb-3 hover:bg-red-700 cursor-pointer transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className=" h-10 w-10" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <p className=" text-white text-xs font-medium w-full text-center">
                            World War II: Key Events and Turning Points
                        </p>
                    </div>
                    
                    {/* Notes side */}
                    <div className="md:w-1/2 p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium text-amber-900 text-sm">Personal Video Notes</h3>
                        <button className="bg-white text-amber-700 border border-amber-200 hover:bg-amber-100 px-2 py-1 rounded text-xs flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Add Note
                        </button>
                    </div>
                    
                    <div className="space-y-3 h-48 overflow-y-auto">
                        <div className="bg-white border border-gray-200 rounded-lg p-2 hover:shadow-md transition-shadow text-sm">
                        <div className="flex items-start">
                            <button className="bg-amber-50 hover:bg-amber-200 text-amber-700 px-2 py-1 rounded text-xs font-mono mr-2 transition-colors">
                            1:45
                            </button>
                            <div className="flex-1">
                            <h4 className="font-medium text-gray-800 text-xs">Outbreak of the War</h4>
                            <p className="text-gray-700 text-xs">Germany&apos;s invasion of Poland in September 1939 and the subsequent declarations of war...</p>
                            </div>
                        </div>
                        </div>
                        
                        <div className="bg-white border border-gray-200 rounded-lg p-2 hover:shadow-md transition-shadow text-sm">
                        <div className="flex items-start">
                            <button className="bg-amber-50 hover:bg-amber-200 text-amber-700 px-2 py-1 rounded text-xs font-mono mr-2 transition-colors">
                            12:37
                            </button>
                            <div className="flex-1">
                            <h4 className="font-medium text-gray-800 text-xs">Pearl Harbor Attack</h4>
                            <p className="text-gray-700 text-xs">Japan&apos;s surprise attack on Pearl Harbor and how it brought the United States into the war...</p>
                            </div>
                        </div>
                        </div>
                        
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 shadow-md transition-shadow text-sm">
                        <div className="flex items-start">
                            <button className="bg-amber-100 hover:bg-amber-200 text-amber-700 px-2 py-1 rounded text-xs font-mono mr-2 transition-colors">
                            21:53
                            </button>
                            <div className="flex-1">
                            <h4 className="font-medium text-gray-800 text-xs">D-Day Invasion</h4>
                            <p className="text-gray-700 text-xs">The Allied invasion of Normandy and its significance as a major turning point in the war...</p>
                            </div>
                        </div>
                        </div>
                    </div>
                    </div>
                </div>
                </div>
                
            </div>
            
            {/* Right side: Feature description */}
            <div className="lg:w-2/5 mt-10 lg:mt-0">
                <h3 className="text-2xl font-bold mb-4">Never Lose Important Moments</h3>
                <p className="text-gray-600 mb-6">
                Our timestamp notes feature lets you capture and organize key moments from any video, creating a personalized study guide that enhances your learning experience.
                </p>
                
                <div className="space-y-6">
                
                <div className="flex items-start">
                    <div className="mr-4 p-2 bg-amber-100 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    </div>
                    <div>
                    <h4 className="font-semibold text-lg mb-1">Personalized Study Guide</h4>
                    <p className="text-gray-600">Create custom notes for each timestamp to document key insights, questions, or reminders in your own words.</p>
                    </div>
                </div>

                <div className="flex items-start">
                    <div className="mr-4 p-2 bg-amber-100 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    </div>
                    <div>
                    <h4 className="font-semibold text-lg mb-1">Instant Navigation</h4>
                    <p className="text-gray-600">Click any timestamp to instantly jump to that exact moment in the video.</p>
                    </div>
                </div>
                
                </div>
            </div>
            </div>
        </div>
        </div>




        
        {/* How It Works Section */}
        <div className="py-20 bg-white " id="howitworks">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-5xl font-bold mb-4">How Notetube Works</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Transform any YouTube video into your personal study guide in just a few steps
              </p>
            </div>
            
            <div className="max-w-4xl mx-auto">
              {/* Step 1 */}
              <div className="flex flex-col md:flex-row items-start mb-12 relative">
                <div className="md:w-1/3 mb-4 md:mb-0 md:pr-8">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-gray-800 text-white flex items-center justify-center font-bold text-lg">
                      1
                    </div>
                    <h3 className="text-xl font-semibold ml-3">Paste YouTube Link</h3>
                  </div>
                </div>
                <div className="md:w-2/3 bg-gray-50 p-6 rounded-xl border border-gray-100 shadow-sm">
                  <p className="text-gray-600 mb-4">
                    Simply copy and paste the URL of any educational YouTube video you want to study. Our AI will analyze the content automatically.
                  </p>
                  <div className="bg-white border border-gray-200 rounded-lg p-3 flex items-center">
                    <input 
                      type="text" 
                      value="https://www.youtube.com/watch?v=CS4cs9xpXxE"
                      readOnly
                      className="flex-1 bg-transparent outline-none text-sm text-gray-600"
                    />
                    <button className="ml-2 text-xs bg-gray-800 text-white px-3 py-1 rounded">
                      Analyze
                    </button>
                  </div>
                </div>
                {/* Connector Line */}
                <div className="absolute left-5 top-16 bottom-0 w-[1px] bg-blue-200 hidden md:block"></div>
              </div>
              
              {/* Step 2 */}
              <div className="flex flex-col md:flex-row items-start mb-12 relative">
                <div className="md:w-1/3 mb-4 md:mb-0 md:pr-8">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-gray-800 text-white flex items-center justify-center font-bold text-lg">
                      2
                    </div>
                    <h3 className="text-xl font-semibold ml-3">Organize Content</h3>
                  </div>
                </div>
                <div className="md:w-2/3 bg-gray-50 p-6 rounded-xl border border-gray-100 shadow-sm">
                  <p className="text-gray-600 mb-4">
                    Create collections to keep your learning materials organized by course, subject, or skill. Structure your learning journey your way.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center text-sm">
                      <FolderOpen className="h-4 w-4 text-yellow-500 mr-2" />
                      History 101
                    </div>
                    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center text-sm">
                      <FolderOpen className="h-4 w-4 text-green-500 mr-2" />
                      Web Development
                    </div>
                    <div className="bg-white border border-gray-200 rounded-lg px-3 py-2 flex items-center text-sm">
                      <FolderOpen className="h-4 w-4 text-blue-500 mr-2" />
                      Language Learning
                    </div>
                  </div>
                </div>
                {/* Connector Line */}
                <div className="absolute left-5 top-16 bottom-0 w-[1px] bg-blue-200 hidden md:block"></div>
              </div>
              
              {/* Step 3 */}
              <div className="flex flex-col md:flex-row items-start mb-12 relative">
                <div className="md:w-1/3 mb-4 md:mb-0 md:pr-8">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-gray-800 text-white flex items-center justify-center font-bold text-lg">
                      3
                    </div>
                    <h3 className="text-xl font-semibold ml-3">Learn Interactively</h3>
                  </div>
                </div>
                <div className="md:w-2/3 bg-gray-50 p-6 rounded-xl border border-gray-100 shadow-sm">
                  <p className="text-gray-600 mb-4">
                    Ask questions about specific video parts, generate notes, test yourself with quizzes, and review key concepts.
                  </p>
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center mb-3">
                      <div className="w-8 h-8 bg-gray-100 p-5 rounded-full flex items-center justify-center text-gray-600 mr-3">
                        You
                      </div>
                      <p className="text-sm text-gray-700">Can you explain the concept at 14:32 about backpropagation?</p>
                    </div>
                    <div className="flex items-center">
                      <div className="w-8 h-8 p-5 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mr-3">
                        AI
                      </div>
                      <p className="text-sm text-gray-700">Backpropagation is an algorithm used in neural networks that...</p>
                    </div>
                  </div>
                </div>
                {/* Connector Line */}
                <div className="absolute left-5 top-16 bottom-0 w-[1px] bg-blue-200 hidden md:block"></div>
              </div>
              
              {/* Step 4 */}
              <div className="flex flex-col md:flex-row items-start">
                <div className="md:w-1/3 mb-4 md:mb-0 md:pr-8">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-gray-800 text-white flex items-center justify-center font-bold text-lg">
                      4
                    </div>
                    <h3 className="text-xl font-semibold ml-3">Master Content</h3>
                  </div>
                </div>
                <div className="md:w-2/3 bg-gray-50 p-6 rounded-xl border border-gray-100 shadow-sm">
                  <p className="text-gray-600 mb-4">
                    Review the summaries and detailed notes to master the content at your own pace. Export your notes for offline study.
                  </p>

                  <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                    <Button className="bg-gray-800 hover:bg-gray-700 w-full justify-center text-white">
                      Try It Now
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </SignUpButton>
                
                </div>
              </div>
            </div>
          </div>
        </div>
        



        <div className="py-20 bg-white">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">Loved by Students and Learners</h2>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                    See what people are saying about Notetube
                </p>
                </div>
                
                <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                {/* Testimonial 1 */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all">
                    <div className="mb-6 border-l-4 border-blue-200 pl-4">
                    <h4 className="font-semibold text-lg">Sarah J.</h4>
                    <p className="text-sm text-gray-600">Computer Science Student</p>
                    </div>
                    <blockquote className="relative">
                    <span className="absolute top-0 left-0 text-gray-200 text-6xl leading-none transform -translate-y-1/2">&quot;</span>
                    <p className="text-gray-700 relative z-10 pl-6 pt-3">
                      Notetube transformed how I learn from coding tutorials. The detailed notes and quizzes helped me retain information so much better.
                    </p>
                    </blockquote> 
                    <div className="mt-4 text-right">
                    <div className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                        Notes & Quizzes
                    </div>
                    </div>
                </div>
                
                {/* Testimonial 2 */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all">
                    <div className="mb-6 border-l-4 border-green-200 pl-4">
                    <h4 className="font-semibold text-lg">Mark T.</h4>
                    <p className="text-sm text-gray-600">Self-learner</p>
                    </div>
                    <blockquote className="relative">
                    <span className="absolute top-0 left-0 text-gray-200 text-6xl leading-none transform -translate-y-1/2">&quot;</span>
                    <p className="text-gray-700 relative z-10 pl-6 pt-3">
                      I recommend Notetube to everyone. It helps you organize your YouTube learning and actually understand the material.
                    </p>
                    </blockquote>
                    <div className="mt-4 text-right">
                    <div className="inline-block px-3 py-1 bg-green-50 text-green-700 text-xs rounded-full">
                        Structured Learning
                    </div>
                    </div>
                </div>
                
                {/* Testimonial 3 */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all">
                    <div className="mb-6 border-l-4 border-purple-200 pl-4">
                    <h4 className="font-semibold text-lg">Mansoor K.</h4>
                    <p className="text-sm text-gray-600">Self-taught Developer</p>
                    </div>
                    <blockquote className="relative">
                    <span className="absolute top-0 left-0 text-gray-200 text-6xl leading-none transform -translate-y-1/2">&quot;</span>
                    <p className="text-gray-700 relative z-10 pl-6 pt-3">
                      Learning to code through YouTube was overwhelming until I found Notetube. Now I can ask questions and get instant answers.
                    </p>
                    </blockquote>
                    <div className="mt-4 text-right">
                    <div className="inline-block px-3 py-1 bg-purple-50 text-purple-700 text-xs rounded-full">
                        Interactive Learning
                    </div>
                    </div>
                </div>
                </div>
            </div>
        </div>





        {/* Contact section */}
        <div className="container mx-auto px-4 py-16 mb-16">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-center bg-gradient-to-b text-3xl md:text-4xl font-sans py-2 relative z-20 font-bold tracking-tight">
                Have Questions?
              </h2>
              <p className="text-gray-600 mt-2">
                We&apos;d love to hear from you. Send us a message and we&apos;ll respond as soon as possible.
              </p>
            </div>
            
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="flex flex-col md:flex-row">
                <div className="bg-gray-50 p-6 md:w-1/3">
                  <h3 className="text-xl font-semibold mb-4">Contact Information</h3>
                  <p className="text-gray-600 mb-6">
                    Fill out the form and we&apos;ll will get back to you within 24 hours.
                  </p>
                  
                  <div className="space-y-4 mt-8">
                    <div className="flex items-start gap-4">
                      <Mail className="h-5 w-5 text-gray-600  mt-0.5" />
                      <div>
                        <h4 className="text-sm font-medium text-gray-900">Email</h4>
                        <p className="text-gray-600">hello@notetubeai.com </p>
                      </div>
                    </div>
                    
                    
                  </div>
                </div>
                
                <div className="p-6 md:p-8 md:w-2/3">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        placeholder="Your name"
                      />
                      {errors.name && (
                        <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        placeholder="your.email@example.com"
                      />
                      {errors.email && (
                        <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                      <Textarea
                        value={formData.message}
                        onChange={(e) => setFormData({...formData, message: e.target.value})}
                        placeholder="How can we help you?"
                        className="h-32 resize-none"
                      />
                      {errors.message && (
                        <p className="mt-1 text-sm text-red-600">{errors.message}</p>
                      )}
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full bg-slate-950 hover:bg-gray-800 text-white py-2.5"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        'Send Message'
                      )}
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="bg-gray-100 text-center p-4">
          <p className="text-sm text-gray-600"> &copy; 2025 Notetube. All rights reserved. </p>
        </footer>   

        <Toaster />   

      </main>

    </>
    
  );
}
