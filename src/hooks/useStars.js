import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services/api';
import { toast } from 'sonner';
import { useAuth } from './useAuth';

// Hook לקבלת סטטוס כוכב של חוף (אישי למשתמש)
export const useStarStatus = (beachId) => {
  const { user } = useAuth();
  const userId = user?.id;
  
  return useQuery({
    queryKey: ['star-status', beachId, userId],
    queryFn: () => apiService.getStarStatus(beachId),
    enabled: !!beachId && !!userId,
    staleTime: 2 * 60 * 1000, // 2 דקות
  });
};

// Hook לקבלת מספר כוכבים (ציבורי) - לא תלוי במשתמש
export const useStarsCount = (beachId) => {
  return useQuery({
    queryKey: ['stars-count', beachId],
    queryFn: () => apiService.getStarsCount(beachId),
    enabled: !!beachId,
    staleTime: 1 * 60 * 1000, // דקה
  });
};

// Hook לטוגל כוכב + דירוג
export const useToggleStar = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;
  
  return useMutation({
    mutationFn: ({ beachId, rating }) => apiService.toggleStar(beachId, rating),
    onMutate: async ({ beachId, rating }) => {
      // Optimistic update
      await queryClient.cancelQueries(['star-status', beachId, userId]);
      await queryClient.cancelQueries(['stars-count', beachId]);
      await queryClient.cancelQueries(['beaches']);
      
      const previousStatus = queryClient.getQueryData(['star-status', beachId, userId]);
      const previousCount = queryClient.getQueryData(['stars-count', beachId]);
      
      // עדכון cache של החופים
      queryClient.setQueriesData(['beaches'], (oldData) => {
        if (!oldData || !Array.isArray(oldData)) return oldData;
        return oldData.map(beach => {
          if (beach.beachID === beachId || beach.id === beachId) {
            const newIsStarred = !beach.isStarred;
            const newCount = newIsStarred 
              ? (beach.starsCount || 0) + 1 
              : Math.max((beach.starsCount || 0) - 1, 0);
            
            return {
              ...beach,
              isStarred: newIsStarred,
              isFavourite: newIsStarred,
              starsCount: newCount,
              userRating: rating || null,
              averageRating: rating || beach.averageRating || 0,
              totalRatings: newIsStarred 
                ? (beach.totalRatings || 0) + 1 
                : Math.max((beach.totalRatings || 0) - 1, 0)
            };
          }
          return beach;
        });
      });
      
      if (previousStatus) {
        const newIsStarred = !previousStatus.isStarred;
        const newCount = newIsStarred 
          ? previousStatus.starsCount + 1 
          : previousStatus.starsCount - 1;
        
        queryClient.setQueryData(['star-status', beachId, userId], {
          ...previousStatus,
          isStarred: newIsStarred,
          isFavourite: newIsStarred,
          starsCount: newCount,
          userRating: rating || null
        });
        
        if (previousCount) {
          queryClient.setQueryData(['stars-count', beachId], {
            ...previousCount,
            starsCount: newCount
          });
        }
      }
      
      // עדכון cache של המועדפים
      queryClient.invalidateQueries(['favourites', userId]);
      
      return { previousStatus, previousCount };
    },
    onError: (err, { beachId }, context) => {
      // Rollback optimistic update
      if (context?.previousStatus) {
        queryClient.setQueryData(['star-status', beachId, userId], context.previousStatus);
      }
      if (context?.previousCount) {
        queryClient.setQueryData(['stars-count', beachId], context.previousCount);
      }
      
      toast.error(err.message || 'Error updating star and rating');
    },
    onSuccess: (data, { beachId, rating }) => {
      // עדכון עם הנתונים האמיתיים מהשרת
      queryClient.setQueryData(['star-status', beachId, userId], data);
      queryClient.setQueryData(['stars-count', beachId], {
        beachId: data.beachId,
        beachName: data.beachName,
        starsCount: data.starsCount
      });
      
      // עדכון cache של החופים עם הנתונים האמיתיים מהשרת
      queryClient.setQueriesData(['beaches'], (oldData) => {
        if (!oldData || !Array.isArray(oldData)) return oldData;
        return oldData.map(beach => {
          if (beach.beachID === beachId || beach.id === beachId) {
            return {
              ...beach,
              isStarred: data.isStarred,
              isFavourite: data.isFavourite,
              starsCount: data.starsCount,
              userRating: data.userRating,
              averageRating: data.averageRating,
              totalRatings: data.totalRatings
            };
          }
          return beach;
        });
      });
      
      // רענון המועדפים
      queryClient.invalidateQueries(['favourites', userId]);
      
      const message = data.isStarred 
        ? `Beach added to favorites and rated ${rating} stars!` 
        : 'Beach removed from favorites and rating deleted';
      toast.success(message);
    }
  });
};
