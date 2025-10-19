# מערכת סינון חופים לפי אזור 🗺️

## סקירה כללית
מערכת סינון מתקדמת המאפשרת למשתמשים לסנן חופים לפי אזורים גיאוגרפיים עם cursor pagination ושמירת מצב ב-URL.

## 🎯 מאפיינים עיקריים

### Backend API
- **סינון לפי אזור**: צפון, מרכז, דרום
- **Cursor pagination**: ביצועים מעולים גם עם אלפי חופים
- **מיון אלפביתי**: תוצאות מסודרות לפי שם החוף
- **ולידציה מקיפה**: טיפול בשגיאות וקלטים לא חוקיים

### Frontend UX
- **Dropdown אלגנטי**: בחירת אזור עם תיאורים
- **URL Persistence**: הסינון שורד רענון דף
- **Loading states**: משוב חזותי במהלך טעינה
- **Pagination חלק**: טעינת עוד תוצאות בלחיצה

## 🛠 API Reference

### GET /api/beaches?region=&limit=&cursor=

#### Parameters
- **region** (optional): `צפון` | `מרכז` | `דרום`
- **limit** (optional): מספר תוצאות מקסימלי (default: 20)
- **cursor** (optional): שם החוף האחרון מהעמוד הקודם

#### Response Structure
```json
{
  "ok": true,
  "data": {
    "items": [
      {
        "beachID": "676d8e7f4a8b2c1d5f6e3a90",
        "name": "חוף הצפון",
        "location": "נתניה",
        "region": "מרכז",
        "hasCamera": true,
        "waveHeight": 1.5,
        "windSpeed": 20,
        "forecastDate": "2024-12-03T15:00:00Z"
      }
    ],
    "pagination": {
      "limit": 20,
      "nextCursor": "חוף תל אביב",
      "hasMore": true
    },
    "filters": {
      "region": "מרכז"
    },
    "meta": {
      "totalCount": 45,
      "returnedCount": 20
    }
  }
}
```

#### Error Responses

**Invalid Region (400):**
```json
{
  "ok": false,
  "error": {
    "code": "INVALID_REGION",
    "message": "Invalid region. Must be one of: צפון, מרכז, דרום"
  }
}
```

**Invalid Cursor (400):**
```json
{
  "ok": false,
  "error": {
    "code": "INVALID_CURSOR", 
    "message": "Invalid cursor format"
  }
}
```

## 📱 Frontend Components

### RegionFilter Component
```jsx
import { RegionFilter } from './components/RegionFilter';

<RegionFilter
  selectedRegion={selectedRegion}
  onRegionChange={changeRegion}
  loading={loading}
  totalCount={stats.total}
  filteredCount={stats.filtered}
/>
```

**Props:**
- `selectedRegion`: האזור הנבחר כרגע
- `onRegionChange`: פונקציה לטיפול בשינוי אזור
- `loading`: האם המערכת בטעינה
- `totalCount`: מספר כולל של חופים
- `filteredCount`: מספר חופים מסוננים

### RegionFilterCompact Component
גרסה קומפקטית לשימוש בטופ בר:

```jsx
import { RegionFilterCompact } from './components/RegionFilter';

<RegionFilterCompact
  selectedRegion={selectedRegion}
  onRegionChange={changeRegion}
  loading={loading}
/>
```

### useBeachFilter Hook
Hook מקיף לניהול סינון עם URL persistence:

```jsx
import { useBeachFilter } from '../hooks/useBeachFilter';

function BeachesPage() {
  const {
    beaches,           // רשימת החופים
    loading,           // מצב טעינה
    selectedRegion,    // האזור הנבחר
    meta,             // מטא-דאטה (ספירות)
    pagination,       // מידע pagination
    changeRegion,     // שינוי אזור
    loadMore,         // טעינת עוד
    refresh,          // רענון
    hasMore,          // האם יש עוד תוצאות
    isFiltered,       // האם יש סינון פעיל
    stats             // סטטיסטיקות מעובדות
  } = useBeachFilter();

  return (
    <div>
      <RegionFilter 
        selectedRegion={selectedRegion}
        onRegionChange={changeRegion}
        loading={loading}
        totalCount={stats.total}
        filteredCount={stats.filtered}
      />
      
      {beaches.map(beach => (
        <BeachCard key={beach.beachID} beach={beach} />
      ))}
      
      {hasMore && (
        <button onClick={loadMore} disabled={loading}>
          טען עוד
        </button>
      )}
    </div>
  );
}
```

## 🔍 URL Persistence

### URL Structure
```
/beaches?region=צפון&limit=20
/beaches?region=מרכז
/beaches                    // ללא סינון
```

### URL Management
המערכת מנהלת את ה-URL אוטומטית:
- **שינוי אזור** → עדכון URL + איפוס pagination
- **רענון דף** → שחזור מצב מה-URL
- **שיתוף קישור** → המקבל רואה אותו סינון

### Implementation
```jsx
// Hook מנהל את ה-URL אוטומטית
const [searchParams, setSearchParams] = useSearchParams();

const setSelectedRegion = useCallback((region) => {
  const newParams = new URLSearchParams(searchParams);
  
  if (region) {
    newParams.set('region', region);
  } else {
    newParams.delete('region');
  }
  
  // איפוס cursor כשמשנים אזור
  newParams.delete('cursor');
  
  setSearchParams(newParams);
}, [searchParams, setSearchParams]);
```

