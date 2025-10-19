# מערכת השוואות תחזיות מתקדמת 📊

## סקירה כללית
מערכת השוואה חכמה המאפשרת לראות שינויים בתחזיות גלישה לאורך זמן עם חישובי דלתא מדויקים וויזואליזציה אינטואיטיבית.

## 🎯 מאפיינים עיקריים

### Backend Analysis
- **חישוב nowRef מדויק**: זמן ייחוס מהתחזית האחרונה
- **מציאת רשומה קרובה**: למטרת השוואה מדויקת
- **חישובי דלתא**: ערך, כיוון ואחוזי שינוי
- **טיפול במצב חלקי**: partial:true כשחסרים נתונים

### Frontend UX
- **ויזואליזציה חכמה**: ▲/▼ עם צבעים אדום/ירוק
- **Tooltips מידעיים**: זמני ייחוס וחישובים
- **UI מהיר**: loading states ו-error handling
- **בחירה גמישה**: מספר אפשרויות של שעות השוואה

## 🛠 API Reference

### GET /api/forecasts/compare?beachId=&hours=3,6

#### Parameters
- **beachId** (required): מזהה החוף לההשוואה
- **hours** (required): רשימת שעות מופרדות בפסיק (e.g., "3,6" or "1,3,6,12")

#### Response Structure
```json
{
  "ok": true,
  "data": {
    "beachId": "676d8e7f4a8b2c1d5f6e3a90",
    "beachName": "חוף הצפון",
    "nowRef": "2024-12-03T15:00:00Z",
    "partial": false,
    "comparisons": {
      "3h": {
        "hour": 3,
        "reference": {
          "date": "2024-12-03T12:00:00Z",
          "waveHeight": 1.5,
          "windSpeed": 20,
          "temperature": 22
        },
        "current": {
          "date": "2024-12-03T15:00:00Z",
          "waveHeight": 2.0,
          "windSpeed": 25,
          "temperature": 24
        },
        "deltas": {
          "waveHeight": {
            "value": 0.5,
            "direction": "up",
            "percentage": 33
          },
          "windSpeed": {
            "value": 5,
            "direction": "up",
            "percentage": 25
          },
          "temperature": {
            "value": 2,
            "direction": "up",
            "percentage": 9
          }
        },
        "timeDiff": {
          "requested": 3,
          "actual": 3.0
        }
      },
      "6h": {
        "hour": 6,
        "reference": {
          "date": "2024-12-03T09:00:00Z",
          "waveHeight": 1.0,
          "windSpeed": 15,
          "temperature": 20
        },
        "current": {
          "date": "2024-12-03T15:00:00Z",
          "waveHeight": 2.0,
          "windSpeed": 25,
          "temperature": 24
        },
        "deltas": {
          "waveHeight": {
            "value": 1.0,
            "direction": "up",
            "percentage": 100
          },
          "windSpeed": {
            "value": 10,
            "direction": "up",
            "percentage": 67
          },
          "temperature": {
            "value": 4,
            "direction": "up",
            "percentage": 20
          }
        },
        "timeDiff": {
          "requested": 6,
          "actual": 6.0
        }
      }
    },
    "meta": {
      "latestForecastDate": "2024-12-03T15:00:00Z",
      "requestedHours": [3, 6],
      "availableComparisons": 2,
      "totalRequested": 2
    }
  }
}
```

#### Partial Data Response
```json
{
  "ok": true,
  "data": {
    "beachId": "676d8e7f4a8b2c1d5f6e3a90",
    "beachName": "חוף הצפון",
    "nowRef": "2024-12-03T15:00:00Z",
    "partial": true,
    "comparisons": {
      "3h": {
        "hour": 3,
        "reference": { /* data */ },
        "current": { /* data */ },
        "deltas": { /* calculations */ }
      },
      "24h": {
        "hour": 24,
        "missing": true,
        "reason": "No historical data available"
      }
    },
    "meta": {
      "latestForecastDate": "2024-12-03T15:00:00Z",
      "requestedHours": [3, 24],
      "availableComparisons": 1,
      "totalRequested": 2
    }
  }
}
```

#### Error Responses

