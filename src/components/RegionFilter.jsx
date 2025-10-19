import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { MapPin, X } from 'lucide-react';
import { Button } from './ui/button';

const REGIONS = [
  { value: 'צפון', label: 'צפון', description: 'חיפה, עכו, נהריה' },
  { value: 'מרכז', label: 'Central', description: 'Tel Aviv, Netanya, Herzliya' },
  { value: 'דרום', label: 'דרום', description: 'אשקלון, אשדוד, עזה' }
];

/**
 * קומפוננט סינון לפי אזור עם dropdown
 * @param {Object} props
 * @param {string} props.selectedRegion - האזור הנבחר כרגע
 * @param {Function} props.onRegionChange - פונקציה לטיפול בשינוי אזור
 * @param {boolean} props.loading - האם בטעינה
 * @param {number} props.totalCount - מספר כולל של חופים
 * @param {number} props.filteredCount - מספר חופים מסוננים
 */
export function RegionFilter({
  selectedRegion,
  onRegionChange,
  loading = false,
  totalCount = 0,
  filteredCount = 0
}) {
  const handleClearFilter = () => {
    onRegionChange(null);
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 bg-card border rounded-lg">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">סינון לפי אזור:</span>
      </div>
      
      <div className="flex items-center gap-2 flex-1">
        <Select
          value={selectedRegion || ''}
          onValueChange={(value) => onRegionChange(value || null)}
          disabled={loading}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="בחר אזור..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">כל האזורים</SelectItem>
            {REGIONS.map((region) => (
              <SelectItem key={region.value} value={region.value}>
                <div className="flex flex-col">
                  <span className="font-medium">{region.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {region.description}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        {selectedRegion && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearFilter}
            disabled={loading}
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3 w-3" />
            <span className="hidden sm:inline">נקה</span>
          </Button>
        )}
      </div>
      
      {/* סטטיסטיקות */}
      <div className="text-xs text-muted-foreground">
        {loading ? (
          <span>טוען...</span>
        ) : selectedRegion ? (
          <span>
            מציג {filteredCount} מתוך {totalCount} חופים
          </span>
        ) : (
          <span>
            {totalCount} חופים סה"כ
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * קומפוננט קטן לסינון בטופ בר
 */
export function RegionFilterCompact({
  selectedRegion,
  onRegionChange,
  loading = false
}) {
  return (
    <div className="flex items-center gap-2">
      <Select
        value={selectedRegion || ''}
        onValueChange={(value) => onRegionChange(value || null)}
        disabled={loading}
      >
        <SelectTrigger className="w-32">
          <SelectValue placeholder="אזור" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">הכל</SelectItem>
          {REGIONS.map((region) => (
            <SelectItem key={region.value} value={region.value}>
              {region.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      {selectedRegion && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRegionChange(null)}
          disabled={loading}
          className="h-8 w-8 p-0"
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}

export default RegionFilter;
