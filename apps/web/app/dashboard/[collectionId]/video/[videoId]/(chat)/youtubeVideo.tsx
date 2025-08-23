import React, { RefObject, useEffect } from 'react';

// Declare YouTube API types
declare global {
    interface Window {
        YT: any;
        onYouTubeIframeAPIReady: () => void;
    }
}

type YoutubeVideoProps = {
    playerRef: RefObject<HTMLIFrameElement>;
    youtubeVideoId: string | undefined;
    onPlayerReady?: (player: any) => void; // Add callback for when player is ready
};

export default function YoutubeVideo({ playerRef, youtubeVideoId, onPlayerReady }: YoutubeVideoProps) {
    
    useEffect(() => {
        // Load YouTube IFrame API
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
        }
        
        // Define the API ready function
        window.onYouTubeIframeAPIReady = () => {
            if (youtubeVideoId && playerRef.current) {
                const player = new window.YT.Player(playerRef.current, {
                    videoId: youtubeVideoId,
                    events: {
                        'onReady': (event: any) => {
                            onPlayerReady?.(event.target); // Pass player instance to parent
                        }
                    }
                });
            }
        };

        // If API is already loaded, call the function directly
        if (window.YT && window.YT.Player) {
            window.onYouTubeIframeAPIReady();
        }
    }, [youtubeVideoId, onPlayerReady]);
    
    return (
        <div className="border-gray-300 p-3 h-full rounded-md w-full">
            <div 
                ref={playerRef}
                className="w-full h-full rounded-md"
            />
        </div>
    );
}


