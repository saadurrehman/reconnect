import { useState, useEffect, useCallback, useRef } from "react";
import {
  getAnimationStatus,
  getTalkStatus,
  pollForAnimationCompletion,
  pollForTalkCompletion,
} from "@/lib/openai";
import { useLocation } from "wouter";

interface VideoCreatorProps {
  talkId?: string;
  animationId?: string;
  onVideoReady?: (url: string) => void;
  className?: string;
  maxRetries?: number;
}

const VideoCreator = ({
  animationId,
  talkId,
  onVideoReady,
  className = "",
}: VideoCreatorProps) => {
  const [, navigate] = useLocation();
  const [animationUrl, setAnimationUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Function to fetch the video
  const fetchVideo = async (id: string) => {
    setIsLoading(true);
    setError(null);

    const authToken = "Basic bWFzYXRvc2hpLmhvbmRhQGxpZmV0aW1lLXZlbnR1cmVzLmNvbQ:nzAUbAimURr9r70x3SBky"; // Replace with env var in production

    try {
      // First check the current status
      const statusResult = await getTalkStatus(id);
      // debugger;
      console.log("Current talk status:", statusResult);

      if (statusResult.status === "done" && statusResult.result_url) {
        // Already complete
        const resultUrl = statusResult.result_url;
        console.log("Video is ready! URL:", resultUrl);

        // Update both state and ref
        setVideoUrl(resultUrl);

        // Only call onVideoReady if it hasn't been called before
        if (onVideoReady) {
          onVideoReady(resultUrl);
        }
        localStorage.setItem("video", resultUrl);
        navigate(`/preview`);
        setIsLoading(false);
        return;
      } else if (statusResult.status === "error") {
        throw new Error(
          `D-ID processing error: ${
            statusResult.error?.description || "Unknown error"
          }`
        );
      }

      console.log("Video still processing, starting polling...");
      const pollingInterval = setInterval(async () => {
        try {
          const pollingResult = await pollForTalkCompletion(id, authToken);
          // debugger;
          console.log("Polling result:", pollingResult);

          if (pollingResult) {
            console.log("Polling completed, got URL:", pollingResult);

            clearInterval(pollingInterval);

            setVideoUrl(pollingResult);

            if (onVideoReady) {
              onVideoReady(pollingResult);
            }

            setIsLoading(false);
            localStorage.setItem("video", pollingResult);
            navigate(`/preview`);
          }
        } catch (err) {
          console.error("Polling failed:", err);
          clearInterval(pollingInterval);
          setError("Failed during polling. Please try again.");
          setIsLoading(false);
        }
      }, 25000);
    } catch (err) {
      console.error("Failed to get video URL:", err);
    } finally {
      setIsLoading(false);

      setIsLoading(false);
    }
  };

  const fetchAnimation = async (id: string) => {
    setIsLoading(true);
    setError(null);

    const authToken = "Basic bWFzYXRvc2hpLmhvbmRhQGxpZmV0aW1lLXZlbnR1cmVzLmNvbQ:nzAUbAimURr9r70x3SBky"; // Replace with env var in production

    try {
      // First check the current status
      const statusResult = await getAnimationStatus(id);
      // debugger;
      console.log("Current talk status:", statusResult);

      if (statusResult.status === "done" && statusResult.result_url) {
        // Already complete
        const resultUrl = statusResult.result_url;
        console.log("Video is ready! URL:", resultUrl);

        // Update both state and ref
        setAnimationUrl(resultUrl);

        // Only call onVideoReady if it hasn't been called before

        localStorage.setItem("animationUrl", resultUrl);
        setIsLoading(false);
        return;
      } else if (statusResult.status === "error") {
        throw new Error(
          `D-ID processing error: ${
            statusResult.error?.description || "Unknown error"
          }`
        );
      }

      console.log("Animation still processing, starting polling...");
      const pollingInterval = setInterval(async () => {
        try {
          const pollingResult = await pollForAnimationCompletion(id, authToken);
          // debugger;
          console.log("Polling result:", pollingResult);

          if (pollingResult) {
            console.log("Polling completed, got URL:", pollingResult);

            clearInterval(pollingInterval);

            setAnimationUrl(pollingResult);

            setIsLoading(false);
            localStorage.setItem("animationUrl", pollingResult);
          }
        } catch (err) {
          console.error("Polling failed:", err);
          clearInterval(pollingInterval);
          setError("Failed during polling. Please try again.");
          setIsLoading(false);
        }
      }, 25000);
    } catch (err) {
      console.error("Failed to get video URL:", err);
    } finally {
      setIsLoading(false);

      setIsLoading(false);
    }
  };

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
    setError(null);
    fetchVideo(talkId);
    if (!localStorage.getItem("animationUrl")) {
      fetchAnimation(animationId);
    }
  }, [talkId, videoUrl, animationId]);

  // Function to retry manually
  const handleRetry = () => {
    if (!talkId) return;

    setError(null);
    setVideoUrl(null);
    fetchVideo(talkId);
  };

  return (
    <div className={className}>
      {isLoading && !videoUrl && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-2">Processing video...</span>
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

      {/* {videoUrl && (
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
          }}
        />
      )} */}
    </div>
  );
};

export default VideoCreator;
