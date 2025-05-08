import { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';

export const WebcamPreview = () => {
  const webcamRef = useRef<Webcam>(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);

  // Start/stop webcam
  const toggleWebcam = () => {
    setIsWebcamActive(!isWebcamActive);
  };

  return (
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
  );
};