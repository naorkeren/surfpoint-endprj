// src/components/RatingModal.jsx
import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const RatingModal = ({ isOpen, onClose, onRate, currentRating = 0 }) => {
  const [hoveredStar, setHoveredStar] = useState(0);
  const [selectedRating, setSelectedRating] = useState(currentRating);

  if (!isOpen) return null;

  const handleStarClick = (rating, e) => {
    e.stopPropagation();
    setSelectedRating(rating);
    onRate(rating);
    onClose();
  };

  const handleModalClick = (e) => {
    e.stopPropagation();
  };

  const handleBackgroundClick = (e) => {
    e.stopPropagation();
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={handleBackgroundClick}
    >
      <div 
        className="bg-white rounded-lg p-6 shadow-xl max-w-sm w-full mx-4"
        onClick={handleModalClick}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Rate this beach</h3>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex justify-center gap-2 mb-4">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn(
                'w-8 h-8 cursor-pointer transition-colors',
                star <= (hoveredStar || selectedRating)
                  ? 'fill-yellow-400 text-yellow-500'
                  : 'text-gray-300 hover:text-yellow-300'
              )}
              onClick={(e) => handleStarClick(star, e)}
              onMouseEnter={() => setHoveredStar(star)}
              onMouseLeave={() => setHoveredStar(0)}
            />
          ))}
        </div>
        
        <p className="text-sm text-gray-600 text-center">
          Click a star to rate this beach
        </p>
      </div>
    </div>
  );
};

export default RatingModal;
