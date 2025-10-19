# מערכת LiveCams מתקדמת 📹

## סקירה כללית
מערכת מצלמות חיות מקיפה עם ולידציה חכמה של YouTube, ממשק admin מלא, ותצוגה אלגנטית בדפי החופים.

## 🎯 מאפיינים עיקריים

### Backend Features
- **API מלא**: GET, POST (upsert), PUT, DELETE
- **ולידציה חכמה**: YouTube allowlist ובדיקת embed URLs
- **המרה אוטומטית**: YouTube watch URLs ל-embed format
- **טיפוח נתונים**: provider, title, description, isActive

### Frontend Features  
- **iframe מתקדם**: aspect-[16/9], rounded-2xl, error handling
- **Badge "אין מצלמה"**: תצוגה אלגנטית כשאין מצלמה
- **Loading states**: skeleton ו-error recovery
- **External link**: פתיחה בחלון חדש

### Security & Validation
- **YouTube Allowlist**: רק youtube.com ו-youtube-nocookie.com
- **HTTPS חובה**: עבור YouTube URLs
- **Admin Only**: כל פעולות ניהול דורשות הרשאות admin
- **Input Sanitization**: ניקוי וולידציה של כל הקלטים

## 🛠 API Reference

### GET /api/livecams?beachId=

**Response Structure:**
```json
{
  "ok": true,
  "data": [
    {
      "_id": "676d8e7f4a8b2c1d5f6e3a90",
      "beachId": "676d8e7f4a8b2c1d5f6e3a89",
      "beachName": "חוף הצפון",
      "beachLocation": "נתניה",
      "beachRegion": "מרכז",
      "streamUrl": "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "provider": "youtube",
      "isActive": true,
      "title": "מצלמה חיה - חוף הצפון",
      "description": "מצלמה המציגה תנאי גלישה בזמן אמת",
      "createdAt": "2024-12-03T15:00:00Z",
      "updatedAt": "2024-12-03T16:30:00Z"
    }
  ]
}
```

### POST /api/livecams (Admin) - יצירה/עדכון לפי beachId

**Request Body:**
```json
{
  "beachId": "676d8e7f4a8b2c1d5f6e3a89",
  "streamUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "provider": "youtube",
  "title": "מצלמה חיה - חוף הצפון",
  "description": "תיאור אופציונלי",
  "isActive": true
}
```

**Upsert Logic:**
- אם קיימת מצלמה לחוף → עדכון (200)
- אם אין מצלמה לחוף → יצירה (201)

**Auto-Conversion Examples:**
```javascript
// Input URL:
"https://www.youtube.com/watch?v=dQw4w9WgXcQ"
// Converted to:
"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"

// Input URL:
"https://youtu.be/dQw4w9WgXcQ"  
// Converted to:
"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
```

### PUT /api/livecams/:id (Admin)

**Request Body:**
```json
{
  "streamUrl": "https://www.youtube-nocookie.com/embed/NEW_VIDEO",
  "title": "כותרת מעודכנת",
  "isActive": false
}
```

### DELETE /api/livecams/:id (Admin)

**Response:** 204 No Content

## 🔒 Validation Rules

### streamUrl Validation

#### YouTube Provider
```javascript
// Allowed domains:
- youtube.com
- www.youtube.com
- youtube-nocookie.com  
- www.youtube-nocookie.com

// Required format:
- Must use /embed/ path
- Must be HTTPS
- Must have valid video ID (11+ chars)

// Valid examples:
"https://www.youtube.com/embed/dQw4w9WgXcQ"
"https://youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1"

// Invalid examples:
"http://youtube.com/embed/123"        // HTTP not allowed
"https://youtube.com/watch?v=123"     // Not embed format  
"https://badsite.com/embed/123"       // Domain not allowed
```

#### Other Providers
```javascript
// Vimeo:
- Must contain "vimeo.com"
- HTTPS/HTTP both allowed

// Custom/Other:
- Any valid HTTP/HTTPS URL
- Basic format validation only
```

### Field Validation
```javascript
// Required fields:
beachId: ObjectId (required)
streamUrl: String (required, URL format)

// Optional fields:
provider: Enum ['youtube', 'vimeo', 'custom', 'other'] (default: 'custom')
title: String (max 100 chars)
description: String (max 500 chars)  
isActive: Boolean (default: true)
```

