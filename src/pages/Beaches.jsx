import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useBeachFilter } from '../hooks/useBeachFilter';
import { BeachCard } from '../components/BeachCard.jsx';
import { RegionFilter } from '../components/RegionFilter';
import NearbyBeaches from '../components/NearbyBeaches';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Waves, 
  MapPin, 
  RefreshCw, 
  Plus,
  AlertCircle
} from 'lucide-react';

const BeachSkeleton = () => (
  <Card>
    <div className="h-40 sm:h-48 bg-gray-200 animate-pulse" />
    <CardContent className="p-4">
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex justify-between pt-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function Beaches() {
  const navigate = useNavigate();
  const {
    beaches,
    loading,
    selectedRegion,
    meta,
    pagination,
    changeRegion,
    loadMore,
    refresh,
    hasMore,
    isFiltered,
    stats
  } = useBeachFilter();

  const handleBeachClick = (beachId) => {
    navigate(`/beach/${beachId}`);
  };

  const handleRefresh = () => {
    refresh();
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Waves className="h-6 w-6 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold">חופי גלישה</h1>
                <p className="text-sm text-muted-foreground font-normal">
                  גלה את החופים הטובים ביותר לגלישה בישראל
                </p>
              </div>
            </div>
            
            <Button 
              variant="outline" 
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              רענן
            </Button>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Filter */}
      <div className="mb-8">
        <RegionFilter
          selectedRegion={selectedRegion}
          onRegionChange={changeRegion}
          loading={loading}
          totalCount={stats.total}
          filteredCount={stats.filtered}
        />
      </div>

      {/* Nearby Beaches */}
      <div className="mb-8">
        <NearbyBeaches />
      </div>

      {/* Content */}
      {loading && beaches.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }, (_, i) => (
            <BeachSkeleton key={i} />
          ))}
        </div>
      ) : beaches.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                <MapPin className="h-8 w-8 text-gray-400" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  {isFiltered ? 'לא נמצאו חופים באזור זה' : 'לא נמצאו חופים'}
                </h3>
                <p className="text-gray-600 max-w-md">
                  {isFiltered 
                    ? `אין חופים רשומים באזור "${selectedRegion}". נסה לבחור אזור אחר או לנקות את הסינון.`
                    : 'עדיין לא הוספו חופים למערכת. בקרוב יהיו זמינים חופים רבים.'
                  }
                </p>
              </div>
              
              {isFiltered && (
                <Button 
                  onClick={() => changeRegion(null)}
                  className="flex items-center gap-2 mt-4"
                >
                  הצג את כל החופים
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Results summary */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              {isFiltered ? (
                <span>
                  מציג {stats.showing} חופים באזור "{selectedRegion}"
                </span>
              ) : (
                <span>
                  מציג {stats.showing} מתוך {stats.total} חופים
                </span>
              )}
            </div>
            
            {hasMore && (
              <div className="text-xs text-muted-foreground">
                עוד {stats.total - stats.showing} חופים זמינים
              </div>
            )}
          </div>

          {/* Beaches grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {beaches.map((beach) => (
              <BeachCard
                key={beach.beachID || beach._id}
                beach={beach}
                onClick={handleBeachClick}
              />
            ))}
          </div>
          
          {/* Load more */}
          {hasMore && (
            <div className="text-center mt-8">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={loading}
                className="flex items-center gap-2"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {loading ? 'טוען...' : 'טען עוד חופים'}
              </Button>
            </div>
          )}
          
          {/* End message */}
          {!hasMore && beaches.length > 5 && (
            <Alert className="mt-8">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                הצגת כל החופים{isFiltered ? ` באזור "${selectedRegion}"` : ''}. 
                {isFiltered && (
                  <Button 
                    variant="link" 
                    size="sm" 
                    onClick={() => changeRegion(null)}
                    className="p-0 h-auto ml-2"
                  >
                    הצג חופים מכל האזורים
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}
        </>
      )}
    </div>
  );
}