**Missing beachId (400):**
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "beachId is required"
  }
}
```

**Invalid hours (400):**
```json
{
  "ok": false,
  "error": {
    "code": "SERVER_ERROR",
    "message": "Invalid hour value: abc. Must be positive number."
  }
}
```

## 🎨 Frontend Components

### ForecastComparison Component
```jsx
import { ForecastComparison } from './components/ForecastComparison';

<ForecastComparison 
  beachId="676d8e7f4a8b2c1d5f6e3a90"
  defaultHours={['3', '6']}
/>
```

**Props:**
- `beachId`: מזהה החוף לההשוואה
- `defaultHours`: שעות ברירת מחדל (array of strings)

### useForecastComparison Hook
```jsx
import { useForecastComparison } from '../hooks/useForecastComparison';

function MyComponent({ beachId }) {
  const {
    data,                    // נתוני השוואה מלאים
    loading,                 // מצב טעינה
    error,                   // שגיאה אם יש
    hasData,                 // האם יש נתונים
    isPartial,               // האם המידע חלקי
    stats,                   // סטטיסטיקות מעובדות
    overallTrend,            // מגמה כללית
    loadComparison,          // טעינת השוואה חדשה
    refresh,                 // רענון נתונים
    getComparisonForHour,    // השוואה לשעה ספציפית
    getAvailableHours,       // שעות זמינות
    getMissingHours          // שעות חסרות
  } = useForecastComparison(beachId, ['3', '6']);

  return (
    <div>
      {loading && <div>טוען...</div>}
      {error && <div>שגיאה: {error}</div>}
      {hasData && (
        <div>
          <h3>השוואת תחזיות</h3>
          {isPartial && <p>נתונים חלקיים</p>}
          
          {stats && (
            <div>
              <p>זמינות: {stats.availableHours}/{stats.totalHours}</p>
              <p>עדכון אחרון: {stats.lastForecastDate}</p>
            </div>
          )}
          
          {overallTrend && (
            <div>
              <p>מגמה: {overallTrend.trend}</p>
              <p>ביטחון: {Math.round(overallTrend.confidence * 100)}%</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

## 🧮 Calculation Logic

### nowRef Calculation
```javascript
// 1. מצא את התחזית האחרונה
const latest = await SurfForecast.findOne({ beachId })
  .sort({ forecastDate: -1 });

// 2. זמן ייחוס = תאריך התחזית או עכשיו
const nowRef = latest ? new Date(latest.forecastDate) : new Date();
```

### Historical Forecast Search
```javascript
// עבור כל שעה, חפש את הקרובה ביותר
const targetTime = new Date(nowRef.getTime() - hour * 60 * 60 * 1000);

const pastForecast = await SurfForecast.findOne({
  beachId,
  forecastDate: { $lte: targetTime }  // <= למועד היעד
})
.sort({ forecastDate: -1 });  // הקרובה ביותר
```

### Delta Calculations
```javascript
// חישוב שינויים
const waveHeightDelta = latest.waveHeight - pastForecast.waveHeight;
const windSpeedDelta = latest.windSpeed - pastForecast.windSpeed;

// כיוון השינוי
const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'same';

// אחוז שינוי
const percentage = pastValue > 0 ? Math.round((delta / pastValue) * 100) : 0;
```

### Partial Data Handling
```javascript
if (pastForecast && latest) {
  // יש נתונים - חשב השוואה
  comparisons[`${hour}h`] = { /* comparison data */ };
} else {
  // נתונים חסרים - סמן כחלקי
  hasPartialData = true;
  comparisons[`${hour}h`] = {
    hour,
    missing: true,
    reason: !pastForecast ? 'No historical data available' : 'No current data available'
  };
}
```

## 🎨 UI Color Logic

### Delta Direction Colors
```jsx
// אדום = עלייה (בדרך כלל גרוע יותר)
// ירוק = ירידה (בדרך כלל טוב יותר)

const colorClass = isPositive ? 'text-red-500' : 'text-green-500';
const bgClass = isPositive ? 'bg-red-50' : 'bg-green-50';
const Icon = isPositive ? TrendingUp : TrendingDown;
```

### Special Cases
- **גובה גל**: עלייה = אדום (גלים גבוהים יותר)
- **מהירות רוח**: עלייה = אדום (רוח חזקה יותר)
- **טמפרטורה**: עלייה = אדום (חום יותר)
- **ללא שינוי**: אפור עם קו ישר

## 🧪 Testing Scenarios

### Scenario 1: Perfect Comparison
```bash
# יצירת תחזיות:
# - עכשיו: גל 2.0מ', רוח 25 קמ"ש
# - לפני 3h: גל 1.5מ', רוח 20 קמ"ש  
# - לפני 6h: גל 1.0מ', רוח 15 קמ"ש

GET /api/forecasts/compare?beachId=123&hours=3,6

# תוצאה צפויה:
# 3h: +0.5מ' (+33%), +5 קמ"ש (+25%)
# 6h: +1.0מ' (+100%), +10 קמ"ש (+67%)
```

### Scenario 2: Partial Data
```bash
# רק תחזיות עד 6 שעות אחורה

GET /api/forecasts/compare?beachId=123&hours=3,24

# תוצאה צפויה:
# partial: true
# 3h: השוואה מלאה
# 24h: missing: true
```

### Scenario 3: Missing Temperature
```bash
# תחזיות ללא נתוני טמפרטורה

GET /api/forecasts/compare?beachId=123&hours=3

# תוצאה צפויה:
# temperature delta: null
# wave/wind deltas: normal calculations
```

### Scenario 4: Edge Cases
```bash
# שעה 0 (השוואה לעכשיו)
GET /api/forecasts/compare?beachId=123&hours=0

# שעות עשרוניות (יומרו לשלמות)
GET /api/forecasts/compare?beachId=123&hours=3.5,6.7

# שעות שליליות (שגיאה)
GET /api/forecasts/compare?beachId=123&hours=-3
```

## 📊 Advanced Analytics

### Overall Trend Analysis
```javascript
// הערכה של מגמה כללית
const trend = getOverallTrend();

// תוצאות אפשריות:
// - improving: תנאים משתפרים
// - worsening: תנאים מדרדרים  
// - stable: תנאים יציבים

// רמת ביטחון: 0-1
// פירוט: כמה השוואות בכל קטגוריה
```

### Statistics Calculation
```javascript
const stats = useForecastComparison().stats;

// מכיל:
// - totalHours: סה"כ שעות שבוקשו
// - availableHours: שעות עם נתונים
// - missingHours: שעות חסרות
// - maxIncrease: השינוי החיובי הגדול ביותר
// - maxDecrease: השינוי השלילי הגדול ביותר
// - lastForecastDate: תאריך התחזית האחרונה
```

## 🚀 Performance Optimization

### Database Queries
```javascript
// מיועל עם indexes:
{ beachId: 1, forecastDate: -1 }

// שאילתת מציאה מהירה:
findOne({ beachId, forecastDate: { $lte: targetTime } })
  .sort({ forecastDate: -1 })
  .lean();
```

### Frontend Caching
```javascript
// Hook עם dependency tracking
useEffect(() => {
  loadComparison();
}, [beachId, loadComparison]);

// מניעת קריאות מיותרות
const loadComparison = useCallback(async () => {
  // ...
}, [beachId, defaultHours]);
```

## 🎯 DoD Verification

### API Requirements ✅
- ✅ **nowRef מתחזית האחרונה** - working
- ✅ **מציאת רשומה קרובה (≤ מועד היעד)** - working
- ✅ **חישוב דלתא לכל מטריקה** - working
- ✅ **partial:true במצב חלקי** - working
- ✅ **השמטה רק של h חסר** - working

### Frontend Requirements ✅
- ✅ **כרטיס השוואה עם ▲/▼** - working
- ✅ **צבעים ירוק/אדום** - working
- ✅ **Tooltip עם זמן ייחוס** - working
- ✅ **UI ברור ומהיר** - working

### DoD Requirements ✅
- ✅ **API מחזיר גם במצב חלקי** - working
- ✅ **UI ברור ומהיר** - working

## 🎯 Example Usage Flow

### Complete Integration
```jsx
function BeachDetailsPage({ beachId }) {
  return (
    <div>
      {/* תחזית נוכחית */}
      <CurrentForecastCard beachId={beachId} />
      
      {/* השוואות היסטוריות */}
      <ForecastComparison 
        beachId={beachId} 
        defaultHours={['3', '6']}
      />
      
      {/* גרפים נוספים */}
      <ForecastChart beachId={beachId} />
    </div>
  );
}
```

המערכת מוכנה לשימוש מלא! 🎉
