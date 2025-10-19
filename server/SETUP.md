# SurfPoint Server Setup Guide

## קונפיגורציה והפעלה

### 1. התקנת Dependencies

```bash
cd server
npm install agenda
```

### 2. הגדרת Environment Variables

צור קובץ `.env` בתיקיית `server/` עם התוכן הבא:

```bash
# Database
MONGO_URI=mongodb://localhost:27017/SurfingPointDB

# Authentication
JWT_SECRET=your_secret_key_here
SALT_ROUNDS=10

# Server
PORT=5500

# Jobs Configuration
JOBS_ENABLED=true
JOBS_DRIVER=agenda
AGENDA_DB_URI=mongodb://localhost:27017/SurfingPointDB
AGENDA_COLLECTION=jobs
AGENDA_CONCURRENCY=5

# Open-Meteo API Configuration
OPEN_METEO_MARINE_URL=https://marine-api.open-meteo.com/v1/marine
OPEN_METEO_WEATHER_URL=https://api.open-meteo.com/v1/forecast
OPEN_METEO_TIMEOUT_MS=12000
OPEN_METEO_RATE_QPM=60
OPEN_METEO_TIMEZONE=auto

# Cron Schedules
CRON_INGEST_FORECASTS=*/30 * * * *
CRON_EVAL_CONDITIONS=*/10 * * * *

# Notification Rules
NOTIF_BUCKET_HOURS=3
DANGEROUS_WAVE_M=2.5
DANGEROUS_WIND_KMH=45
```

### 3. הפעלה עם PM2

#### התקנת PM2 (אם לא מותקן):
```bash
npm install -g pm2
```

#### הפעלת שני התהליכים:
```bash
cd server
pm2 start ecosystem.config.js
```

#### בדיקת סטטוס:
```bash
pm2 status
pm2 logs
```

#### עצירה:
```bash
pm2 stop all
```

### 4. הפעלה מקומית (לפיתוח)

#### API בלבד:
```bash
npm run dev  # או node server.js
```

#### Jobs Worker בלבד:
```bash
node jobs.js
```

## בדיקת תקינות

### API Health Checks:
- `GET /health` - בדיקה בסיסית
- `GET /health/db` - בדיקת MongoDB
- `GET /health/jobs` - בדיקת Jobs Worker

### Admin Endpoints (דורש Admin token):
- `POST /api/admin/forecasts/refresh` - הפעלה ידנית של עדכון תחזיות
- `GET /api/admin/forecasts/status` - סטטוס מערכת התחזיות
- `GET /api/admin/forecasts/open-meteo/test` - בדיקת Open-Meteo APIs

### GPS Proximity Endpoints:
- `GET /api/proximity/beaches/nearby?lat=32.0853&lng=34.7818&radius=5` - חופים קרובים
- `GET /api/proximity/stats?lat=32.0853&lng=34.7818` - סטטיסטיקות קרבה

## מבנה המערכת

### API Server (`server.js`)
- מספק את כל ה-REST APIs
- לא מפעיל background jobs
- חיבור למסד נתונים לקריאה/כתיבה

### Jobs Worker (`jobs.js`)
- מפעיל רק background jobs
- עדכון תחזיות מ-Open-Meteo
- הערכת תנאים אידיאליים
- התראות קרבה
- ניקוי נתונים ישנים

### תזמונים ברירת מחדל:
- **עדכון תחזיות**: כל 30 דקות
- **הערכת תנאים**: כל 10 דקות
- **ניקוי התראות**: כל יום ב-02:00
- **בדיקת קרבה**: כל שעה

## שגיאות נפוצות

### 1. Connection to MongoDB failed
```bash
# וודא שMongoDB רץ
mongod --version
# או
brew services start mongodb-community
```

### 2. Rate limit exceeded
```bash
# המתן דקה וננסה שוב
# או הגדל OPEN_METEO_RATE_QPM ב-.env
```

### 3. Jobs not running
```bash
# בדוק שהJobs worker רץ
pm2 status
pm2 logs jobs
```

### 4. No beaches with coordinates
```bash
# הוסף קואורדינטות לחופים במסד הנתונים
# או בדוק שיש חופים ב-Beaches collection
```

## פיתוח

### הוספת Job חדש:
1. הגדר את ה-Job ב-`jobs.js` בפונקציה `defineJobs()`
2. תזמן אותו ב-`scheduleJobs()`
3. הפעל מחדש את ה-Jobs Worker

### הוספת API endpoint חדש:
1. הוסף ל-router מתאים ב-`routes/`
2. הפעל מחדש את ה-API Server

## Logs

### PM2 Logs:
```bash
pm2 logs           # כל הלוגים
pm2 logs api       # רק API
pm2 logs jobs      # רק Jobs
```

### Log Files:
- `logs/api-*.log` - לוגי API Server
- `logs/jobs-*.log` - לוגי Jobs Worker

---

**המערכת מוכנה לשימוש! 🚀**
