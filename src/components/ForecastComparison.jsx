import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Waves, 
  Wind, 
  Thermometer,
  Clock,
  AlertTriangle,
  RefreshCw,
  Info
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import { apiService } from '../services/api';

/**
 * קומפוננט להצגת שינוי בערך עם חץ וצבע
 */
const DeltaIndicator = ({ delta, unit = '', precision = 1 }) => {
  if (!delta || delta.value === 0) {
    return (
      <div className="flex items-center gap-1 text-gray-500">
        <Minus className="h-3 w-3" />
        <span className="text-xs">ללא שינוי</span>
      </div>
    );
  }

  const isPositive = delta.value > 0;
  const colorClass = isPositive ? 'text-red-500' : 'text-green-500';
  const bgClass = isPositive ? 'bg-red-50' : 'bg-green-50';
  const Icon = isPositive ? TrendingUp : TrendingDown;

  return (
    <div className={`flex items-center gap-1 ${colorClass}`}>
      <Icon className="h-3 w-3" />
      <span className="text-xs font-medium">
        {Math.abs(delta.value).toFixed(precision)}{unit}
      </span>
      {delta.percentage !== 0 && (
        <span className={`text-xs px-1 py-0.5 rounded ${bgClass}`}>
          {Math.abs(delta.percentage)}%
        </span>
      )}
    </div>
  );
};

/**
 * קומפוננט להצגת השוואה יחידה (3h או 6h)
 */
const ComparisonCard = ({ comparison, icon: Icon, title, unit, precision = 1 }) => {
  if (comparison.missing) {
    return (
      <div className="p-3 border rounded-lg bg-gray-50">
        <div className="flex items-center gap-2 text-gray-500">
          <Icon className="h-4 w-4" />
          <span className="text-sm font-medium">{title}</span>
        </div>
        <div className="mt-2 flex items-center gap-1 text-gray-400">
          <AlertTriangle className="h-3 w-3" />
          <span className="text-xs">נתונים לא זמינים</span>
        </div>
      </div>
    );
  }

  const { current, reference, deltas, timeDiff } = comparison;
  const deltaKey = title.toLowerCase().includes('גל') ? 'waveHeight' 
                 : title.toLowerCase().includes('רוח') ? 'windSpeed' 
                 : 'temperature';
  const delta = deltas[deltaKey];

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="p-3 border rounded-lg hover:shadow-md transition-shadow cursor-help">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium">{title}</span>
              </div>
              <Badge variant="outline" className="text-xs">
                {timeDiff.actual}h
              </Badge>
            </div>
            
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">עכשיו:</span>
                <span className="font-medium">
                  {current[deltaKey]?.toFixed(precision) || 'N/A'}{unit}
                </span>
              </div>
              
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">לפני {comparison.hour}h:</span>
                <span className="font-medium">
                  {reference[deltaKey]?.toFixed(precision) || 'N/A'}{unit}
                </span>
              </div>
              
              <div className="pt-1 border-t">
                <DeltaIndicator delta={delta} unit={unit} precision={precision} />
              </div>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs space-y-1">
            <div>זמן ייחוס: {new Date(reference.date).toLocaleString('he-IL')}</div>
            <div>זמן נוכחי: {new Date(current.date).toLocaleString('he-IL')}</div>
            <div>הפרש בפועל: {timeDiff.actual} שעות</div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

/**
 * קומפוננט ראשי להשוואת תחזיות
 */
export default function ForecastComparison({ beachId, defaultHours = ['3', '6'] }) {
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedHours, setSelectedHours] = useState(defaultHours);

  const loadComparison = async () => {
    if (!beachId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiService.getCompareAdvanced(beachId, selectedHours);
      
      if (response.ok) {
        setComparisonData(response.data);
      } else {
        setError('שגיאה בטעינת נתוני השוואה');
      }
    } catch (err) {
      console.error('Failed to load comparison:', err);
      setError('שגיאה בחיבור לשרת');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComparison();
  }, [beachId, selectedHours]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <span>השוואת תחזיות</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="p-3 border rounded-lg">
                <Skeleton className="h-4 w-20 mb-2" />
                <Skeleton className="h-3 w-full mb-1" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <span>השוואת תחזיות</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <Button variant="outline" size="sm" onClick={loadComparison}>
              <RefreshCw className="h-4 w-4 mr-2" />
              נסה שוב
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!comparisonData) {
    return null;
  }

  const { comparisons, partial, meta, nowRef } = comparisonData;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <span>השוואת תחזיות</span>
            {partial && (
              <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">
                <Info className="h-3 w-3 mr-1" />
                חלקי
              </Badge>
            )}
          </div>
          
          <Button variant="ghost" size="sm" onClick={loadComparison}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardTitle>
        
        {meta.latestForecastDate && (
          <p className="text-xs text-gray-600">
            זמן ייחוס: {new Date(nowRef).toLocaleString('he-IL')}
          </p>
        )}
      </CardHeader>
      
      <CardContent>
        {/* בחירת שעות */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium">השוואה עבור:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[['3'], ['6'], ['3', '6'], ['1', '3', '6']].map((hours, index) => (
              <Button
                key={index}
                variant={JSON.stringify(selectedHours) === JSON.stringify(hours) ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedHours(hours)}
                className="text-xs"
              >
                {hours.join(', ')} שעות
              </Button>
            ))}
          </div>
        </div>

        {/* השוואות */}
        <div className="space-y-4">
          {selectedHours.map(hour => {
            const comparison = comparisons[`${hour}h`];
            if (!comparison) return null;

            return (
              <div key={hour}>
                <h4 className="text-sm font-medium mb-2 text-gray-700">
                  השוואה ל-{hour} שעות אחורה
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <ComparisonCard
                    comparison={comparison}
                    icon={Waves}
                    title="גובה גל"
                    unit="מ'"
                    precision={1}
                  />
                  
                  <ComparisonCard
                    comparison={comparison}
                    icon={Wind}
                    title="מהירות רוח"
                    unit=" קמ\"ש"
                    precision={0}
                  />
                  
                  <ComparisonCard
                    comparison={comparison}
                    icon={Thermometer}
                    title="טמפרטורה"
                    unit="°C"
                    precision={1}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* סטטיסטיקות */}
        {partial && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-800">
              <Info className="h-4 w-4" />
              <span className="text-sm font-medium">נתונים חלקיים</span>
            </div>
            <p className="text-xs text-yellow-700 mt-1">
              זמינים {meta.availableComparisons} מתוך {meta.totalRequested} השוואות.
              ייתכן שחסרים נתונים היסטוריים לחלק מהשעות המבוקשות.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
