
import React, { useState, useRef, useCallback } from 'react';
import { UploadedImage } from '../types';
import { PhotoIcon } from './icons/PhotoIcon';

interface ImageUploaderProps {
  label: string;
  onImageUpload: (image: UploadedImage | null) => void;
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]); // Remove the data URI prefix
    };
    reader.onerror = error => reject(error);
  });
};

export const ImageUploader: React.FC<ImageUploaderProps> = ({ label, onImageUpload }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        const imageObject: UploadedImage = { base64, mimeType: file.type };
        setPreview(URL.createObjectURL(file));
        onImageUpload(imageObject);
      } catch (error) {
        console.error("Error converting file to base64", error);
        onImageUpload(null);
      }
    } else {
        setPreview(null);
        onImageUpload(null);
    }
  }, [onImageUpload]);

  const handleUploaderClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    onImageUpload(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
      />
      <div
        onClick={handleUploaderClick}
        className="relative cursor-pointer aspect-square bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-center p-4 hover:bg-gray-200 hover:border-primary-400 transition-colors"
      >
        {preview ? (
          <>
            <img src={preview} alt={label} className="object-contain h-full w-full rounded-md" />
            <button
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 bg-black bg-opacity-50 text-white rounded-full p-1 hover:bg-opacity-75"
              aria-label="Remove image"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </>
        ) : (
          <div className="text-gray-500">
            <PhotoIcon className="w-8 h-8 mx-auto mb-2" />
            <span className="text-sm font-medium">{label}</span>
          </div>
        )}
      </div>
    </div>
  );
};
