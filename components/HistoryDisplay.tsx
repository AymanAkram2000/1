import React from 'react';
import { GeneratedResult } from '../types';

interface HistoryDisplayProps {
  history: GeneratedResult[];
  currentImageUrl: string | null;
  onSelect: (result: GeneratedResult) => void;
}

export const HistoryDisplay: React.FC<HistoryDisplayProps> = ({ history, currentImageUrl, onSelect }) => {
  if (history.length <= 1) {
    return null; // Don't show history if there's 0 or 1 image
  }

  return (
    <div className="mt-6 pt-6 border-t border-gray-200">
      <h3 className="text-lg font-semibold text-gray-800 mb-3">History</h3>
      <div className="flex gap-3 overflow-x-auto pb-3 -mx-6 px-6" style={{ scrollbarWidth: 'thin' }}>
        {history.map((item, index) => (
          item.imageUrl && (
            <div
              key={`${item.imageUrl.slice(-20)}-${index}`}
              onClick={() => onSelect(item)}
              className="group relative flex-shrink-0 cursor-pointer rounded-lg overflow-hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(item)}
              aria-label={`Select generated image ${index + 1}`}
            >
              <img
                src={item.imageUrl}
                alt={`Generated image ${index + 1}`}
                className={`w-24 h-24 object-cover transition-all duration-200 group-hover:opacity-80 rounded-lg ${
                  item.imageUrl === currentImageUrl ? 'ring-4 ring-primary-500 ring-offset-2' : 'ring-1 ring-gray-300'
                }`}
              />
               <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200"></div>
            </div>
          )
        ))}
      </div>
    </div>
  );
};
