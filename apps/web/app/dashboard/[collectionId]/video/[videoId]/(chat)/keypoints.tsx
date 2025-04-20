
import React from 'react';
import { ScrollArea } from '@/app/external/components/scroll-area';
import { Keypoint } from '@/lib/apicalls';
import { Skeleton } from '@/app/external/components/skeleton'
import { Clock } from 'lucide-react';

type KeypointsProps = {
    handleTimeStampClick: (timeInSeconds: number) => void;
    Keypoints: Keypoint[];
    isLoading: boolean
};


export function Keypoints({ handleTimeStampClick, Keypoints, isLoading }: KeypointsProps) {


    const convertToSeconds = (time: string) => {
        const [hours, minutes, seconds] = time.split(":").map(Number);
        return hours * 3600 + minutes * 60 + seconds;
    };

    if (isLoading) {
        return (
        <ScrollArea className="border-gray-300 p-6 h-full rounded-lg w-full shadow-sm">
            <div className="space-y-6">
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center">
                        <div className="bg-gray-100 p-2 rounded-full mr-3">
                        <Clock className="h-5 w-5 text-gray-600" />
                        </div>
                        <h1 className="text-lg font-medium text-gray-700">
                        Key Points & Timestamps
                        </h1>
                    </div>
                    <span className="bg-amber-50 text-amber-700 text-xs font-medium px-2.5 py-1 rounded-full border border-amber-200">
                        {Keypoints.length} moments
                    </span>
                </div>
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
        </ScrollArea>
        );
    }
    

    return (
    <ScrollArea className=" border-gray-300 p-6 h-full rounded-lg w-full  shadow-sm">
    <div className="space-y-6">
        <div className="flex justify-between items-center mb-8">
            <div className="flex items-center">
                <div className="bg-gray-100 p-2 rounded-full mr-3">
                <Clock className="h-5 w-5 text-gray-600" />
                </div>
                <h1 className="text-lg font-medium text-gray-700">
                Key Points & Timestamps
                </h1>
            </div>
            <span className="bg-amber-50 text-amber-700 text-xs font-medium px-2.5 py-1 rounded-full border border-amber-200">
                {Keypoints.length} moments
            </span>
        </div>
        
        <div className="space-y-4">
            {Keypoints.map((item, index) => (
                <div key={index} onClick={() => handleTimeStampClick(convertToSeconds(item.time))} className="group p-4 rounded-lg hover:bg-gray-50 transition-all duration-200 border border-gray-100 hover:border-gray-200 hover:shadow-sm bg-white cursor-pointer shadow-sm">
                    <div className="flex items-start space-x-4">
                        <div className="min-w-[85px] px-2.5 py-1 bg-blue-50 text-blue-600 rounded font-mono text-sm">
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
    </ScrollArea>
    );
}

export default Keypoints;
