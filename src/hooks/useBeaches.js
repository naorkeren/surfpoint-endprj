// ייבוא React Query לניהול נתונים מהשרת
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// ייבוא שירותי API לקבלת נתוני חופים
import apiService, { getBeachDetails, getBeachByIdDetails } from '@/services/api';
// ייבוא hook להודעות toast
import { useToast } from '@/hooks/use-toast';





// Hook לקבלת רשימת כל החופים במערכת
// מקבלת: מחרוזת חיפוש (אופציונלי)
// מחזירה: אובייקט עם רשימת חופים, מצב טעינה ושגיאות
export const useBeaches = searchQuery => {
  return useQuery({
    // מפתח ייחודי לזיהוי השאילתה ב-cache
    queryKey: ['beaches', searchQuery],
    // פונקציה שמבצעת את הקריאה לשרת
    queryFn: async () => {
      // קריאה לשרת לקבלת נתוני החופים
      const raw = await getBeachDetails();
      
      // עיבוד הנתונים לפורמט שהכרטיסיות מבינות
      return raw.map(b => ({
        id: b.beachID,                    // מזהה החוף
        beachID: b.beachID,               // מזהה החוף (תאימות עם BeachRating)
        Name: b.name,                     // שם החוף
        name: b.name,                     // שם החוף (תאימות עם BeachCard)
        Location: b.region || 'Unknown Region', // מיקום החוף
        region: b.region,                 // מיקום החוף (תאימות עם BeachCard)
        image: b.image,                   // תמונת החוף
        WaveHeight: b.waveHeight || 0,     // גובה גלים
        WindSpeed: b.windSpeed || 0,      // מהירות רוח
        LastUpdated: b.forecastDate,      // תאריך עדכון אחרון
        forecastDate: b.forecastDate,     // תאריך תחזית
        hasCamera: b.hasCamera || false,  // האם יש מצלמה חיה
        reportsCountLast12h: b.reportsCountLast12h || 0, // מספר דיווחים ב-12 שעות האחרונות
        // נתוני דירוג
        averageRating: b.averageRating || 0,    // ממוצע דירוג
        totalRatings: b.totalRatings || 0,      // מספר דירוגים
        userRating: b.userRating || null,       // דירוג המשתמש (אם מחובר)
        // נתוני מועדפים - המרה מפורשת לבוליאן
        isStarred: Boolean(b.isStarred),        // האם המשתמש סימן ככוכב
        isFavourite: Boolean(b.isFavourite)     // האם המשתמש סימן כמועדף
      }));
    },
    // זמן cache - הנתונים נשארים תקפים למשך 5 דקות
    staleTime: 5 * 60 * 1000 // 5 minutes
  });
};  


// Hook לקבלת פרטי חוף ספציפי לפי מזהה
// מקבלת: מזהה החוף
// מחזירה: אובייקט עם פרטי החוף, מצב טעינה ושגיאות
export const useBeach = id => {
  return useQuery({
    // מפתח ייחודי לזיהוי השאילתה ב-cache
    queryKey: ['beach', id],
    // פונקציה שמבצעת את הקריאה לשרת
    queryFn: async () => {
      // קריאה לשרת לקבלת פרטי החוף הספציפי
      const response = await getBeachByIdDetails(id);
      const b = response.data || response; // התאמה לפורמט החדש של התגובה
      
      // עיבוד הנתונים לפורמט שהקומפוננטים מבינים
      return {
        id: b.beachID,                                    // מזהה החוף
        beachID: b.beachID,                               // מזהה החוף (תאימות עם BeachRating)
        Name: b.name,                                     // שם החוף
        name: b.name,                                     // שם החוף (תאימות עם BeachCard)
        Location: b.region || 'Unknown Region',           // מיקום החוף
        region: b.region,                                 // מיקום החוף (תאימות עם BeachCard)
        image: b.image,                                   // תמונת החוף
        hasCamera: b.hasCamera,                           // האם יש מצלמה חיה
        // נתוני תחזית אחרונה
        latestForecast: b.latestForecast,                 // תחזית אחרונה מהמסד נתונים
        // לתאימות לאחור עם הקוד הקיים
        WaveHeight: b.latestForecast?.waveHeight || null, // גובה גלים
        WindSpeed: b.latestForecast?.windSpeed || null,   // מהירות רוח
        Temperature: b.latestForecast?.temperature || null, // טמפרטורה
        LastUpdated: b.latestForecast?.forecastDate || null, // תאריך עדכון אחרון
        // נתונים חדשים
        upcomingForecasts: b.upcomingForecasts || [],     // תחזיות עתידיות
        liveCam: b.liveCam || null,                       // מידע על מצלמה חיה
        reportsCountLast12h: b.reportsCountLast12h || 0,  // מספר דיווחים ב-12 שעות האחרונות
        // נתוני דירוג
        averageRating: b.averageRating || 0,              // ממוצע דירוג
        totalRatings: b.totalRatings || 0,                 // מספר דירוגים
        userRating: b.userRating || null,                  // דירוג המשתמש (אם מחובר)
        // נתוני מועדפים - המרה מפורשת לבוליאן
        isStarred: Boolean(b.isStarred),                  // האם המשתמש סימן ככוכב
        isFavourite: Boolean(b.isFavourite)               // האם המשתמש סימן כמועדף
      };
    },
    // הפעלת השאילתה רק אם יש מזהה חוף
    enabled: !!id,
    // זמן cache - הנתונים נשארים תקפים למשך 2 דקות
    staleTime: 2 * 60 * 1000 // 2 minutes
  });
};

