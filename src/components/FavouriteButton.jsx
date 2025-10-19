import React, { useState } from 'react';
import { Button } from './ui/button';
import { Star, Loader2, Heart } from 'lucide-react';
import { useStarStatus, useToggleStar } from '../hooks/useStars';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/use-toast';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import RatingModal from './RatingModal';

/**
 * כפתור כוכב להוספה/הסרה מהמועדפים
 * @param {Object} props
 * @param {string} props.beachId - מזהה החוף
 * @param {string} props.beachName - שם החוף להצגה בהודעות
 * @param {string} props.variant - סגנון הכפתור (default, ghost, outline)
 * @param {string} props.size - גודל הכפתור (sm, default, lg)
 * @param {string} props.className - מחלקות CSS נוספות
 * @param {boolean} props.showText - האם להציג טקסט ליד הכוכב
 * @param {Function} props.onClick - פונקציה נוספת לקריאה בלחיצה
 */
export function FavouriteButton({
  beachId,
  beachName = '',
  variant = 'ghost',
  size = 'sm',
  className = '',
  showText = false,
  onClick,
  ...props
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: starStatus } = useStarStatus(beachId);
  const toggleStar = useToggleStar();

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!user) {
      toast.error('Please sign in to add beaches to favorites');
      navigate('/signin');
      return;
    }
    
    toggleStar.mutate(beachId);
    
    if (onClick) {
      onClick(e);
    }
  };

  const isFav = starStatus?.isStarred || false;
  const loading = toggleStar.isPending;

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={loading}
      className={cn(
        'transition-all duration-200',
        isFav && 'text-yellow-500 hover:text-yellow-600',
        !isFav && 'text-gray-400 hover:text-yellow-500',
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Star 
          className={cn(
            'h-4 w-4 transition-all duration-200',
            isFav && 'fill-current'
          )}
        />
      )}
      
      {showText && (
        <span className="mr-2">
          {loading ? 'מעדכן...' : isFav ? 'הסר מהמועדפים' : 'הוסף למועדפים'}
        </span>
      )}
    </Button>
  );
}

/**
 * כפתור כוכב קטן לשימוש בכרטיסים - עם חלונית דירוג
 */
export function FavouriteButtonSmall({ beachId, beachName, className = '', isFavourite = false, userRating = null, ...props }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toggleStar = useToggleStar();
  const [showRatingModal, setShowRatingModal] = useState(false);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation(); // מניעת event bubbling
    
    if (!user) {
      toast.error('Please sign in to add beaches to favorites');
      navigate('/signin');
      return;
    }

    // אם המשתמש כבר דירג - רק toggle לייק/ביטול לייק
    if (userRating || isFavourite) {
      toggleStar.mutate({ beachId, rating: userRating });
      return;
    }

    // לחיצה ראשונה - פתיחת חלונית דירוג
    setShowRatingModal(true);
  };

  const handleRate = (rating) => {
    // שליחת בקשה עם דירוג
    toggleStar.mutate({ beachId, rating });
  };

  const handleCloseModal = () => {
    setShowRatingModal(false);
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={cn(
          'p-2 rounded-full transition-colors',
          'hover:bg-white/30',
          isFavourite && 'bg-red-500/20 hover:bg-red-500/30',
          className
        )}
        disabled={toggleStar.isPending}
        {...props}
      >
        <Heart className={cn(
          "w-4 h-4 transition-colors",
          isFavourite ? "text-red-500 fill-current" : "text-white fill-current"
        )} />
      </button>
      
      <RatingModal
        isOpen={showRatingModal}
        onClose={handleCloseModal}
        onRate={handleRate}
        currentRating={0}
      />
    </>
  );
}

/**
 * כפתור כוכב עם טקסט מלא
 */
export function FavouriteButtonFull({ beachId, beachName, className = '', ...props }) {
  return (
    <FavouriteButton
      beachId={beachId}
      beachName={beachName}
      variant="outline"
      size="default"
      showText={true}
      className={className}
      {...props}
    />
  );
}

export default FavouriteButton;
