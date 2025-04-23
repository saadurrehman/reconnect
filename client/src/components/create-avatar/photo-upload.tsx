import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

interface PhotoUploadProps {
  label: string;
  description: string;
  onFileChange: (file: File) => void;
  previewUrl: string | null;
}

export default function PhotoUpload({ label, description, onFileChange, previewUrl }: PhotoUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = () => {
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        onFileChange(file);
      }
    }
  };

  const handleClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileChange(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col space-y-2">
      <Label className="text-sm font-medium text-neutral-700">{label}</Label>
      <div 
        className={`upload-highlight h-48 rounded-lg flex flex-col items-center justify-center cursor-pointer transition ${isDragActive ? 'active' : ''} ${previewUrl ? 'overflow-hidden p-0' : 'hover:bg-neutral-100'}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        {previewUrl ? (
          <img 
            src={previewUrl} 
            alt={`${label} preview`} 
            className="w-full h-full object-cover" 
          />
        ) : (
          <>
            <i className="ri-camera-line text-4xl text-neutral-400"></i>
            <p className="text-neutral-500 text-sm mt-2">Click to upload or drag image</p>
          </>
        )}
        <input 
          type="file" 
          className="hidden"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleFileChange}
        />
      </div>
      <p className="text-xs text-neutral-500">{description}</p>
    </div>
  );
}
