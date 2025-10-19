// src/components/BeachRating.jsx
import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export const BeachRating = ({ beach, size = 'sm', showCount = true }) => {
  // קבלת נתוני הדירוג מהחוף
  const averageRating = beach?.averageRating || 0;
  const totalRatings = beach?.totalRatings || 0;
  const userRating = beach?.userRating || null;

  const sizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              sizes[size],
              'transition-colors',
              star <= (userRating || averageRating)
                ? 'fill-yellow-400 text-yellow-500'
                : 'text-gray-300'
            )}
          />
        ))}
      </div>
      {showCount && totalRatings > 0 && (
        <span className="text-xs text-gray-600">
          {(userRating || averageRating).toFixed(1)} ({totalRatings})
        </span>
      )}
    </div>
  );
};

export default BeachRating;
