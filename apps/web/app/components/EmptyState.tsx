import { FileText, PenLine, Clock } from 'lucide-react';
import { Button } from '@/app/external/components/button';
import { Loader2 } from 'lucide-react';

interface EmptyStateProps {
  onGenerate: () => void;
  loading: boolean;
  title: string;
  description: string;
  loadingText: string;
  buttonText: string;
  loadingDescription?: string;
}

export const EmptyState = ({ 
  onGenerate, 
  loading, 
  title, 
  description, 
  loadingText, 
  buttonText,
  loadingDescription 
}: EmptyStateProps) => (
    <div className="h-full flex items-center ">
        <div className='w-[90%] sm:w-[70%] md:w-[50%] lg:w-[40%] xl:w-[25%] mx-auto mb-32'>
            <div className="flex flex-col items-center justify-center px-3 sm:px-4 space-y-4 sm:space-y-6 mx-auto bg-white border-[1px] border-gray-200 p-6 sm:p-8 lg:p-10 rounded-md shadow-md">
                <div className="relative">
                    <FileText className="w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 text-zinc-800" />
                </div>
                
                <div className="text-center space-y-2">
                    <h3 className="text-lg sm:text-xl font-semibold text-gray-700">{title}</h3>
                    {!loading && (
                        <p className="text-zinc-900 max-w-sm text-xs sm:text-sm ">
                            {description}
                        </p>
                    )}
                    {loading && loadingDescription && (
                        <div className="mt-4 flex flex-col items-center space-y-2">
                            <div className="flex items-center gap-2 text-amber-600">
                                <Clock className="w-4 h-4" />
                                <span className="text-sm font-medium">Processing Time</span>
                            </div>
                            <p className="text-xs text-gray-600 max-w-[280px]">
                                {loadingDescription}
                            </p>
                        </div>
                    )}
                </div>
                
                <Button 
                    onClick={onGenerate} 
                    disabled={loading} 
                    className="w-full sm:w-auto px-4 sm:px-6 py-2 bg-gradient-to-r from-zinc-800 to-zinc-900 hover:from-zinc-900 hover:to-black text-white rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center space-x-2 text-sm sm:text-base"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                            <span>{loadingText}</span>
                        </>
                    ) : (
                        <>
                            <PenLine className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span>{buttonText}</span>
                        </>
                    )}
                </Button>
            </div>
        </div>
    </div>
)
