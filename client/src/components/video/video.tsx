// VideoCreator.tsx
import { useState, useEffect, useCallback } from "react";
import { getTalkStatus, pollForTalkCompletion } from "@/lib/openai";

interface VideoCreatorProps {
  talkId?: string;
  onVideoReady?: (url: string) => void;
  className?: string;
  maxRetries?: number;
}

const VideoCreator = ({
  talkId,
  onVideoReady,
  className = "",
  maxRetries = 5,
}: VideoCreatorProps) => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState<number>(0);

  // Function to fetch the video
  const fetchVideo = useCallback(
    async (id: string) => {
      setIsLoading(true);
      setError(null);

      const authToken = "Basic MzltaG9uZGFAZ21haWwuY29t:JIKFwM79YcQ11abl9acYJ"; // Replace with env var in production

      try {
        console.log(
          `Fetching video for talk ID: ${id}, attempt ${
            retryCount + 1
          }/${maxRetries}`
        );

        // First check the current status
        const statusResult = await getTalkStatus(id);
        console.log("Current talk status:", statusResult);

        if (statusResult.status === "done" && statusResult.result_url) {
          // Already complete
          const resultUrl = statusResult.result_url;
          setVideoUrl(resultUrl);
          if (onVideoReady) {
            onVideoReady(resultUrl);
          }
          setIsLoading(false);
          return;
        } else if (statusResult.status === "error") {
          throw new Error(
            `D-ID processing error: ${
              statusResult.error?.description || "Unknown error"
            }`
          );
        }

        // If still processing, start polling
        console.log("Video still processing, starting polling...");
        
        const interval = setInterval(async () => {
          try {
            const resultUrl = await pollForTalkCompletion(id, authToken);
    
            if (resultUrl) {
              setVideoUrl(resultUrl);
              clearInterval(interval);	
            }
          } catch (error) {
            clearInterval(interval);
          }
        }, 5000); // poll every 1 second
        
        // if (onVideoReady) {
        //   onVideoReady(resultUrl);
        // }
      } catch (err) {
        console.error("Failed to get video URL:", err);

        // Determine if we should retry
        if (retryCount < maxRetries - 1) {
          setRetryCount((prev) => prev + 1);
          setError(
            `Video processing issue. Retrying (${
              retryCount + 1
            }/${maxRetries})...`
          );
          // Wait a bit before retrying
          setTimeout(() => {
            fetchVideo(id);
          }, 3000);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to get video after multiple attempts. Please try again."
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [retryCount, maxRetries, onVideoReady]
  );

  // Start polling when talkId is available
  useEffect(() => {
    if (!talkId) return;

    // Reset states when talkId changes
    setVideoUrl(null);
    setError(null);
    setRetryCount(0);

    fetchVideo(talkId);
  }, [talkId, fetchVideo]);

  // Function to retry manually
  const handleRetry = () => {
    if (!talkId) return;

    setRetryCount(0);
    fetchVideo(talkId);
  };

  return (
    <div className={className}>
      {isLoading && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-2">Processing video... (ID: {talkId})</span>
        </div>
      )}

      {error && (
        <div className="text-red-500 py-2 flex flex-col items-center">
          <div>{error}</div>
          <button
            className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            onClick={handleRetry}
          >
            Try Again
          </button>
        </div>
      )}

      {videoUrl && (
        <video
          src={videoUrl}
          controls
          autoPlay
          className="w-full max-w-md mt-4 rounded-lg shadow-md"
          onError={(e) => {
            console.error("Video error:", e);
            setError("Failed to play video. Please try again.");
          }}
        />
      )}
    </div>
  );
};

export default VideoCreator;
