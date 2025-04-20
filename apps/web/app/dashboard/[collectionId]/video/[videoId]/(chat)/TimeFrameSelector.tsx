'use client'

import { useState, useMemo } from "react"
import { Button } from "@/app/external/components/button"
import {  Timer } from "lucide-react"
import * as Popover from '@radix-ui/react-popover'

// Format seconds to MM:SS
const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

interface TimeFrameSelectorProps {
  onTimeFrameSelect: (startTime: number, endTime: number) => void
  onClearTimeFrame: () => void
  selectedTimeFrame: { startTime: number | null, endTime: number | null }
  maxDuration: number // In seconds, required
}

export function TimeFrameSelector({ 
  onTimeFrameSelect, 
  onClearTimeFrame,
  selectedTimeFrame,
  maxDuration 
}: TimeFrameSelectorProps) {
  // State for the selection process
  const [open, setOpen] = useState(false);
  const [selectedBaseTime, setSelectedBaseTime] = useState<number | null>(null);
  const [selectedStart, setSelectedStart] = useState<number | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<number | null>(null);
  
  const isSelected = selectedTimeFrame.startTime !== null;
  
  // Generate time points at 5-minute intervals (0, 5, 10, etc.)
  const timePoints = useMemo(() => {
    const maxMinutes = Math.ceil(maxDuration / 60);
    const points = [];
    
    for (let i = 0; i <= maxMinutes; i += 5) {
      points.push(i);
    }
    
    // Add the exact end time if not divisible by 5
    if (maxMinutes % 5 !== 0 && !points.includes(maxMinutes)) {
      points.push(maxMinutes);
    }
    
    return points;
  }, [maxDuration]);
  
  // Generate detailed minute options within a 10-minute window from the selected base time
  const minuteOptions = useMemo(() => {
    if (selectedBaseTime === null) return [];
    
    const points = [];
    // Show a 10-minute window starting from the selected point
    const windowEnd = Math.min(selectedBaseTime + 10, Math.ceil(maxDuration / 60));
    
    for (let i = selectedBaseTime; i <= windowEnd; i++) {
      points.push(i);
    }
    
    return points;
  }, [selectedBaseTime, maxDuration]);
  
  const handleTimePointSelect = (minute: number) => {
    setSelectedBaseTime(minute);
    setSelectedStart(null);
    setSelectedEnd(null);
  };
  
  const handleStartTimeSelect = (minutes: number) => {
    setSelectedStart(minutes);
    setSelectedEnd(null);
  };
  
  const handleEndTimeSelect = (minutes: number) => {
    setSelectedEnd(minutes);
  };
  
  const handleApply = () => {
    if (selectedStart !== null && selectedEnd !== null) {
      // Convert to seconds for API
      onTimeFrameSelect(selectedStart * 60, selectedEnd * 60);
      resetSelections();
      setOpen(false);
    }
  };
  
  const resetSelections = () => {
    setSelectedBaseTime(null);
    setSelectedStart(null);
    setSelectedEnd(null);
  };
  
  // Get title for current step
  const getStepTitle = () => {
    if (selectedBaseTime === null) return "Select Starting Point";
    if (selectedStart === null) return "Select Start Time";
    return "Select End Time";
  };
  
  // Calculate if a potential end time should be disabled
  const isEndTimeDisabled = (minute: number) => {
    if (selectedStart === null) return true;
    
    return minute <= selectedStart || // Can't select end time before or at start time
           minute > selectedStart + 5; // Can't select end time more than 5 minutes after start
  };
  
  return (
    <Popover.Root open={open} onOpenChange={(newOpen) => {
      setOpen(newOpen);
      if (!newOpen) {
        resetSelections();
      }
    }}>
      <Popover.Trigger asChild>
        <Button 
          variant={isSelected ? "outline" : "ghost"} 
          size="sm" 
          className={`flex items-center gap-1.5 rounded-full ${
            isSelected ? 'px-3' : 'px-3'
          } h-10 ${
            isSelected ? 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100' : 
            'text-gray-800 hover:text-gray-700 hover:bg-gray-200 bg-gray-100'
          }`}
        >
          <Timer className={`h-5 w-5 ${isSelected ? 'text-blue-500' : ''}`} />
          {isSelected ? (
            <span className="text-xs font-medium">
              {formatTime(selectedTimeFrame.startTime!)} - {formatTime(selectedTimeFrame.endTime!)}
            </span>
          ) : (
            <span className="text-xs font-medium text-gray-600">Select time</span>
          )}
        </Button>
      </Popover.Trigger>
      
      <Popover.Portal>
        <Popover.Content 
          className="bg-white rounded-lg shadow-lg border border-gray-200 p-4 w-[300px] z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-200"
          sideOffset={5}
          align="start"
          alignOffset={-8}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <h4 className="text-sm font-medium text-gray-700">{getStepTitle()}</h4>
              
              <div className="flex gap-2">
                {(selectedBaseTime || selectedStart) && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={resetSelections}
                    className="h-7 text-xs text-gray-500 hover:text-gray-700"
                  >
                    Reset
                  </Button>
                )}
                
                {isSelected && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      onClearTimeFrame();
                      setOpen(false);
                    }}
                    className="h-7 text-xs text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
            
            {/* STEP 1: Select time point at 5-minute intervals */}
            {selectedBaseTime === null ? (
              <>
                <div className="text-xs text-center text-gray-500 mb-2">
                  Select time after which your question begins
                </div>
                
                <div className="grid grid-cols-4 gap-2 max-h-[250px] overflow-y-auto pr-1">
                  {timePoints.map((minute, index) => (
                    <button
                      key={index}
                      onClick={() => handleTimePointSelect(minute)}
                      className="py-2 px-3 rounded-md text-xs font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200"
                    >
                      {minute}:00
                    </button>
                  ))}
                </div>
              </>
            ) : selectedStart === null ? (
              // STEP 2: Within the 10-minute window, select start time
              <>
                <div className="text-xs text-center text-gray-500 mb-2">
                  Selected point: <span className="font-medium">{selectedBaseTime}:00</span>
                </div>
                
                <div className="text-xs text-center text-gray-500 mb-3">
                  Select the exact minute your question starts
                </div>
                
                <div className="grid grid-cols-5 gap-2 max-h-[200px] overflow-y-auto pr-1">
                  {minuteOptions.map((minute) => (
                    <button
                      key={minute}
                      onClick={() => handleStartTimeSelect(minute)}
                      className="py-2 px-1 rounded-md text-xs font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200"
                    >
                      {minute}:00
                    </button>
                  ))}
                </div>
                
                <div className="flex justify-between mt-3">
                  <Button 
                    variant="outline"
                    size="sm" 
                    onClick={() => setSelectedBaseTime(null)}
                    className="text-xs"
                  >
                    Back
                  </Button>
                </div>
              </>
            ) : (
              // STEP 3: Select end time from same view (with constraints)
              <>
                <div className="text-xs text-center text-gray-500 mb-2">
                  Selected start: <span className="font-medium">{selectedStart}:00</span>
                </div>
                
                <div className="text-xs text-center text-gray-500 mb-3">
                  Now select when your question ends (max 5 min)
                </div>
                
                <div className="grid grid-cols-5 gap-2">
                  {minuteOptions.map((minute) => {
                    const disabled = isEndTimeDisabled(minute);
                    const isStartTime = minute === selectedStart;
                    const isSelected = minute === selectedEnd;
                    
                    return (
                      <button
                        key={minute}
                        onClick={() => !disabled && !isStartTime && handleEndTimeSelect(minute)}
                        disabled={disabled || isStartTime}
                        className={`
                          py-2 px-1 rounded-md text-xs font-medium transition-colors
                          ${isStartTime 
                            ? 'bg-blue-500 text-white cursor-default'
                            : isSelected
                              ? 'bg-green-500 text-white'
                              : disabled
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }
                        `}
                      >
                        {minute}:00
                      </button>
                    );
                  })}
                </div>
                
                <div className="flex justify-between mt-3">
                  <Button 
                    variant="outline"
                    size="sm" 
                    onClick={() => setSelectedStart(null)}
                    className="text-xs"
                  >
                    Back
                  </Button>
                  
                  {selectedEnd !== null && (
                    <Button
                      size="sm"
                      onClick={handleApply}
                    >
                      Confirm
                    </Button>
                  )}
                </div>
                
                {selectedEnd !== null && (
                  <div className="text-xs text-center text-gray-500 mt-2">
                    Selected range: {selectedStart}:00 - {selectedEnd}:00 ({selectedEnd - selectedStart} min)
                  </div>
                )}
              </>
            )}
            
            {isSelected && (
              <div className="text-xs text-center text-blue-600 pt-2 border-t border-gray-100 mt-1">
                Currently selected: {formatTime(selectedTimeFrame.startTime!)} - {formatTime(selectedTimeFrame.endTime!)}
              </div>
            )}
          </div>
          
          <Popover.Arrow className="fill-white" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}