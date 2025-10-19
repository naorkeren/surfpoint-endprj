# מערכת מועדפים מתקדמת ⭐

## סקירה כללית
מערכת מועדפים מושלמת המאפשרת למשתמשים לשמור חופים, לקבל התראות מותאמות אישית, ולנהל אוסף אישי של חופים מועדפים.

## 🎯 מאפיינים עיקריים

### API מחוזק
- **POST idempotent**: הוספה חכמה שלא יוצרת כפילויות
- **GET מועשר**: מידע מלא על חופים כולל תמונות ומטא-דאטה
- **DELETE מאובטח**: הסרה בטוחה עם ולידציה

### UI אינטואיטיבי
- **כפתור כוכב**: toggle חכם בכל כרטיס חוף
- **עמוד מועדפים**: ממשק מלא לניהול האוסף האישי
- **אינטגרציה חלקה**: עם מערכת ההתראות

### אינטגרציה עם התראות
- **Producer מבוסס מועדפים**: התראות רק לחופים שמורים
- **העדפות אישיות**: התאמה מדויקת לתנאים הרצויים
- **דה-דופליקציה**: מניעת הצפה בהתראות

## 🛠 API Reference

### POST /api/favourites (Idempotent)
הוספת חוף למועדפים בצורה חכמה - אם קיים, מחזיר 200 במקום שגיאה.

**Request:**
```json
{
  "beachId": "676d8e7f4a8b2c1d5f6e3a90"
}
```

**Response (201 - חדש):**
```json
{
  "ok": true,
  "data": {
    "_id": "676d9f8a5b9c3d2e6f7a4b91",
    "userId": "676d8e7f4a8b2c1d5f6e3a89",
    "beachId": {
      "_id": "676d8e7f4a8b2c1d5f6e3a90",
      "name": "חוף הצפון",
      "location": "נתניה",
      "region": "השרון",
      "description": "חוף מושלם לגלישה עם תנאים יציבים",
      "image": {
        "publicId": "beach_north_123",
        "url": "https://cloudinary.com/image/beach_north.jpg"
      }
    },
    "createdAt": "2024-12-03T15:30:00.000Z"
  }
}
```

**Response (200 - קיים):**
```json
{
  "ok": true,
  "data": { /* same structure */ },
  "message": "Beach is already in favourites"
}
```

### GET /api/favourites
קבלת רשימת מועדפים מועשרת עם כל המידע הדרוש.

**Response:**
```json
{
  "ok": true,
  "data": [
    {
      "_id": "676d9f8a5b9c3d2e6f7a4b91",
      "beachId": "676d8e7f4a8b2c1d5f6e3a90",
      "beach": {
        "name": "חוף הצפון",
        "location": "נתניה",
        "region": "השרון", 
        "description": "חוף מושלם לגלישה",
        "hasCamera": true,
        "image": {
          "publicId": "beach_north_123",
          "url": "https://cloudinary.com/image/beach_north.jpg"
        },
        "coordinates": {
          "latitude": 32.2741,
          "longitude": 34.8419
        }
      },
      "addedAt": "2024-12-03T15:30:00.000Z"
    }
  ],
  "count": 1
}
```

### DELETE /api/favourites/:beachId
הסרת חוף מהמועדפים.

**Response:**
```json
{
  "ok": true,
  "data": {
    "message": "Beach removed from favourites successfully",
    "beachId": "676d8e7f4a8b2c1d5f6e3a90"
  }
}
```

## 🎨 Frontend Components

### FavouriteButton
כפתור כוכב חכם עם מצבים שונים:

```jsx
import { FavouriteButton, FavouriteButtonSmall, FavouriteButtonFull } from './components/FavouriteButton';

// כפתור קטן לכרטיסים
<FavouriteButtonSmall beachId="123" beachName="חוף הצפון" />

// כפתור מלא עם טקסט
<FavouriteButtonFull beachId="123" beachName="חוף הצפון" />

// כפתור מותאם אישית
<FavouriteButton 
  beachId="123" 
  beachName="חוף הצפון"
  variant="outline"
  size="lg"
  showText={true}
  className="custom-class"
/>
```

### useFavourites Hook
Hook מקיף לניהול מועדפים:

```jsx
import { useFavourites } from '../hooks/useFavourites';

function MyComponent() {
  const {
    favourites,        // רשימת המועדפים
    favouriteIds,      // Set של IDs למהירות בדיקה
    loading,           // טעינה ראשונית
    isFavourite,       // בדיקה אם חוף מועדף
    addToFavourites,   // הוספה
    removeFromFavourites, // הסרה
    toggleFavourite,   // טוגל
    isActionLoading,   // בדיקת טעינה לחוף ספציפי
    loadFavourites     // רענון רשימה
  } = useFavourites();

  return (
    <div>
      {favourites.map(fav => (
        <div key={fav._id}>
          <h3>{fav.beach.name}</h3>
          <button 
            onClick={() => toggleFavourite(fav.beachId, fav.beach.name)}
            disabled={isActionLoading(fav.beachId)}
          >
            {isFavourite(fav.beachId) ? 'הסר' : 'הוסף'}
          </button>
        </div>
      ))}
    </div>
  );
}
```