## 🎨 Frontend Components

### LiveCamViewer Component
```jsx
import LiveCamViewer from './components/LiveCamViewer';

// דף פרטי חוף
<LiveCamViewer beachId="676d8e7f4a8b2c1d5f6e3a89" />
```

**Features:**
- **Auto-loading**: טוען מצלמות אוטומטית
- **Error handling**: טיפול בשגיאות עם retry
- **Responsive**: aspect-[16/9] בכל הגדלים
- **External link**: כפתור לפתיחה בחלון חדש

### LiveCamCompact Component
```jsx
import { LiveCamCompact } from './components/LiveCamViewer';

// כרטיס חוף
<LiveCamCompact beachId="676d8e7f4a8b2c1d5f6e3a89" />
```

**Output:**
- יש מצלמה: `<Badge>לייב</Badge>`
- אין מצלמה: `<Badge>אין מצלמה</Badge>`

### LiveCamIframe Component
```jsx
import { LiveCamIframe } from './components/LiveCamViewer';

<LiveCamIframe 
  streamUrl="https://youtube-nocookie.com/embed/123"
  title="מצלמה חיה"
  provider="youtube"
/>
```

**Features:**
- **Loading state**: spinner עד טעינה
- **Error handling**: הודעה אם נכשל
- **Provider badge**: תג עם שם הספק
- **External link**: כפתור לפתיחה חיצונית

### NoCameraBadge Component  
```jsx
import { NoCameraBadge } from './components/LiveCamViewer';

<NoCameraBadge />
```

**Design:**
- **Dashed border**: מסגרת מקווקוות
- **Icon + text**: אייקון מצלמה + "אין מצלמה זמינה"
- **Subtle styling**: צבעים עדינים שלא מסיחים

## 🏗 Database Schema

### LiveCam Model
```javascript
{
  beachId: {
    type: ObjectId,
    ref: 'Beach',
    required: true,
    index: true
  },
  streamUrl: {
    type: String,
    required: true
  },
  provider: {
    type: String,
    enum: ['youtube', 'vimeo', 'custom', 'other'],
    default: 'custom'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  title: {
    type: String,
    trim: true
  },
  description: {
    type: String,
    trim: true
  }
}
```

### Indexes
```javascript
// Primary index
{ beachId: 1, isActive: 1 }

// Unique constraint - one active cam per beach
{ 
  beachId: 1, 
  isActive: 1 
}, { 
  unique: true, 
  partialFilterExpression: { isActive: true } 
}
```

## 🧪 Testing Scenarios

### Scenario 1: YouTube Integration
```bash
# 1. יצירת מצלמה עם YouTube URL רגיל
POST /api/livecams {
  "beachId": "beach123",
  "streamUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "provider": "youtube"
}

# צפוי: המרה אוטומטית ל-embed
# תוצאה: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
```

### Scenario 2: Invalid YouTube URL
```bash
# 1. ניסיון יצירה עם דומיין לא מותר
POST /api/livecams {
  "beachId": "beach123", 
  "streamUrl": "https://badsite.com/embed/123",
  "provider": "youtube"
}

# צפוי: 400 Error
# "YouTube domain not allowed. Use youtube.com/embed/ or youtube-nocookie.com/embed/"
```

### Scenario 3: Upsert Logic
```bash
# 1. יצירת מצלמה ראשונה
POST /api/livecams { "beachId": "beach123", "streamUrl": "url1" }
# תוצאה: 201 Created

# 2. "יצירת" מצלמה לאותו חוף
POST /api/livecams { "beachId": "beach123", "streamUrl": "url2" }  
# תוצאה: 200 OK (עדכון קיים)
```

### Scenario 4: Frontend Integration
```bash
# 1. טעינת דף חוף עם מצלמה
GET /beaches/beach123
# תוצאה: iframe מוצג עם המצלמה

# 2. טעינת דף חוף ללא מצלמה  
GET /beaches/beach456
# תוצאה: Badge "אין מצלמה זמינה"
```

## 🎯 Security Considerations

