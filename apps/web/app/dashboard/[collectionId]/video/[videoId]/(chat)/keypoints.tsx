import React from 'react';
import { Keypoint } from '@/lib/apicalls';
import { Skeleton } from '@/app/external/components/skeleton';
import { timeStringToSeconds } from '@/lib/utils';


type KeypointsProps = {
    handleTimeStampClick: (timeInSeconds: number) => void;
    Keypoints: Keypoint[];
    isLoading: boolean
};

export function Keypoints({ handleTimeStampClick, Keypoints, isLoading }: KeypointsProps) {
    if (isLoading) {
        return (
          <div className="p-6 h-full">
            <div className="space-y-6">
                <div className="space-y-4">
                    {[...Array(5)].map((_, index) => (
                        <div key={index} className="p-4 rounded-lg border border-gray-100 bg-white">
                            <div className="flex items-start space-x-4">
                                <Skeleton className="h-8 w-[70px]" />
                                <div className="space-y-2 flex-1">
                                    <Skeleton className="h-6 w-3/4" />
                                    <Skeleton className="h-4 w-full" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          </div>
        );
    }
    
    return (
        <div className="px-6 py-3">
          <div className="space-y-6">
              <div className="space-y-4">
                  {Keypoints.map((item, index) => (
                      <div 
                          key={index} 
                          onClick={() => handleTimeStampClick(timeStringToSeconds(item.time))} 
                          className="group p-4 rounded-lg hover:bg-gray-50 transition-all duration-200 border border-gray-100 hover:border-gray-200 hover:shadow-sm bg-white cursor-pointer shadow-sm"
                      >
                          <div className="flex items-start space-x-4">
                              <div className="min-w-[85px] px-2.5 py-1 bg-blue-50 text-blue-700 rounded font-mono text-sm">
                                  {item.time}
                              </div>
                              <div className="space-y-1">
                                  <h3 className="text-lg font-medium text-gray-800 group-hover:text-blue-600 transition-colors duration-200">
                                      {item.title}
                                  </h3>
                                  <p className="text-gray-600 text-sm">
                                      {item.description}
                                  </p>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
        </div>
    );
}

export default Keypoints;