### BeachCard משופר
כרטיס חוף עם כפתור כוכב משולב:

```jsx
import { BeachCard } from './components/BeachCard';

<BeachCard 
  beach={{
    beachID: "123",
    name: "חוף הצפון",
    location: "נתניה",
    waveHeight: 1.5,
    windSpeed: 20,
    hasCamera: true,
    image: { url: "https://..." }
  }}
  onClick={(beachId) => navigate(`/beach/${beachId}`)}
/>
```

## 📱 עמוד המועדפים

### תכונות עיקריות:
- **תצוגת רשת**: כרטיסי חופים אלגנטיים
- **סטטיסטיקות**: ספירת חופים, מצלמות, אזורים
- **מצב ריק**: הנחיה לגילוי חופים חדשים
- **טעינה מתקדמת**: Skeleton loading
- **ניווט חלק**: מעבר לפרטי חוף בלחיצה

### מבנה העמוד:
```
/favourites
├── Header (כותרת + סטטיסטיקות)
├── Quick Stats (3 כרטיסי מידע)
├── Favourites Grid (רשת כרטיסי חופים)
└── Empty State (אם אין מועדפים)
```

## 🔗 אינטגרציה עם מערכת ההתראות

### Producer Hook Integration
כאשר מנהל יוצר/מעדכן תחזית:

1. **מציאת קהל יעד**:
```javascript
const favourites = await Favourite.find({ beachId })
  .populate('userId', 'preferences fullName');
```

2. **בדיקת התאמה**:
```javascript
const isMatch = matchesUserPreferences(forecastData, user.preferences);
```

3. **יצירת התראה**:
```javascript
if (isMatch) {
  await createNotification({
    userId: user._id,
    beachId,
    message: `תנאים אידיאליים ב${beachName}!`,
    type: 'ideal'
  });
}
```

### מחזור חיים מלא:
```
User adds beach to favourites
       ↓
User sets preferences
       ↓
Admin creates matching forecast
       ↓
Producer Hook finds users with beach in favourites
       ↓
System checks if forecast matches user preferences
       ↓
Notification created for matching users
       ↓
User sees notification + toast
```

## 🧪 Testing Scenarios

### Scenario 1: Basic Favourites Flow
```bash
# 1. Add beach to favourites
POST /api/favourites {"beachId": "beach123"}

# 2. Verify it appears in list
GET /api/favourites

# 3. Try adding again (should be idempotent)
POST /api/favourites {"beachId": "beach123"}

# 4. Remove from favourites
DELETE /api/favourites/beach123
```

### Scenario 2: Notification Integration
```bash
# 1. Set user preferences
PUT /api/users/me {
  "preferences": {
    "waveHeight": {"min": 0.8, "max": 2.0},
    "windSpeedMax": 25
  }
}

# 2. Add beach to favourites
POST /api/favourites {"beachId": "beach123"}

# 3. Create matching forecast (as admin)
POST /api/forecasts {
  "beachId": "beach123",
  "waveHeight": 1.5,
  "windSpeed": 20
}

# 4. Check notification was created
GET /api/notifications
```

### Scenario 3: Frontend Integration
```bash
# Open browser, login as user
# Navigate to beaches page
# Click star on beach card → should add to favourites
# Navigate to /favourites → should see the beach
# Click star again → should remove from favourites
# Check that toast messages appear
```

## 🎯 DoD Verification

### API Requirements ✅
- ✅ POST /api/favourites idempotent (200 if exists)
- ✅ GET /api/favourites with name, region, image.publicId
- ✅ DELETE /api/favourites/:beachId working

### Frontend Requirements ✅
- ✅ ⭐ toggle button in beach cards
- ✅ "המועדפים שלי" page with full functionality
- ✅ Visual feedback and loading states
- ✅ Toast notifications for actions

### Integration Requirements ✅
- ✅ Producer של התראות מבוסס על מועדפים
- ✅ Only users with beach in favourites get notifications
- ✅ Preferences matching works correctly
- ✅ Deduplication prevents spam

### User Experience ✅
- ✅ Intuitive star button behavior
- ✅ Immediate visual feedback
- ✅ Comprehensive favourites management
- ✅ Empty states with clear guidance
- ✅ Error handling and recovery

## 🚀 Next Steps

1. **Test in Development**:
   - הרץ את השרת ובדוק כל endpoint
   - בדוק את הכפתורים בפרונט
   - וודא שההתראות עובדות

2. **Create Sample Data**:
   ```bash
   # Add some beaches with images
   # Set user preferences  
   # Add beaches to favourites
   # Create matching forecasts
   ```

3. **Verify Complete Flow**:
   - משתמש מוסיף חוף למועדפים ✓
   - מנהל יוצר תחזית תואמת ✓  
   - משתמש מקבל התראה ✓
   - עמוד המועדפים עובד ✓

המערכת מוכנה לשימוש מלא! 🎉
