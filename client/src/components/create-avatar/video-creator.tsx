import { useState, useEffect, useCallback, useRef } from "react";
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

  // Use refs to track state that shouldn't trigger re-renders
  const isPollingRef = useRef<boolean>(false);
  const hasNotifiedReadyRef = useRef<boolean>(false);
  const videoUrlRef = useRef<string | null>(null);

  // Function to fetch the video
  const fetchVideo = useCallback(
    async (id: string) => {
      // Don't start if we're already polling or have a video URL
      if (isPollingRef.current || videoUrlRef.current) {
        console.log("Skipping fetch - already polling or have video URL");
        return;
      }

      isPollingRef.current = true;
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
          console.log("Video is ready! URL:", resultUrl);

          // Update both state and ref
          setVideoUrl(resultUrl);
          videoUrlRef.current = resultUrl;

          // Only call onVideoReady if it hasn't been called before
          if (onVideoReady && !hasNotifiedReadyRef.current) {
            onVideoReady(resultUrl);
            hasNotifiedReadyRef.current = true;
          }

          setIsLoading(false);
          isPollingRef.current = false;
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
        const resultUrl = await pollForTalkCompletion(id, authToken);
        console.log("Polling completed, got URL:", resultUrl);

        // Check if we still don't have a video URL (using ref)
        if (!videoUrlRef.current) {
          // Update both state and ref
          setVideoUrl(resultUrl);
          videoUrlRef.current = resultUrl;

          // Only call onVideoReady if it hasn't been called before
          if (onVideoReady && !hasNotifiedReadyRef.current) {
            onVideoReady(resultUrl);
            hasNotifiedReadyRef.current = true;
          }
        }

        // Clear loading and polling flags
        setIsLoading(false);
        isPollingRef.current = false;
      } catch (err) {
        console.error("Failed to get video URL:", err);

        // Don't retry if we already have a video URL
        if (videoUrlRef.current) {
          console.log("Error occurred but video URL exists, skipping retry");
          isPollingRef.current = false;
          setIsLoading(false);
          return;
        }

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
            isPollingRef.current = false; // Reset polling flag to allow retry
            fetchVideo(id);
          }, 3000);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to get video after multiple attempts. Please try again."
          );
          isPollingRef.current = false;
        }
      } finally {
        setIsLoading(false);

        // Always check if we already have a video URL
        if (videoUrlRef.current) {
          isPollingRef.current = false;
          // Clear any error if we have a video URL
          if (error) {
            setError(null);
          }
        }
      }
    },
    [retryCount, maxRetries, onVideoReady, error] // Removed videoUrl and isPolling from dependencies
  );

  // Reset the notification flag when talkId changes
  useEffect(() => {
    if (talkId) {
      hasNotifiedReadyRef.current = false;
    }
  }, [talkId]);

  // Start polling when talkId is available
  useEffect(() => {
    // Skip if we don't have a talkId
    if (!talkId) {
      return;
    }

    // If we already have a video URL for this talkId, don't fetch again
    if (videoUrl) {
      console.log("Already have video URL, skipping fetch");
      return;
    }

    // Reset states when talkId changes
    setVideoUrl(null);
    videoUrlRef.current = null;
    setError(null);
    setRetryCount(0);
    isPollingRef.current = false;

    fetchVideo(talkId);

    // Cleanup function to clear any ongoing processes
    return () => {
      isPollingRef.current = false;
    };
  }, [talkId, fetchVideo, videoUrl]);

  // Function to retry manually
  const handleRetry = () => {
    if (!talkId) return;

    setRetryCount(0);
    setError(null);
    setVideoUrl(null);
    videoUrlRef.current = null;
    isPollingRef.current = false;
    hasNotifiedReadyRef.current = false;
    fetchVideo(talkId);
  };

  return (
    <div className={className}>
      {isLoading && !videoUrl && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-2">Processing video... (ID: {talkId})</span>
        </div>
      )}

      {error && !videoUrl && (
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
          key={videoUrl} // Add key to force re-render when URL changes
          src={videoUrl}
          controls
          autoPlay
          className="w-full max-w-md mt-4 rounded-lg shadow-md"
          onError={(e) => {
            console.error("Video error:", e);
            setError("Failed to play video. Please try again.");
            setVideoUrl(null);
            videoUrlRef.current = null;
            hasNotifiedReadyRef.current = false;
          }}
        />
      )}
    </div>
  );
};

export default VideoCreator;