// Hook לקבלת תחזיות אמיתיות מ-Open-Meteo לחוף ספציפי
// מקבלת: מזהה חוף, תאריך התחלה, תאריך סיום, מגבלת כמות
// מחזירה: אובייקט עם תחזיות, מצב טעינה ושגיאות
export const useBeachForecasts = (beachId, from = null, to = null, limit = 50) => {
  return useQuery({
    // מפתח ייחודי לזיהוי השאילתה ב-cache
    queryKey: ['beach-forecasts', beachId, from, to, limit],
    // פונקציה שמבצעת את הקריאה לשרת
    queryFn: async () => {
      // קריאה לשרת לקבלת תחזיות החוף
      const response = await apiService.getBeachForecasts(beachId, from, to, limit);
      return response.data || response;
    },
    // הפעלת השאילתה רק אם יש מזהה חוף
    enabled: !!beachId,
    // זמן cache - הנתונים נשארים תקפים למשך דקה אחת (תחזיות מתעדכנות)
    staleTime: 1 * 60 * 1000, // 1 minute
    // רענון אוטומטי כל 5 דקות
    refetchInterval: 5 * 60 * 1000 // רענון כל 5 דקות
  });
};  
// Hook ליצירת חוף חדש (admin only)
// מקבלת: מידע על החוף החדש
// מחזירה: mutation object עם פונקציות ליצירה וטיפול בשגיאות
export const useCreateBeach = () => {
  // קבלת queryClient לעדכון cache
  const queryClient = useQueryClient();
  // קבלת hook להודעות toast
  const { toast } = useToast();
  
  return useMutation({
    // פונקציה שמבצעת את יצירת החוף
    mutationFn: apiService.createBeach,
    // פעולות לאחר הצלחה
    onSuccess: () => {
      // עדכון cache של רשימת החופים
      queryClient.invalidateQueries({
        queryKey: ['beaches']
      });
      // הצגת הודעת הצלחה
      toast({
        title: "Beach created",
        description: "Your beach has been added successfully."
      });
    },
    // טיפול בשגיאות
    onError: error => {
      toast({
        title: "Error creating beach",
        description: error.response?.data?.message || "Something went wrong.",
        variant: "destructive"
      });
    }
  });
};
// Hook לעדכון מידע על חוף ספציפי (admin only)
// מקבלת: מזהה חוף ומידע חדש על החוף
// מחזירה: mutation object עם פונקציות לעדכון וטיפול בשגיאות
export const useUpdateBeach = () => {
  // קבלת queryClient לעדכון cache
  const queryClient = useQueryClient();
  // קבלת hook להודעות toast
  const { toast } = useToast();
  
  return useMutation({
    // פונקציה שמבצעת את עדכון החוף
    mutationFn: ({
      id,    // מזהה החוף
      data   // הנתונים החדשים
    }) => apiService.updateBeach(id, data),
    // פעולות לאחר הצלחה
    onSuccess: (_, variables) => {
      // עדכון cache של רשימת החופים
      queryClient.invalidateQueries({
        queryKey: ['beaches']
      });
      // עדכון cache של החוף הספציפי
      queryClient.invalidateQueries({
        queryKey: ['beach', variables.id]
      });
      // הצגת הודעת הצלחה
      toast({
        title: "Beach updated",
        description: "Beach information has been updated successfully."
      });
    },
    // טיפול בשגיאות
    onError: error => {
      toast({
        title: "Error updating beach",
        description: error.response?.data?.message || "Something went wrong.",
        variant: "destructive"
      });
    }
  });
};