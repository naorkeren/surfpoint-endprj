import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export const StarButton = ({ 
  isStarred = false,
  starsCount = 0,
  onToggle,
  loading = false,
  disabled = false,
  size = 'md',
  showCount = true
}) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5', 
    lg: 'w-6 h-6',
    xl: 'w-8 h-8'
  };
  
  const handleClick = () => {
    if (!disabled && !loading && onToggle) {
      onToggle();
    }
  };
  
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn(
        'flex items-center gap-2 transition-all duration-200',
        isStarred && 'text-yellow-500 hover:text-yellow-600',
        !isStarred && 'text-muted-foreground hover:text-yellow-400',
        loading && 'opacity-50 cursor-wait',
        disabled && 'opacity-50 cursor-not-allowed'
      )}
      onClick={handleClick}
      disabled={loading || disabled}
    >
      <Star
        className={cn(
          sizes[size],
          'transition-all duration-200',
          isStarred && 'fill-yellow-400 text-yellow-500',
          loading && 'animate-pulse'
        )}
      />
      
      {showCount && starsCount > 0 && (
        <span className="text-sm font-medium">
          {starsCount}
        </span>
      )}
      
      {showCount && starsCount === 0 && !isStarred && (
        <span className="text-sm text-muted-foreground">
          Star
        </span>
      )}
    </Button>
  );
};

export default StarButton;
