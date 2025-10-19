import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { toast } from 'sonner';

/**
 * Hook לניהול נתוני השוואת תחזיות
 */
export function useForecastComparison(beachId, defaultHours = ['3', '6']) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // טעינת נתוני השוואה
  const loadComparison = useCallback(async (hours = defaultHours) => {
    if (!beachId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await apiService.getCompareAdvanced(beachId, hours);

      if (response.ok) {
        setData(response.data);
        setLastUpdated(new Date());
      } else {
        throw new Error('API returned error');
      }
    } catch (err) {
      console.error('Failed to load forecast comparison:', err);
      setError('שגיאה בטעינת נתוני השוואה');
      toast.error('שגיאה בטעינת השוואת תחזיות');
    } finally {
      setLoading(false);
    }
  }, [beachId, defaultHours]);

  // רענון נתונים
  const refresh = useCallback(() => {
    loadComparison();
  }, [loadComparison]);

  // טעינה ראשונית
  useEffect(() => {
    if (beachId) {
      loadComparison();
    }
  }, [beachId, loadComparison]);

  // פונקציות עזר לעיבוד הנתונים
  const getComparisonForHour = useCallback((hour) => {
    if (!data?.comparisons) return null;
    return data.comparisons[`${hour}h`] || null;
  }, [data]);

  const getAvailableHours = useCallback(() => {
    if (!data?.comparisons) return [];
    return Object.keys(data.comparisons)
      .map(key => parseInt(key.replace('h', '')))
      .sort((a, b) => a - b);
  }, [data]);

  const getMissingHours = useCallback(() => {
    if (!data?.comparisons) return [];
    return Object.entries(data.comparisons)
      .filter(([_, comparison]) => comparison.missing)
      .map(([key, _]) => parseInt(key.replace('h', '')))
      .sort((a, b) => a - b);
  }, [data]);

  // חישוב סטטיסטיקות מעובדות
  const stats = useCallback(() => {
    if (!data) return null;

    const availableHours = getAvailableHours();
    const missingHours = getMissingHours();
    
    let maxIncrease = { metric: null, value: 0, hour: null };
    let maxDecrease = { metric: null, value: 0, hour: null };

    availableHours.forEach(hour => {
      const comparison = getComparisonForHour(hour);
      if (!comparison || comparison.missing) return;

      // בדיקת שינויים מקסימליים
      Object.entries(comparison.deltas).forEach(([metric, delta]) => {
        if (!delta) return;
        
        if (delta.value > maxIncrease.value) {
          maxIncrease = { metric, value: delta.value, hour };
        }
        
        if (delta.value < maxDecrease.value) {
          maxDecrease = { metric, value: Math.abs(delta.value), hour };
        }
      });
    });

    return {
      totalHours: data.meta.totalRequested,
      availableHours: availableHours.length,
      missingHours: missingHours.length,
      isPartial: data.partial,
      maxIncrease,
      maxDecrease,
      lastForecastDate: data.meta.latestForecastDate,
      nowRef: data.nowRef
    };
  }, [data, getAvailableHours, getMissingHours, getComparisonForHour]);

  // פונקציה לקבלת ההערכה הכללית
  const getOverallTrend = useCallback(() => {
    if (!data) return null;

    const availableHours = getAvailableHours();
    let trends = { improving: 0, worsening: 0, stable: 0 };

    availableHours.forEach(hour => {
      const comparison = getComparisonForHour(hour);
      if (!comparison || comparison.missing) return;

      // הערכה פשוטה: גלים יותר גבוהים = טוב, רוח יותר חזקה = רע
      const { waveHeight, windSpeed } = comparison.deltas;
      
      let score = 0;
      if (waveHeight) score += waveHeight.value > 0 ? 1 : waveHeight.value < 0 ? -1 : 0;
      if (windSpeed) score += windSpeed.value > 0 ? -0.5 : windSpeed.value < 0 ? 0.5 : 0;
      
      if (score > 0.2) trends.improving++;
      else if (score < -0.2) trends.worsening++;
      else trends.stable++;
    });

    const total = trends.improving + trends.worsening + trends.stable;
    if (total === 0) return null;

    return {
      trend: trends.improving > trends.worsening ? 'improving' : 
             trends.worsening > trends.improving ? 'worsening' : 'stable',
      confidence: Math.max(trends.improving, trends.worsening, trends.stable) / total,
      details: trends
    };
  }, [data, getAvailableHours, getComparisonForHour]);

  return {
    // נתונים
    data,
    loading,
    error,
    lastUpdated,
    
    // פעולות
    loadComparison,
    refresh,
    
    // עיבוד נתונים
    getComparisonForHour,
    getAvailableHours,
    getMissingHours,
    
    // אנליטיקה
    stats: stats(),
    overallTrend: getOverallTrend(),
    
    // מצבים
    hasData: !!data,
    isPartial: data?.partial || false,
    isEmpty: data && getAvailableHours().length === 0
  };
}

export default useForecastComparison;