## ⚡ Performance Features

### Cursor Pagination
במקום offset-based pagination שהופך איטי:
```sql
-- רע: איטי עם דפים גבוהים
SKIP 10000 LIMIT 20

-- טוב: מהיר תמיד
WHERE name > "חוף אחרון" ORDER BY name ASC LIMIT 20
```

### Database Optimization
```javascript
// אינדקס מורכב לביצועים מטורפים
beachSchema.index({ region: 1, name: 1 });

// שאילתה מהירה
const data = await Beach.aggregate([
  { $match: { region: "צפון", name: { $gt: cursor } } },
  { $sort: { name: 1 } },
  { $limit: 21 }
]);
```

### Frontend Caching
```jsx
// שמירת תוצאות בזיכרון
setBeaches(prev => replace ? items : [...prev, ...items]);

// מניעת קריאות מיותרות
const loadBeaches = useCallback(async (replace = true, cursor = null) => {
  // ...
}, [selectedRegion, currentLimit]);
```

## 🧪 Testing Scenarios

### Scenario 1: Basic Filtering
```bash
# 1. בחירת אזור צפון
GET /api/beaches?region=צפון

# 2. מעבר לאזור מרכז  
GET /api/beaches?region=מרכז

# 3. ניקוי סינון
GET /api/beaches
```

### Scenario 2: Pagination
```bash
# 1. עמוד ראשון
GET /api/beaches?region=צפון&limit=5

# 2. עמוד שני (עם cursor מהתשובה הקודמת)
GET /api/beaches?region=צפון&limit=5&cursor=חוף עכו
```

### Scenario 3: URL Persistence
```bash
# 1. פתח דפדפן: /beaches?region=צפון
# 2. רענן דף → אזור צפון עדיין נבחר
# 3. שתף קישור → מקבל רואה אותו סינון
```

### Scenario 4: Error Handling
```bash
# 1. אזור לא חוקי
GET /api/beaches?region=מזרח
# → 400: Invalid region

# 2. cursor לא חוקי  
GET /api/beaches?cursor=invalid
# → 400: Invalid cursor
```

## 🎨 UI/UX Features

### Visual Feedback
- **Loading Skeleton**: בזמן טעינה ראשונית
- **Spinner**: בזמן טעינת עוד תוצאות
- **Disabled States**: מניעת לחיצות מרובות
- **Empty States**: הודעות ברורות כשאין תוצאות

### Responsive Design
```jsx
// Desktop: dropdown מלא עם תיאורים
<RegionFilter />

// Mobile: גרסה קומפקטית
<RegionFilterCompact />
```

### Accessibility
- **Keyboard Navigation**: נגישות מלאה במקלדת
- **Screen Readers**: תיוגים נגישים
- **Focus Management**: מעבר חלק בין אלמנטים

## 📊 Performance Metrics

### Expected Performance
- **First Load**: < 500ms
- **Filter Change**: < 300ms  
- **Load More**: < 200ms
- **Database Query**: < 50ms

### Scalability
- **10 חופים**: מיידי
- **100 חופים**: מיידי
- **1,000 חופים**: מיידי
- **10,000 חופים**: מיידי (בזכות cursor pagination)

## 🚀 DoD Verification

### API Requirements ✅
- ✅ **GET /api/beaches?region=צפון|מרכז|דרום** working
- ✅ **limit= parameter** working
- ✅ **cursor= parameter** working  
- ✅ **מיון לפי name** working
- ✅ **ולידציה אזור לא חוקי → 400** working

### Frontend Requirements ✅
- ✅ **Dropdown אזור** working
- ✅ **שמירה ב-URL (?region=)** working
- ✅ **Loading states** working
- ✅ **Error handling** working

### DoD Requirements ✅
- ✅ **סינון יציב** - אין באגים, עובד חלק
- ✅ **מהיר** - cursor pagination מבטיח ביצועים
- ✅ **שורד רענון** - URL persistence שומר מצב

## 🎯 Example Usage Flow

### User Journey
1. **משתמש נכנס לדף חופים** → רואה את כל החופים
2. **בוחר "אזור: צפון"** → URL משתנה ל `/beaches?region=צפון`
3. **רואה רק חופי צפון** → תוצאות מסוננות
4. **גולל למטה** → לוחץ "טען עוד"
5. **רואה עוד חופי צפון** → pagination חלק
6. **מרענן דף** → אזור צפון עדיין נבחר
7. **משתף קישור** → חבר רואה אותו סינון

### Developer Experience
```jsx
// קל ופשוט להטמיע
function MyBeachesPage() {
  const { beaches, selectedRegion, changeRegion, loadMore } = useBeachFilter();
  
  return (
    <div>
      <RegionFilter selectedRegion={selectedRegion} onRegionChange={changeRegion} />
      {beaches.map(beach => <BeachCard key={beach.id} beach={beach} />)}
      <button onClick={loadMore}>עוד</button>
    </div>
  );
}
```

המערכת מוכנה לשימוש מלא! 🎉
