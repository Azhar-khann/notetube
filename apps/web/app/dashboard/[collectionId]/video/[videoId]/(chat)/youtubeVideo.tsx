import React, { RefObject } from 'react';

type YoutubeVideoProps = {
    playerRef: RefObject<HTMLIFrameElement>;
    youtubeVideoId: string | undefined;
};

export default function YoutubeVideo({ playerRef, youtubeVideoId }: YoutubeVideoProps) {
    
    return (
        <div className="border-gray-300 p-3 h-full rounded-md w-full">
            <iframe
                ref={playerRef}
                className="w-full h-full rounded-md"
                src={`https://www.youtube.com/embed/${youtubeVideoId}?enablejsapi=1&rel=0`} // Ensure enablejsapi is set to allow control via postMessage
                title="YouTube video player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
            />
        </div>
    );
}    
  
  


