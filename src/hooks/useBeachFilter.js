import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiService } from '../services/api';
import { toast } from 'sonner';

/**
 * Hook לניהול סינון חופים עם URL persistence ו-pagination
 */
export function useBeachFilter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [beaches, setBeaches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    limit: 20,
    nextCursor: null,
    hasMore: false
  });
  const [meta, setMeta] = useState({
    totalCount: 0,
    returnedCount: 0
  });

  // קריאת פרמטרים מה-URL
  const selectedRegion = searchParams.get('region') || null;
  const currentLimit = parseInt(searchParams.get('limit') || '20');

  // עדכון URL עם פרמטר אזור
  const setSelectedRegion = useCallback((region) => {
    const newParams = new URLSearchParams(searchParams);
    
    if (region) {
      newParams.set('region', region);
    } else {
      newParams.delete('region');
    }
    
    // איפוס cursor כשמשנים אזור
    newParams.delete('cursor');
    
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  // טעינת חופים עם סינון
  const loadBeaches = useCallback(async (replace = true, cursor = null) => {
    try {
      setLoading(true);
      
      // בניית פרמטרים לשליחה ל-API
      const params = {
        limit: currentLimit
      };
      
      if (selectedRegion) {
        params.region = selectedRegion;
      }
      
      if (cursor) {
        params.cursor = cursor;
      }
      
      // שימוש ב-getBeaches עם פרמטרים במקום getBeachesWithLatest
      const response = await apiService.getBeaches(params);
      
      if (response.ok) {
        const data = response.data.data || response.data; // התשובה יכולה להיות { ok: true, data: {...} }
        const beachesArray = Array.isArray(data) ? data : data.beaches || [];
        
        setBeaches(prev => replace ? beachesArray : [...prev, ...beachesArray]);
        
        // עדכון pagination אם יש מידע על עמוד הבא
        setPagination({ 
          limit: currentLimit,
          nextCursor: data.nextCursor || null,
          hasMore: !!data.nextCursor
        });
        
        setMeta({
          totalCount: data.count || beachesArray.length,
          returnedCount: beachesArray.length
        });
      }
    } catch (error) {
      console.error('Failed to load beaches:', error);
      toast.error('שגיאה בטעינת החופים');
    } finally {
      setLoading(false);
    }
  }, [selectedRegion, currentLimit]);

  // טעינת עוד חופים (עמוד הבא)
  const loadMore = useCallback(async () => {
    if (pagination.nextCursor && !loading && pagination.hasMore) {
      await loadBeaches(false, pagination.nextCursor);
    }
  }, [pagination.nextCursor, pagination.hasMore, loading, loadBeaches]);

  // רענון מלא
  const refresh = useCallback(() => {
    loadBeaches(true);
  }, [loadBeaches]);

  // שינוי אזור
  const changeRegion = useCallback((region) => {
    setSelectedRegion(region);
  }, [setSelectedRegion]);

  // טעינה ראשונית ובכל שינוי של פרמטרי URL
  useEffect(() => {
    loadBeaches(true);
  }, [loadBeaches]);

  // פונקציה לקבלת URL עם פרמטרים נוכחיים
  const getCurrentUrl = useCallback(() => {
    return `${window.location.pathname}?${searchParams.toString()}`;
  }, [searchParams]);

  return {
    // נתונים
    beaches,
    loading,
    selectedRegion,
    meta,
    pagination,
    
    // פעולות
    changeRegion,
    loadMore,
    refresh,
    
    // מידע נוסף
    hasMore: pagination.hasMore,
    isFiltered: !!selectedRegion,
    getCurrentUrl,
    
    // סטטיסטיקות
    stats: {
      total: meta.totalCount,
      filtered: meta.returnedCount,
      showing: beaches.length
    }
  };
}

export default useBeachFilter;
