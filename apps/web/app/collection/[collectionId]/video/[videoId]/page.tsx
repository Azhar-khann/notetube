import LessonContent from './LessonContent';
import ChatPanel from './ChatPanel';

export default function LessonPage({ params }: { params: { collectionId: string; videoId: string } }) {
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Scrollable (on hover) Lesson Column */}
      <div className="group relative h-[calc(100vh_-_105px_-_var(--demo-banner-h))]">
        <div className="lesson-scroll overflow-y-auto h-full pr-4">
          <LessonContent 
            collectionId={params.collectionId}
            videoId={params.videoId}
          />
        </div>
        {/* Optional subtle edge fade */}
        
      </div>

      
 
      {/* Sticky Chat */}
      <div className="sticky top-6 h-full ">
        <ChatPanel  />
      </div>
    </div>
  );
}