import React from 'react';
import { Check, X, Sparkles } from 'lucide-react';
import Navbar from '../navbar';
import {SignUpButton} from '@clerk/nextjs'

const PricingComponent = () => {
  const commonFeatures = [
    { name: 'AI Chat Assistant', description: 'Get instant help understanding complex topics' },
    { name: 'Detailed Video Notes', description: 'Comprehensive notes for better retention' },
    { name: 'Interactive Quizzes', description: 'Test your understanding' },
    { name: 'Video Summaries', description: 'Quick refreshers of key points' },
  ];

  return (
    <>
    <Navbar/>
    <div className="max-w-6xl mx-auto p-8 mt-16 mb-12">
      {/* Pricing Header */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-gray-900 mb-4">Pricing</h1>
        <p className="text-lg text-gray-600">Choose the plan that fits your learning needs</p>
      </div>

      <div className="flex flex-col md:flex-row gap-16">
        {/* Free Plan */}
        <div className="flex-1 rounded-2xl overflow-hidden">
          <div className="bg-white border border-gray-200 rounded-2xl">
            <div className="p-8 border-b border-gray-100">
              <h3 className="font-bold text-2xl mb-2">Free Plan</h3>
              <div className="flex items-baseline">
                <span className="text-4xl font-bold">$0</span>
                <span className="text-gray-500 ml-2">/month</span>
              </div>
              <p className="mt-4 text-gray-600">Try out basic features</p>
            </div>

            <div className="p-8">
              <div className="mb-6 p-4 bg-gray-50 rounded-xl">
              <p className="text-gray-600 text-sm">
                Limited to <span className="font-semibold">1 collection</span>, <span className="font-semibold">1 video file</span>, and <span className="font-semibold">30 minute</span> video length. 
                While you&apos;ll get all our AI features, you can only use them with a single video - making it harder to organize multiple learning topics.
              </p>
              </div>

              <div className="space-y-6">
                {/* Storage Limitation */}
                <div className="pb-6 border-b border-gray-100">
                  <div className="flex items-start">
                    <X className="h-5 w-5 text-gray-400 mt-1" />
                    <div className="ml-3">
                      <p className="font-medium">Limited Storage</p>
                      <p className="text-sm text-gray-500">1 collection, 1 video file only</p>
                    </div>
                  </div>
                </div>
                
                {/* Video Length Limitation */}
                <div className="pb-6 border-b border-gray-100">
                  <div className="flex items-start">
                    <X className="h-5 w-5 text-gray-400 mt-1" />
                    <div className="ml-3">
                      <p className="font-medium">Limited Video Length</p>
                      <p className="text-sm text-gray-500">Videos up to 30 minutes only</p>
                    </div>
                  </div>
                </div>

                {/* Common Features */}
                {commonFeatures.map((feature) => (
                  <div key={feature.name} className="flex items-start">
                    <Check className="h-5 w-5 text-gray-400 mt-1" />
                    <div className="ml-3">
                      <p className="font-medium">{feature.name}</p>
                      <p className="text-sm text-gray-500">{feature.description}</p>
                      <p className="text-sm text-gray-400 italic">Available for 1 video</p>
                    </div>
                  </div>
                ))}
              </div>

              <SignUpButton forceRedirectUrl={'/authcallback?plan=free'}>
                <button className="mt-8 w-full bg-gray-900 text-white rounded-xl py-3 font-medium hover:bg-gray-800 transition-colors">
                    Get Started
                </button>
              </SignUpButton>
            </div>
          </div>
        </div>

        {/* Pro Plan */}
        <div className="flex-1">
          <div className="bg-black rounded-2xl text-white relative">
            <div className="absolute -top-4 right-6">
              <div className="bg-white text-black text-sm font-medium px-3 py-1 rounded-full flex items-center">
                <Sparkles className="h-4 w-4 mr-1" />
                Recommended
              </div>
            </div>
            
            <div className="p-8 border-b border-gray-800">
              <h3 className="font-bold text-2xl mb-2">Pro Plan</h3>
              <div className="flex items-baseline">
                <span className="text-4xl font-bold">$14</span>
                <span className="text-gray-400 ml-2">/month</span>
              </div>
              <p className="mt-4 text-gray-400">Organize your learning journey</p>
            </div>

            <div className="p-8">
              <div className="mb-6 p-4 bg-gray-900 rounded-xl">
                <p className="text-gray-300 text-sm">
                  Create <span className="font-semibold text-white">unlimited collections</span>, add <span className="font-semibold text-white">unlimited videos</span>, and upload <span className="font-semibold text-white">longer videos up to 2 hours</span>. 
                  Perfect for organizing different courses, skills, or subjects - everything in one place.
                </p>
              </div>

              <div className="space-y-6">
                {/* Storage Feature */}
                <div className="pb-6 border-b border-gray-800">
                  <div className="flex items-start">
                    <Check className="h-5 w-5 text-white mt-1" />
                    <div className="ml-3">
                      <p className="font-medium">Unlimited Storage</p>
                      <p className="text-sm text-gray-400">Organize unlimited videos & collections</p>
                    </div>
                  </div>
                </div>
                
                {/* Video Length Feature */}
                <div className="pb-6 border-b border-gray-800">
                  <div className="flex items-start">
                    <Check className= "h-5 w-5 text-white mt-1" />
                    <div className="ml-3">
                      <p className="font-medium">Extended Video Length</p>
                      <p className="text-sm text-gray-400">Process videos up to 2 hours long</p>
                    </div>
                  </div>
                </div>

                {/* Common Features */}
                {commonFeatures.map((feature) => (
                  <div key={feature.name} className="flex items-start">
                    <Check className="h-5 w-5 text-white mt-1" />
                    <div className="ml-3">
                      <p className="font-medium">{feature.name}</p>
                      <p className="text-sm text-gray-400">{feature.description}</p>
                      <p className="text-sm text-gray-500 italic">Available for all your videos</p>
                    </div>
                  </div>
                ))}
              </div>

              <SignUpButton forceRedirectUrl={'/authcallback?plan=pro'}>
                <button className="mt-8 w-full bg-white text-black rounded-xl py-3 font-medium hover:bg-gray-100 transition-colors">
                    Upgrade to Pro
                </button>
              </SignUpButton>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default PricingComponent;