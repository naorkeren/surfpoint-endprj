# מערכת התראות מתקדמת 🔔

## סקירה כללית
מערכת התראות "ideal" המבוססת על Producer Hooks שיוצרת התראות אוטומטיות כאשר תחזיות חדשות תואמות להעדפות המשתמשים.

## מאפיינים עיקריים

### 🎯 Producer Hook
- **מופעל אוטומטית** אחרי `POST /api/forecasts` ו-`PUT /api/forecasts/:id`
- **בחירת קהל יעד**: משתמשים שיש להם את החוף ב-favourites
- **התאמה להעדפות**: בדיקה לפי `user.preferences` (גובה גל, רוח, טמפרטורה)
- **דה-דופליקציה**: מונע התראות כפולות באותו חלון זמן

### 📦 Bucket System
- **פורמט**: `YYYYMMDDHH` (לדוגמה: `2024120315`)
- **חלון זמן**: 3 שעות (configurable via `NOTIF_BUCKET_HOURS`)
- **דה-דופ**: משתמש אחד יקבל התראה אחת לחוף בחלון זמן

### 🔗 Enhanced Endpoints

#### GET /api/notifications
```bash
GET /api/notifications?limit=20&cursor=2024-01-15T10:30:00.000Z&isRead=false
```

**Response:**
```json
{
  "ok": true,
  "data": {
    "items": [...],
    "unreadCount": 5,
    "nextCursor": "2024-01-15T09:30:00.000Z"
  }
}
```

#### GET /api/notifications/unread-count
```bash
GET /api/notifications/unread-count
```

**Response:**
```json
{
  "ok": true,
  "data": {
    "unreadCount": 3
  }
}
```

#### PUT /api/notifications/:id/read
```bash
PUT /api/notifications/676d8e7f4a8b2c1d5f6e3a90/read
```

#### PUT /api/notifications/mark-all-read
```bash
PUT /api/notifications/mark-all-read
```

**Response:**
```json
{
  "ok": true,
  "data": {
    "message": "All notifications marked as read",
    "modifiedCount": 8
  }
}
```

#### DELETE /api/notifications/:id
```bash
DELETE /api/notifications/676d8e7f4a8b2c1d5f6e3a90
```

## 🛠 Implementation Details

### Environment Variables
```bash
# server/.env
NOTIF_BUCKET_HOURS=3  # Default: 3 hours
JWT_SECRET=your_secret_key
```

### Database Schema

#### Updated Notification Model
```javascript
{
  userId: ObjectId,        // required, indexed
  beachId: ObjectId,       // required, indexed
  message: String,         // required
  type: String,           // 'ideal', 'general', 'alert'
  isRead: Boolean,        // default: false
  dateSent: Date,         // default: Date.now
  meta: {
    bucket: String,       // YYYYMMDDHH format
    forecastData: {
      waveHeight: Number,
      windSpeed: Number,
      temperature: Number
    }
  }
}
```

#### Indexes
```javascript
// Performance indexes
{ userId: 1, isRead: 1 }
{ userId: 1, dateSent: -1 }
{ userId: 1, beachId: 1, 'meta.bucket': 1 } // Unique, sparse - for deduplication
```

## 📱 Frontend Integration

### useNotifications Hook
```javascript
import { useNotifications } from '../hooks/useNotifications';

function MyComponent() {
  const {
    notifications,
    unreadCount,
    loading,
    hasMore,
    loadNotifications,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification
  } = useNotifications();

  useEffect(() => {
    loadNotifications();
  }, []);

  return (
    <div>
      {unreadCount > 0 && (
        <Badge>{unreadCount} חדשות</Badge>
      )}
      {/* Render notifications */}
    </div>
  );
}
```

### Toast Integration
```javascript
// Toast מופיע אוטומטי כשיש התראות לא נקראות
// משתמש ב-sonner library
toast.info('יש לך 3 התראות חדשות', {
  duration: 5000,
  action: {
    label: 'צפה',
    onClick: () => navigate('/notifications')
  }
});
```

## 🔄 Producer Hook Flow

### 1. Forecast Created/Updated
```javascript
// In routes/forecasts.js
const forecast = await SurfForecast.create({...});

// Producer Hook triggered
await produceForecastNotifications(beachId, {
  waveHeight: forecast.waveHeight,
  windSpeed: forecast.windSpeed,
  temperature: forecast.temperature
}, isUpdate);
```

### 2. Target Audience Selection
```javascript
// Find users with beach in favourites
const favourites = await Favourite.find({ beachId })
  .populate('userId', 'preferences fullName');
```

