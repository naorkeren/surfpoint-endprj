// ייבוא ספריות React וכלי עזר
import React from 'react';
// ייבוא רכיבי UI מ-shadcn/ui - כרטיסייה ותגיות
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
// ייבוא אייקונים מ-Lucide React - גלים, רוח, מצלמה, כוכב וכו'
import { Waves, Wind, Users, MapPin, Camera, Star, MessageSquare } from 'lucide-react';
// ייבוא כפתור מועדפים קטן
import { FavouriteButtonSmall } from './FavouriteButton';
// ייבוא קומפוננט דירוג כוכבים חדש
import BeachRating from './BeachRating';
// ייבוא פונקציה ליצירת URL תמונה מ-Cloudinary
import { cldImgMedium } from '@/lib/cloudinary';
// ייבוא תמונת ברירת מחדל לחופים
import beachCardImage from '../assets/beach-card.jpg';
// ייבוא פונקציה לעיצוב תאריכים (לפני כמה זמן)
import { formatDistanceToNow } from 'date-fns';
// ייבוא hooks לאימות וניווט
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

// רכיב כרטיסיית חוף - מציג מידע על חוף בודד ברשימת החופים
export const BeachCard = ({ beach, onClick }) => {
  // חילוץ מזהה החוף - מנסה מספר שדות שונים לתאימות עם פורמטים שונים
  const beachId = beach.beachID || beach.id || beach.Id || beach.ID;
  
  // קבלת מידע על המשתמש המחובר וניווט
  const { user } = useAuth();
  const navigate = useNavigate();
  

  // הגדרת צבעים לרמות עומס (נמוך, בינוני, גבוה)
  const crowdColors = {
    Low: "bg-emerald-500",    // ירוק - עומס נמוך
    Medium: "bg-yellow-500", // צהוב - עומס בינוני
    High: "bg-red-500"        // אדום - עומס גבוה
  };


  // פונקציה לקבלת מספר הדיווחים הפעילים מהנתונים האמיתיים של ה-API
  const getActiveReportsCount = () => {
    return beach.reportsCountLast12h || 0;
  };

  // פונקציה לטיפול בלחיצה על הכרטיסייה - מעבירה למשתמש את מזהה החוף
  const handleCardClick = () => {
    if (!user) {
      toast.error('Please sign in to view beach details');
      navigate('/signin');
      return;
    }
    
    if (onClick) {
      onClick(beachId);
    }
  };

  // חילוץ שם החוף והמיקום - מנסה מספר שדות שונים לתאימות
  const beachName = beach.name || beach.Name || 'חוף לא ידוע';
  const location = beach.region || beach.Region || '';
  
  // העדפת נתוני תחזית אחרונים מהמסד נתונים אם קיימים; אחרת חזרה לשדות ישנים
  const lf = beach.latestForecast ?? null;
  const waveHeight = (lf?.waveHeight ?? beach.waveHeight ?? beach.WaveHeight ?? null);
  const windSpeed  = (lf?.windSpeed  ?? beach.windSpeed  ?? beach.WindSpeed  ?? null);
  const updatedAt  = (lf?.forecastDate ?? beach.forecastDate ?? beach.lastUpdated ?? null);
  
  // פונקציה עזר לבדיקה אם ערך קיים (לא null ולא undefined)
  const has = (v) => v !== null && v !== undefined;
  const hasCamera = beach.hasCamera || false;
  
  // שימוש ב-Cloudinary עבור תמונות החופים - אם יש publicId יוצר URL מותאם
  const image = beach?.image?.publicId 
    ? cldImgMedium(beach.image.publicId) 
    : (beach.image?.url || beach.Image || beachCardImage);

  return (
    <Card className="group cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-2 border-border/50 bg-card overflow-hidden">
      {/* אזור התמונה - גובה קבוע עם overflow מוסתר */}
      <div className="relative h-40 sm:h-48 overflow-hidden" onClick={handleCardClick}>
        {/* תמונת החוף - עם אפקט זום ב-hover */}
        <img
          src={image}
          alt={`${beachName} - תמונת חוף`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy" // טעינה עצלה לשיפור ביצועים
        />
        
        {/* שכבת גרדיאנט על התמונה לשיפור קריאות הטקסט */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        
        {/* כפתור מועדפים - בפינה השמאלית העליונה */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10">
          <FavouriteButtonSmall 
            beachId={beachId}
            beachName={beachName}
            isFavourite={beach.isFavourite || beach.isStarred}
            userRating={beach.userRating || null}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30"
          />
        </div>
        
        {/* אינדיקטור מצלמה חיה - בפינה הימנית העליונה */}
        {hasCamera && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3">
            <Badge className="bg-blue-500 text-white border-0 text-xs flex items-center gap-1">
              <Camera className="w-3 h-3" />
              לייב
            </Badge>
          </div>
        )}
        
        {/* שם החוף והמיקום - בפינה השמאלית התחתונה */}
        <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3">
          <h3 className="font-semibold text-white text-sm sm:text-base drop-shadow-md">
            {beachName}
          </h3>
          {location && (
            <div className="flex items-center gap-1 text-white/80 text-xs">
              <MapPin className="w-3 h-3" />
              <span>{location}</span>
            </div>
          )}
        </div>
      </div>

      {/* תוכן הכרטיסייה - מידע נוסף על החוף */}
      <CardContent className="p-3 sm:p-4" onClick={handleCardClick}>
        <div className="space-y-2 sm:space-y-3">
          {/* תאריך עדכון אם זמין */}
          {updatedAt && (
            <p className="text-xs text-muted-foreground">
              Updated: {new Date(updatedAt).toLocaleString('en-US', { timeZone: 'UTC', hour12: false })}
            </p>
          )}
          
          {/* סטטיסטיקות החוף - גלים, רוח ודיווחים */}
          <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground mb-2">
            <div className="flex items-center gap-3 sm:gap-4">
              {/* גובה גלים */}
              {has(waveHeight) && (
                <div className="flex items-center gap-1">
                  <Waves className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>{waveHeight}m</span>
                </div>
              )}
              {/* מהירות רוח */}
              {has(windSpeed) && (
                <div className="flex items-center gap-1">
                  <Wind className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>{Math.round(windSpeed)} km/h</span>
                </div>
              )}
            </div>
            
            {/* מספר דיווחים פעילים */}
            {getActiveReportsCount() > 0 && (
              <div className="flex items-center gap-1">
                <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 text-blue-500" />
                <span>+{getActiveReportsCount()}</span>
              </div>
            )}
          </div>

          {/* דירוג כוכבים */}
          <div className="mb-2">
            <BeachRating beach={beach} size="sm" showCount={true} />
          </div>

          {/* דיווח אחרון אם קיים */}
          {beach.latestReport && (
            <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
              <div className="font-medium text-muted-foreground mb-1">
                Latest report:
              </div>
              <div className="text-foreground line-clamp-2">
                {beach.latestReport.text || beach.latestReport.reportText}
              </div>
              <div className="text-muted-foreground mt-1">
                {formatDistanceToNow(new Date(beach.latestReport.createdAt), {
                  addSuffix: true
                })}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default BeachCard;
