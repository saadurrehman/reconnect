import Conversation from "@/components/chat/conversation";
import { useState,useRef } from "react";
// import WebcamPreview from './webcam'; // Adjust path as needed
import Webcam from 'react-webcam';
export default function Preview() {
  const videoUrl = localStorage.getItem("video") || "";
  const animationUrl = localStorage.getItem("animationUrl") || "";
  const webcamRef = useRef<Webcam>(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);

  // Start/stop webcam
  const toggleWebcam = () => {
    setIsWebcamActive(!isWebcamActive);
  };
  const [isVideoEnded, setIsVideoEnded] = useState(false);

  const handleSendMessage = () => {};
  return (
    <section className="py-16 bg-neutral-100">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-serif font-medium text-neutral-800 mb-4">
            Meaningful Conversations
          </h2>
          <p className="text-lg text-neutral-600 max-w-3xl mx-auto">
            Connect through natural and respectful conversations that feel
            familiar and provide comfort during difficult moments.
          </p>
        </div>

        <div
          className="relative w-full max-w-md mx-auto rounded-lg shadow-md overflow-hidden"
          style={{ aspectRatio: "16/9" }}
        >
          <video
            key={videoUrl}
            src={videoUrl}
            controls
            autoPlay
            className={`absolute top-0 left-0 w-full h-full transition-opacity duration-500 ${
              isVideoEnded ? "opacity-0" : "opacity-100"
            }`}
            onEnded={() => {
              setIsVideoEnded(true);
            }}
            onError={(e) => {
              console.error("Video error:", e);
            }}
          />
    
    <div className="flex flex-col gap-4">
      {/* Webcam Preview */}
      {isWebcamActive ? (
        <div className="relative rounded-lg overflow-hidden border-2 border-blue-500">
          
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            className="w-full h-auto"
          />
          <button
            onClick={toggleWebcam}
            className="absolute bottom-2 right-2 bg-red-500 text-white px-3 py-1 rounded-md text-sm"
          >
            Stop
          </button>
        </div>
      ) : (
        <button
          onClick={toggleWebcam}
          className="bg-blue-500 text-white px-4 py-2 rounded-md"
        >
          Start Webcam
        </button>
      )}
    </div>
     
          {isVideoEnded && (
            <video
              key={animationUrl}
              src={animationUrl}
              autoPlay
              loop
              muted
              className="absolute top-0 left-0 w-full h-full opacity-100 transition-opacity duration-500"
              onError={(e) => {
                console.error("Animation error:", e);
              }}
            />
          )}
        </div>
      </div>
      <div className="mt-5">
        <Conversation
          messages={[]}
          avatarName={"Saad"}
          isProcessing={false}
          onSendMessage={handleSendMessage}
        />
      </div>
    </section>
  );
}
