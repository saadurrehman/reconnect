import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

interface AudioUploadProps {
  onAudioRecorded: (audioBlob: Blob) => void;
  audioUrl: string | null;
}

export default function AudioUpload({ onAudioRecorded, audioUrl }: AudioUploadProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        onAudioRecorded(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Start timer
      setRecordingDuration(0);
      timerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      
      // Stop all tracks from the stream
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      
      setIsRecording(false);
      
      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      
      if (file.type.startsWith('audio/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target && typeof event.target.result === 'string') {
            const blob = new Blob([event.target.result], { type: file.type });
            onAudioRecorded(blob);
          }
        };
        reader.readAsArrayBuffer(file);
      }
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="bg-neutral-50 rounded-lg p-4 border border-neutral-200">
        <div className="flex items-start">
          <div className="mr-3 mt-1 text-info">
            <i className="ri-information-line"></i>
          </div>
          <div>
            <h4 className="text-sm font-medium text-neutral-800">Voice Recording Guidelines</h4>
            <ul className="text-xs text-neutral-600 mt-1 list-disc pl-4 space-y-1">
              <li>Record in a quiet environment with minimal background noise</li>
              <li>Speak clearly and at a natural pace</li>
              <li>Try to record at least 30 seconds of speech for better results</li>
              <li>The voice can be reading a passage or natural conversation</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-neutral-200 p-6">
        <div className="text-center mb-6">
          <h3 className="text-xl font-medium text-neutral-800">Voice Sample</h3>
          <p className="text-neutral-600 text-sm mt-1">
            Record a voice sample or upload an existing audio file
          </p>
        </div>

        {audioUrl ? (
          <div className="space-y-4">
            <audio ref={audioRef} controls className="w-full" src={audioUrl}></audio>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <i className="ri-upload-2-line mr-2"></i> Upload Different File
              </Button>
              <Button variant="destructive" onClick={() => onAudioRecorded(new Blob())}>
                <i className="ri-delete-bin-line mr-2"></i> Remove
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {isRecording ? (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="inline-block h-24 w-24 rounded-full bg-red-100 border-4 border-red-500 flex items-center justify-center text-red-500 animate-pulse">
                    <i className="ri-mic-line text-3xl"></i>
                  </div>
                  <p className="mt-2 text-red-500 font-medium">Recording...</p>
                  <p className="text-xl font-mono">{formatTime(recordingDuration)}</p>
                </div>
                <Progress value={Math.min(recordingDuration / 60 * 100, 100)} className="h-2" />
                <div className="flex justify-center">
                  <Button onClick={stopRecording} variant="destructive">
                    <i className="ri-stop-circle-line mr-2"></i> Stop Recording
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col space-y-4 items-center">
                <Button onClick={startRecording} className="bg-primary hover:bg-primary-dark">
                  <i className="ri-mic-line mr-2"></i> Start Recording
                </Button>
                <div className="text-center">
                  <p className="text-neutral-500">- or -</p>
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="mt-2">
                    <i className="ri-upload-2-line mr-2"></i> Upload Audio File
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
        
        <input 
          type="file" 
          className="hidden" 
          ref={fileInputRef} 
          accept="audio/*" 
          onChange={handleFileUpload} 
        />
      </div>
    </div>
  );
}
