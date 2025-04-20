import { Button } from "@/app/external/components/button"
import { PaperPlaneIcon } from "@radix-ui/react-icons"

type EmptyKeypointsProps = {
  onGenerate: () => void
  isGenerating: boolean
}

export function EmptyKeypoints({ onGenerate, isGenerating }: EmptyKeypointsProps) {
  return (
    <div className="h-full w-full flex items-center justify-center bg-gradient-to-b from-gray-50 to-white">
      <div className="flex flex-col items-center space-y-8 max-w-md px-8">
        <PaperPlaneIcon className="h-12 w-12 text-blue-600" />
        
        <div className="space-y-3 text-center">
          <h2 className="text-xl font-medium text-gray-900">
            Ready to Generate Keypoints
          </h2>
          <p className="text-gray-500 leading-relaxed">
            We&apos;ll analyze your video content and create smart timestamps to help you navigate through key moments.
          </p>
        </div>

        <Button 
          onClick={onGenerate}
          disabled={isGenerating}
          className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-2 rounded-md transition-colors"
        >
          {isGenerating ? (
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Processing...</span>
            </div>
          ) : (
            "Generate Keypoints"
          )}
        </Button>
      </div>
    </div>
  )
}