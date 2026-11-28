'use client'
import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';

interface StepDef {
  id: string;
  label: string;
  fillDuration: number;
}

const PROCESS_STEPS: StepDef[] = [
  { id: 'fetching_details', label: 'Fetching video details', fillDuration: 6 },
  { id: 'generating_breakdown', label: 'Analyzing video content', fillDuration: 37 },
  { id: 'generating_chapters', label: 'Generating chapters', fillDuration: 15 },
  { id: 'generating_description', label: 'Creating video summary', fillDuration: 3 },
  { id: 'saving', label: 'Saving video', fillDuration: 2 },
];

interface VideoProcessingLoaderProps {
  currentStep: string | null;
  stepUpdatedAt: string | null;
}

export default function VideoProcessingLoader({ currentStep, stepUpdatedAt }: VideoProcessingLoaderProps) {
  const [stepStartTime, setStepStartTime] = useState<number>(
    stepUpdatedAt ? new Date(stepUpdatedAt).getTime() : Date.now()
  );
  const [barAnimating, setBarAnimating] = useState(false);

  // Reset animation when step changes — use server timestamp to survive refresh
  useEffect(() => {
    if (currentStep) {
      setStepStartTime(stepUpdatedAt ? new Date(stepUpdatedAt).getTime() : Date.now());
      setBarAnimating(false);
      let id2: number;
      const id1 = requestAnimationFrame(() => {
        id2 = requestAnimationFrame(() => setBarAnimating(true));
      });
      return () => { cancelAnimationFrame(id1); cancelAnimationFrame(id2); };
    }
  }, [currentStep, stepUpdatedAt]);

  return (
    <div className="py-4 space-y-4 ">
      {PROCESS_STEPS.map((step) => {
        const currentIdx = PROCESS_STEPS.findIndex(s => s.id === currentStep);
        const stepIdx = PROCESS_STEPS.indexOf(step);

        const status: 'completed' | 'active' | 'pending' =
          currentStep === null ? 'pending' :
          stepIdx < currentIdx ? 'completed' :
          stepIdx === currentIdx ? 'active' : 'pending';

        const elapsedSec = (status === 'active') ? (Date.now() - stepStartTime) / 1000 : 0;
        const elapsedPercent = Math.min(95, (elapsedSec / step.fillDuration) * 95);
        const remainingSec = Math.max(0.5, step.fillDuration - elapsedSec);

        const barWidth =
          status === 'completed' ? '100%' :
          status === 'active' ? (barAnimating ? '95%' : `${elapsedPercent}%`) : '0%';

        const barTransition =
          status === 'completed' ? 'width 0.4s ease-out' :
          (status === 'active' && barAnimating) ? `width ${remainingSec}s ease-out` : 'none';

        return (
          <div key={step.id} className="space-y-1.5">
            <div className="flex items-center gap-2">
              {status === 'completed' ? (
                <div className="w-4 h-4 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
                  <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </div>
              ) : status === 'active' ? (
                <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              ) : (
                <div className="w-4 h-4 rounded-full border-2 border-gray-300 flex-shrink-0" />
              )}
              <span className={`text-xs ${
                status === 'completed' ? 'text-gray-500' :
                status === 'active' ? 'text-gray-800 font-medium' :
                'text-gray-400'
              }`}>
                {step.label}
              </span>
            </div>
            <div className="ml-[22px] bg-gray-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="button-color h-1.5 rounded-full"
                style={{ width: barWidth, transition: barTransition }}
              />
            </div>
          </div>
        );
      })}
      <p className="text-xs text-gray-400 text-center pt-2">
        This may take a few moments
      </p>
    </div>
  );
}
