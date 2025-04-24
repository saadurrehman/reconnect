// VideoCreator.tsx
import { useState, useEffect } from 'react';
import axios from 'axios';

const VideoCreator = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [talkId, setTalkId] = useState<string | null>(null);


  // 2. Check for video URL every 5s (simple polling)
  useEffect(() => {
    if (!talkId) return;

    const interval = setInterval(async () => {
      try {
        const response = await axios.get(`https://myhost.com/webhook`);
        if (response.data.url) {
          setVideoUrl(response.data.url);
          clearInterval(interval); // Stop polling once URL is received
        }
      } catch (error) {
        console.error('Failed to fetch video URL:', error);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [talkId]);

  return (
    <div>
      
      {videoUrl ? (
        <video 
          src={videoUrl} 
          controls 
          autoPlay 
          className="w-full max-w-md mt-4"
        />
      ) : talkId ? (
        <p>Video processing... (ID: {talkId})</p>
      ) : null}
    </div>
  );
};

export default VideoCreator;