### YouTube Allowlist
```javascript
// מותר:
"https://www.youtube.com/embed/123"
"https://youtube-nocookie.com/embed/123"

// אסור:
"https://evil-site.com/embed/123"     // דומיין לא מותר
"http://youtube.com/embed/123"        // HTTP לא מותר
"https://youtube.com/watch?v=123"     // לא embed format
```

### Admin Authorization
```javascript
// כל מסלולי הניהול דורשים:
authenticateToken,  // טוקן תקף
requireAdmin       // תפקיד Admin
```

### Input Sanitization
```javascript
// כל הקלטים מעברים ולידציה:
validateLiveCamData(req.body);

// ניקוי טקסט:
title: data.title.trim()
description: data.description.trim()
```

## 📱 Frontend Integration

### BeachDetails Page
```jsx
function BeachDetailsPage({ beachId }) {
  return (
    <div className="space-y-6">
      {/* מידע בסיסי על החוף */}
      <BeachInfoCard beachId={beachId} />
      
      {/* מצלמה חיה */}
      <LiveCamViewer beachId={beachId} />
      
      {/* תחזיות והשוואות */}
      <ForecastSection beachId={beachId} />
    </div>
  );
}
```

### BeachCard Component
```jsx
function BeachCard({ beach }) {
  return (
    <Card>
      <CardContent>
        <h3>{beach.name}</h3>
        <p>{beach.location}</p>
        
        {/* תג מצלמה קומפקטי */}
        <LiveCamCompact beachId={beach.id} />
      </CardContent>
    </Card>
  );
}
```

## 🔧 Admin Tools

### LiveCam Management Interface
```jsx
function AdminLiveCamManager() {
  const [livecams, setLivecams] = useState([]);
  
  const createLiveCam = async (data) => {
    await apiService.createLiveCam(data);
    // Refresh list
  };
  
  const updateLiveCam = async (id, data) => {
    await apiService.updateLiveCam(id, data);
    // Refresh list  
  };
  
  const deleteLiveCam = async (id) => {
    await apiService.deleteLiveCam(id);
    // Refresh list
  };
  
  return (
    <div>
      <h2>ניהול מצלמות חיות</h2>
      
      {/* טופס יצירה/עדכון */}
      <LiveCamForm onSubmit={createLiveCam} />
      
      {/* רשימת מצלמות קיימות */}
      <LiveCamList 
        livecams={livecams}
        onUpdate={updateLiveCam}
        onDelete={deleteLiveCam}
      />
    </div>
  );
}
```

## 🚀 Performance Optimization

### Database Queries
```javascript
// מיועד עם indexes:
{ beachId: 1, isActive: 1 }

// שאילתה מהירה:
LiveCam.find({ beachId, isActive: true })
  .populate('beachId', 'name location')
  .lean();
```

### Frontend Caching
```javascript
// טעינה חכמה - רק פעם אחת לחוף
useEffect(() => {
  loadLiveCams();
}, [beachId]);

// זיכרון מקומי לתוצאות
const [liveCams, setLiveCams] = useState([]);
```

### iframe Optimization
```jsx
// Lazy loading
<iframe loading="lazy" />

// Error boundaries
<ErrorBoundary fallback={<NoCameraBadge />}>
  <LiveCamIframe />
</ErrorBoundary>
```

## 🎯 DoD Verification

### API Requirements ✅
- ✅ **GET /api/livecams?beachId=** → structured response
- ✅ **POST /api/livecams (Admin)** → upsert logic  
- ✅ **PUT /api/livecams/:id (Admin)** → update existing
- ✅ **DELETE /api/livecams/:id (Admin)** → remove cam

### Validation Requirements ✅
- ✅ **streamUrl validation** → URL format checking
- ✅ **YouTube allowlist** → only youtube.com/embed + youtube-nocookie.com
- ✅ **Auto-conversion** → watch URLs → embed URLs
- ✅ **Provider validation** → enum constraints

### Frontend Requirements ✅  
- ✅ **iframe integration** → aspect-[16/9], rounded-2xl
- ✅ **"אין מצלמה" badge** → elegant empty state
- ✅ **Loading states** → skeleton + error handling
- ✅ **External links** → open in new window

### DoD Requirements ✅
- ✅ **הוספה/עדכון מצלמה דרך Admin** → working
- ✅ **הצגה תקינה בדף החוף** → working

המערכת מוכנה לשימוש מלא! 📹🎉
