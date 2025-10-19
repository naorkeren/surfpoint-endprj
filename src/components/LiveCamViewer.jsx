import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { 
  Camera, 
  AlertTriangle, 
  RefreshCw, 
  ExternalLink,
  Play,
  Pause,
  Volume2,
  VolumeX
} from 'lucide-react';
import { apiService } from '../services/api';

/**
 * קומפוננט להצגת מצלמה חיה עם iframe
 */
const LiveCamIframe = ({ streamUrl, title, provider, className = '' }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setIsLoaded(true);
    setHasError(false);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoaded(true);
  };

  if (hasError) {
    return (
      <div className={`aspect-[16/9] rounded-2xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center ${className}`}>
        <div className="text-center p-4">
          <AlertTriangle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-600">שגיאה בטעינת המצלמה</p>
          <p className="text-xs text-gray-500 mt-1">נסה לרענן את הדף</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative aspect-[16/9] rounded-2xl overflow-hidden bg-black ${className}`}>
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <div className="text-center">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Loading camera...</p>
          </div>
        </div>
      )}
      
      <iframe
        src={streamUrl}
        title={title || 'Live Camera'}
        className="w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        onLoad={handleLoad}
        onError={handleError}
        loading="lazy"
      />
      
      {/* Provider badge */}
      {provider && (
        <div className="absolute top-3 left-3">
          <Badge variant="secondary" className="bg-black/50 text-white border-0 backdrop-blur-sm">
            {provider === 'youtube' ? 'YouTube' : provider}
          </Badge>
        </div>
      )}
      
      {/* External link */}
      <div className="absolute top-3 right-3">
        <Button
          variant="ghost"
          size="sm"
          className="bg-black/50 text-white hover:bg-black/70 backdrop-blur-sm"
          onClick={() => window.open(streamUrl, '_blank')}
        >
          <ExternalLink className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

/**
 * Badge עבור חוף ללא מצלמה
 */
const NoCameraBadge = ({ className = '' }) => (
  <div className={`aspect-[16/9] rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-dashed border-gray-200 flex items-center justify-center ${className}`}>
    <div className="text-center p-6">
      <Camera className="h-12 w-12 text-gray-300 mx-auto mb-3" />
      <Badge variant="outline" className="text-gray-600 border-gray-300">
        אין מצלמה זמינה
      </Badge>
      <p className="text-xs text-gray-500 mt-2">
        מצלמה לייב עדיין לא הוגדרה לחוף זה
      </p>
    </div>
  </div>
);

/**
 * Skeleton loader למצלמה
 */
const LiveCamSkeleton = ({ className = '' }) => (
  <div className={`aspect-[16/9] rounded-2xl overflow-hidden ${className}`}>
    <Skeleton className="w-full h-full" />
  </div>
);

/**
 * קומפוננט ראשי להצגת מצלמות חיות
 */
export default function LiveCamViewer({ beachId, className = '' }) {
  const [liveCams, setLiveCams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLiveCams = async () => {
    if (!beachId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await apiService.getLiveCams(beachId);

      if (response.ok) {
        setLiveCams(response.data);
      } else {
        setError('שגיאה בטעינת נתוני המצלמה');
      }
    } catch (err) {
      console.error('Failed to load live cams:', err);
      setError('שגיאה בחיבור לשרת');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLiveCams();
  }, [beachId]);

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            <span>מצלמה חיה</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LiveCamSkeleton />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            <span>מצלמה חיה</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="aspect-[16/9] rounded-2xl bg-red-50 border-2 border-red-200 flex items-center justify-center">
            <div className="text-center p-4">
              <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
              <p className="text-sm text-red-600 mb-2">{error}</p>
              <Button variant="outline" size="sm" onClick={loadLiveCams}>
                <RefreshCw className="h-4 w-4 mr-2" />
                נסה שוב
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeCam = liveCams.find(cam => cam.isActive);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            <span>מצלמה חיה</span>
            {activeCam && (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                פעיל
              </Badge>
            )}
          </div>
          
          {activeCam && (
            <Button variant="ghost" size="sm" onClick={loadLiveCams}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}
        </CardTitle>
        
        {activeCam?.title && (
          <p className="text-sm text-gray-600">{activeCam.title}</p>
        )}
      </CardHeader>
      
      <CardContent>
        {activeCam ? (
          <div className="space-y-3">
            <LiveCamIframe
              streamUrl={activeCam.streamUrl}
              title={activeCam.title}
              provider={activeCam.provider}
            />
            
            {activeCam.description && (
              <p className="text-xs text-gray-600 leading-relaxed">
                {activeCam.description}
              </p>
            )}
          </div>
        ) : (
          <NoCameraBadge />
        )}
      </CardContent>
    </Card>
  );
}

/**
 * קומפוננט קומפקטי למצלמה (לשימוש בכרטיסים)
 */
export function LiveCamCompact({ beachId, className = '' }) {
  const [activeCam, setActiveCam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!beachId) return;

    const loadCam = async () => {
      try {
        const response = await apiService.getLiveCams(beachId);
        
        if (response.ok) {
          const active = response.data.find(cam => cam.isActive);
          setActiveCam(active || null);
        }
      } catch (error) {
        console.error('Failed to load compact live cam:', error);
      } finally {
        setLoading(false);
      }
    };

    loadCam();
  }, [beachId]);

  if (loading) {
    return <Skeleton className={`h-6 w-20 ${className}`} />;
  }

  return activeCam ? (
    <Badge variant="secondary" className={`bg-green-100 text-green-800 ${className}`}>
      <Camera className="h-3 w-3 mr-1" />
      לייב
    </Badge>
  ) : (
    <Badge variant="outline" className={`text-gray-500 ${className}`}>
      אין מצלמה
    </Badge>
  );
}

export { LiveCamIframe, NoCameraBadge, LiveCamSkeleton };