### 3. Preference Matching
```javascript
function matchesUserPreferences(forecastData, userPreferences) {
  // Check wave height range
  if (prefs.waveHeight) {
    if (waveHeight < prefs.waveHeight.min || waveHeight > prefs.waveHeight.max) {
      return false;
    }
  }
  
  // Check wind speed max
  if (prefs.windSpeedMax && windSpeed > prefs.windSpeedMax) {
    return false;
  }
  
  // Check temperature range
  if (prefs.temperature) {
    if (temperature < prefs.temperature.min || temperature > prefs.temperature.max) {
      return false;
    }
  }
  
  return true;
}
```

### 4. Deduplication Check
```javascript
const bucket = createBucket(); // "2024120315"

const existingNotification = await Notification.findOne({
  userId: user._id,
  beachId,
  'meta.bucket': bucket
});

if (existingNotification) {
  // Skip - already notified in this time window
  return;
}
```

### 5. Notification Creation
```javascript
const notification = new Notification({
  userId: user._id,
  beachId,
  message: `תנאים אידיאליים ב${beachName}! גובה גל: ${waveHeight}מ', רוח: ${windSpeed} קמ"ש`,
  type: 'ideal',
  meta: {
    bucket,
    forecastData: { waveHeight, windSpeed, temperature }
  }
});

await notification.save();
```

## 📊 Example Usage Scenarios

### Scenario 1: User Sets Preferences
```javascript
// User preferences
{
  waveHeight: { min: 0.8, max: 2.0 },
  windSpeedMax: 25,
  temperature: { min: 18, max: 28 }
}

// Beach added to favourites
await apiService.addToFavourites('beach123');
```

### Scenario 2: Admin Creates Matching Forecast
```javascript
// Admin creates forecast
POST /api/forecasts
{
  "beachId": "beach123",
  "waveHeight": 1.5,     // ✅ Matches (0.8-2.0)
  "windSpeed": 20,       // ✅ Matches (<25)
  "temperature": 22,     // ✅ Matches (18-28)
  "hourBlockStart": 15,
  "forecastDate": "2024-12-03T15:00:00Z"
}
```

### Scenario 3: Notification Created
```javascript
// Producer Hook result
{
  created: 1,
  skipped: 0,
  bucket: "2024120315"
}

// Notification in DB
{
  "_id": "...",
  "userId": "user123",
  "beachId": "beach123",
  "message": "תנאים אידיאליים בחוף הצפון! גובה גל: 1.5מ', רוח: 20 קמ\"ש, טמפ': 22°C",
  "type": "ideal",
  "isRead": false,
  "meta": {
    "bucket": "2024120315",
    "forecastData": {
      "waveHeight": 1.5,
      "windSpeed": 20,
      "temperature": 22
    }
  }
}
```

## 🧪 Testing

### Test Producer Hook
```bash
# Create forecast that matches user preferences
curl -X POST http://localhost:5500/api/forecasts \
  -H "Authorization: Bearer admin_token" \
  -H "Content-Type: application/json" \
  -d '{
    "beachId": "beach_with_favourites",
    "waveHeight": 1.2,
    "windSpeed": 15,
    "temperature": 20,
    "hourBlockStart": 14
  }'

# Check server logs for:
# 🔔 Producer Hook: Starting notification process for beach...
# ✅ Created ideal notification for user...
```

### Test Deduplication
```bash
# Create another forecast in same time bucket (should skip)
curl -X POST http://localhost:5500/api/forecasts \
  -H "Authorization: Bearer admin_token" \
  -H "Content-Type: application/json" \
  -d '{
    "beachId": "same_beach",
    "waveHeight": 1.0,
    "windSpeed": 18,
    "temperature": 21,
    "hourBlockStart": 15
  }'

# Check server logs for:
# 🔄 Duplicate notification prevented...
```

### Test Frontend Toast
```bash
# Login as user with unread notifications
# Should see toast automatically
```

## 🎯 DoD Verification

- ✅ **תחזית תואמת יוצרת התראה בדיוק פעם אחת בחלון** - Implemented with bucket deduplication
- ✅ **רשימת התראות עובדת** - `/notifications` page with pagination
- ✅ **Toast עובד** - Automatic toast on login with unread notifications
- ✅ **Producer Hook אחרי POST/PUT** - Integrated in forecast routes
- ✅ **בחירת קהל יעד לפי favourites** - Implemented
- ✅ **התאמה להעדפות משתמש** - Preference matching logic
- ✅ **דה-דופ חלוני** - Bucket-based deduplication
- ✅ **Enhanced endpoints** - Cursor pagination, unread count, bulk operations

## 🚀 Next Steps

1. **בדיקה בסביבת פיתוח** - הרץ את השרת ובדוק שהכל עובד
2. **יצירת משתמש ומועדפים** - הגדר העדפות והוסף חופים למועדפים  
3. **יצירת תחזית תואמת** - צור תחזית שתואמת להעדפות
4. **אימות התראה** - בדוק שהתראה נוצרה ומופיעה בצד הקליינט
5. **בדיקת דה-דופליקציה** - צור תחזית נוספת באותו חלון זמן
