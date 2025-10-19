import React, { useState } from 'react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Skeleton } from './ui/skeleton';
import { MapPin, Navigation, AlertCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';

const RADIUS_OPTIONS = [
  { value: 2, label: '2 ק"מ' },
  { value: 5, label: '5 ק"מ' },
  { value: 10, label: '10 ק"מ' },
  { value: 25, label: '25 ק"מ' }
];

export default function NearbyBeaches() {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [radius, setRadius] = useState(5);
  const [nearbyBeaches, setNearbyBeaches] = useState([]);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  /**
   * קבלת מיקום מ-navigator.geolocation
   */
  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('הדפדפן לא תומך בשירותי מיקום'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          let message = 'שגיאה בקבלת מיקום';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'הרשאת מיקום נדחתה. אנא אפשר שירותי מיקום';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'המיקום לא זמין כעת';
              break;
            case error.TIMEOUT:
              message = 'תם הזמן לקבלת מיקום';
              break;
          }
          reject(new Error(message));
        },
        {
          timeout: 8000, // 8 שניות
          maximumAge: 5 * 60 * 1000, // 5 דקות
          enableHighAccuracy: true
        }
      );
    });
  };

  /**
   * עדכון מיקום בשרת
   */
  const updateServerLocation = async (location) => {
    try {
      await apiService.post('/users/me/location', {
        lat: location.lat,
        lng: location.lng,
        accuracy: location.accuracy
      });
    } catch (error) {
      console.warn('Failed to update location on server:', error);
      // לא נכשיל את התהליך אם עדכון השרת נכשל
    }
  };

  /**
   * קבלת חופים קרובים מהשרת
   */
  const fetchNearbyBeaches = async (location, radiusKm) => {
    try {
      const response = await apiService.get('/beaches/nearby', {
        params: {
          lat: location.lat,
          lng: location.lng,
          radius: radiusKm
        }
      });
      
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error?.message || 'שגיאה בחיפוש חופים קרובים');
    }
  };

  /**
   * התחלת תהליך חיפוש חופים קרובים
   */
  const handleFindNearbyBeaches = async () => {
    setLoading(true);
    setError(null);
    setIsVisible(true);

    try {
      // קבלת מיקום
      console.log('🔍 Getting current location...');
      const location = await getCurrentLocation();
      setUserLocation(location);
      
      console.log(`📍 Location acquired: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
      
      // עדכון מיקום בשרת (אסינכרוני)
      updateServerLocation(location);
      
      // חיפוש חופים קרובים
      console.log(`🏖️ Searching beaches within ${radius}km...`);
      const data = await fetchNearbyBeaches(location, radius);
      
      setNearbyBeaches(data.beaches || []);
      console.log(`✅ Found ${data.beaches?.length || 0} nearby beaches`);
      
    } catch (err) {
      console.error('Error finding nearby beaches:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * סגירת התצוגה
   */
  const handleClose = () => {
    setIsVisible(false);
    setNearbyBeaches([]);
    setError(null);
    setUserLocation(null);
  };

  /**
   * שינוי רדיוס וחיפוש מחדש
   */
  const handleRadiusChange = async (newRadius) => {
    setRadius(newRadius);
    
    if (userLocation && isVisible) {
      setLoading(true);
      setError(null);
      
      try {
        const data = await fetchNearbyBeaches(userLocation, newRadius);
        setNearbyBeaches(data.beaches || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  /**
   * מעבר לעמוד חוף
   */
  const handleBeachClick = (beachId) => {
    navigate(`/beach/${beachId}`);
  };

  if (!isVisible) {
    return (
      <Button 
        variant="outline" 
        onClick={handleFindNearbyBeaches}
        disabled={loading}
        className="flex items-center gap-2"
      >
        <Navigation className="h-4 w-4" />
        מצא חופים קרובים
      </Button>
    );
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-blue-600" />
            <span>חופים קרובים</span>
            {userLocation && (
              <Badge variant="outline" className="text-xs">
                רדיוס {radius} ק"מ
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Select value={radius.toString()} onValueChange={(value) => handleRadiusChange(parseInt(value))}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RADIUS_OPTIONS.map(option => (
                  <SelectItem key={option.value} value={option.value.toString()}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        {error && (
          <Alert className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex items-center space-x-4 p-3 border rounded-lg">
                <Skeleton className="h-12 w-12 rounded" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        ) : nearbyBeaches.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MapPin className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>לא נמצאו חופים ברדיוס {radius} ק"מ</p>
            <p className="text-sm mt-1">נסה להגדיל את הרדיוס</p>
          </div>
        ) : (
          <div className="space-y-2">
            {nearbyBeaches.map((beach) => (
              <div 
                key={beach._id}
                onClick={() => handleBeachClick(beach._id)}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium">{beach.name}</h4>
                    {beach.region && (
                      <p className="text-sm text-muted-foreground">{beach.region}</p>
                    )}
                  </div>
                </div>
                
                <div className="text-right">
                  <p className="text-sm font-medium">{beach.distanceKm} ק"מ</p>
                  <p className="text-xs text-muted-foreground">{beach.distanceMeters}מ</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
