import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { toast } from 'sonner';
import { useAuth } from './useAuth';

/**
 * Hook לניהול מועדפים - טעינה, הוספה, הסרה
 */
export function useFavourites() {
  const { user } = useAuth();
  const [favourites, setFavourites] = useState([]);
  const [favouriteIds, setFavouriteIds] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(new Set());

  // טעינת רשימת המועדפים
  const loadFavourites = useCallback(async () => {
    // בדיקה אם המשתמש מחובר
    if (!user) {
      setFavourites([]);
      setFavouriteIds(new Set());
      return;
    }

    try {
      setLoading(true);
      const response = await apiService.getFavourites();
      
      if (response.ok) {
        setFavourites(response.data);
        const ids = new Set(response.data.map(fav => fav.beachId));
        setFavouriteIds(ids);
      }
    } catch (error) {
      console.error('Failed to load favourites:', error);
      // לא מציג toast למשתמשים לא מחוברים
      if (error.response?.status !== 401) {
        toast.error('Error loading favourites');
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  // טעינת מועדפים כשהמשתמש משתנה
  useEffect(() => {
    if (!user) {
      // ניקוי מלא כשמשתמש מתנתק
      setFavourites([]);
      setFavouriteIds(new Set());
      return;
    }
    loadFavourites();
  }, [user, loadFavourites]);

  // בדיקה אם חוף הוא מועדף
  const isFavourite = useCallback((beachId) => {
    return favouriteIds.has(beachId);
  }, [favouriteIds]);

  // הוספת חוף למועדפים
  const addToFavourites = useCallback(async (beachId, beachName = '') => {
    if (actionLoading.has(beachId)) return;
    
    try {
      setActionLoading(prev => new Set([...prev, beachId]));
      const response = await apiService.addToFavourites(beachId);
      
      if (response.ok) {
        setFavouriteIds(prev => new Set([...prev, beachId]));
        
        // הוספה לרשימה רק אם זה לא היה קיים
        if (response.data && !favouriteIds.has(beachId)) {
          setFavourites(prev => [response.data, ...prev]);
        }
        
        const name = beachName || response.data?.beach?.name || 'Beach';
        toast.success(`${name} added to favourites`);
      }
    } catch (error) {
      console.error('Failed to add to favourites:', error);
      toast.error('Error adding to favourites');
    } finally {
      setActionLoading(prev => {
        const newSet = new Set(prev);
        newSet.delete(beachId);
        return newSet;
      });
    }
  }, [actionLoading, favouriteIds]);

  // הסרת חוף מהמועדפים
  const removeFromFavourites = useCallback(async (beachId, beachName = '') => {
    if (actionLoading.has(beachId)) return;
    
    try {
      setActionLoading(prev => new Set([...prev, beachId]));
      const response = await apiService.removeFromFavourites(beachId);
      
      if (response.ok) {
        setFavouriteIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(beachId);
          return newSet;
        });
        
        setFavourites(prev => prev.filter(fav => fav.beachId !== beachId));
        
        const name = beachName || 'Beach';
        toast.success(`${name} removed from favourites`);
      }
    } catch (error) {
      console.error('Failed to remove from favourites:', error);
      toast.error('Error removing from favourites');
    } finally {
      setActionLoading(prev => {
        const newSet = new Set(prev);
        newSet.delete(beachId);
        return newSet;
      });
    }
  }, [actionLoading]);

  // טוגל מועדפים
  const toggleFavourite = useCallback(async (beachId, beachName = '') => {
    if (isFavourite(beachId)) {
      await removeFromFavourites(beachId, beachName);
    } else {
      await addToFavourites(beachId, beachName);
    }
  }, [isFavourite, addToFavourites, removeFromFavourites]);

  // בדיקה אם פעולה בטעינה עבור חוף ספציפי
  const isActionLoading = useCallback((beachId) => {
    return actionLoading.has(beachId);
  }, [actionLoading]);

  // טעינה ראשונית
  useEffect(() => {
    loadFavourites();
  }, [loadFavourites]);

  return {
    favourites,
    favouriteIds,
    loading,
    isFavourite,
    addToFavourites,
    removeFromFavourites,
    toggleFavourite,
    isActionLoading,
    loadFavourites
  };
}

export default useFavourites;
