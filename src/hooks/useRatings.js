// src/hooks/useRatings.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiService } from '@/services/api';
import { toast } from 'sonner';

export const useRateBeach = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ beachId, rating, review }) => 
      apiService.rateBeach(beachId, rating, review),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(['beaches']);
      toast.success('Rating saved successfully!');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to save rating');
    }
  });
};

export const useDeleteRating = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (beachId) => apiService.deleteBeachRating(beachId),
    onSuccess: (data, beachId) => {
      queryClient.invalidateQueries(['beaches']);
      toast.success('Rating deleted successfully!');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error?.message || 'Failed to delete rating');
    }
  });
};
