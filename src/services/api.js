// ייבוא Axios לשליחת בקשות HTTP
import axios from 'axios';

// הגדרת כתובות URL לשרת - פיתוח וייצור
const BASE_URL_PROD = `${import.meta.env.VITE_API_URL}/api`;  // URL לייצור
const BASE_URL_LOCAL = import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : 'http://localhost:5500/api'; // URL לפיתוח

// פונקציה לקבלת כתובת השרת הנכונה לפי סביבת העבודה
const getBaseUrl = () => {
  return import.meta.env.DEV ? BASE_URL_LOCAL : BASE_URL_PROD; // פיתוח או ייצור
};
// מחלקת שירות API - מנהלת את כל התקשורת עם השרת
class ApiService {
  api; // instance של Axios
  
  constructor() {
    // יצירת instance של Axios עם הגדרות בסיסיות
    this.api = axios.create({
      baseURL: getBaseUrl(),                    // כתובת השרת
      headers: {
        'Content-Type': 'application/json'       // סוג התוכן
      },
      timeout: 10000                           // timeout של 10 שניות
    });

    // אינטרספטורים - פונקציות שמתבצעות אוטומטית בכל בקשה
    // אינטרספטור בקשות - מוסיף טוקן אימות לכל בקשה שנשלחת לשרת
    this.api.interceptors.request.use(config => {
      // קבלת טוקן האימות מ-localStorage
      const token = localStorage.getItem('authToken'); // מחזיר סטרינג אם קיים או null אם לא קיים
      if (token) {
        // הוספת הטוקן ל-header של הבקשה
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    }, error => {
      return Promise.reject(error);
    });

    // אינטרספטור תגובות - מטפל בשגיאות בקשות
    this.api.interceptors.response.use(response => response, error => {
      // אם התגובה היא 401 (לא מורשה) - המשתמש לא מחובר
      if (error.response?.status === 401) {
        // מחיקת הטוקן מ-localStorage
        localStorage.removeItem('authToken');
        // הפניה לדף התחברות
        window.location.href = '/signin';
      }
      return Promise.reject(error);
    });
  }


  // === פונקציות אימות משתמשים ===
  
  // פונקציית התחברות
  // מקבלת: email (מחרוזת), password (מחרוזת)
  // מחזירה: אובייקט התשובה (response.data) כפי שהשרת מחזיר
  // מטפל בהתחברות של המשתמש
  async signIn(email, password) {
    const response = await this.api.post('/auth/login', {
      email,
      password
    });
    // אם התקבל טוקן - שמירה ב-localStorage
    if (response.data.token) {
      localStorage.setItem('authToken', response.data.token);
    }
    return response.data;
  }
  
  // פונקציית הרשמה
  // מקבלת: data (אובייקט עם פרטי הרשמה כגון email, password, fullName)
  // עושה: שולחת בקשת POST ל-/auth/register, ואם התקבל token שומרת אותו ב-localStorage
  // מחזירה: אובייקט התשובה (response.data) כפי שהשרת מחזיר
  // מטפל בהירשמות של המשתמש
  async signUp(data) {
    const response = await this.api.post('/auth/register', data);
    // אם התקבל טוקן - שמירה ב-localStorage
    if (response.data.token) {
      localStorage.setItem('authToken', response.data.token);
    }
    return response.data;
  }
  
  // פונקציית התנתקות
  // עושה: שולחת בקשת POST ל-/auth/signout, ובטוח מוחקת את ה-token מ-localStorage
  // מחזירה: אובייקט התשובה (response.data) כפי שהשרת מחזיר
  // מטפל בהתנתקות של המשתמש
  async signOut() {
    try {
      await this.api.post('/auth/signout');
    } finally {
      // תמיד מוחק את הטוקן גם אם הבקשה נכשלה
      localStorage.removeItem('authToken');
    }
  }
  
  // פונקציה לקבלת פרטי המשתמש הנוכחי
  // עושה: מבצעת GET ל-/auth/me כדי לקבל את פרטי המשתמש הנוכחי (נדרש Authorization Header)
  // מחזירה: אובייקט התשובה (response.data) עם פרטי המשתמש
  // מחזירה את המשתמש המחובר
  async getCurrentUser() {
    const response = await this.api.get('/auth/me');
    return response.data;
  }

  // === פונקציות חופים ===
  
  // פונקציה לקבלת רשימת כל החופים במערכת
  // עושה: שולחת GET ל-/beaches/details לקבלת רשימת החופים והתחזית האחרונה לכל חוף
  // מחזירה את כל החופים במערכת
  getBeachDetails() {
    return this.api.get('/beaches/details').then(res => res.data);
  }
  
  // פונקציה לקבלת פרטי חוף ספציפי לפי מזהה
  // מחזירה את החוף בעזרת מזהה
  getBeachByIdDetails(id) {
    return this.api.get(`/beaches/${id}/details`).then(res => res.data);
  }

  // פונקציה לקבלת חופים עם סינון ו-pagination
  // מחזירה את כל החופים במערכת עם סינון ו-pagination
  async getBeaches(params = {}) {
    const response = await this.api.get('/beaches', { params });
    return response.data;
  }

  // פונקציה לקבלת חופים פעילים עם התחזית האחרונה
  // מחזירה חופים פעילים עם התחזית האחרונה
  async getBeachesWithLatest() {
    const response = await this.api.get('/beaches/with-latest');
    return response.data;
  }
  
  // פונקציה לקבלת חוף לפי מזהה
  async getBeachById(id) {
    const response = await this.api.get(`/beaches/${id}`);
    return response.data;
  }
  
  // פונקציה ליצירת חוף חדש (admin only)
  async createBeach(data) {
    const response = await this.api.post('/beaches', data);
    return response.data;
  }
  
  // פונקציה לעדכון חוף (admin only)
  async updateBeach(id, data) {
    const response = await this.api.put(`/beaches/${id}`, data);
    return response.data;
  }
  
  // פונקציה למחיקת חוף (admin only)
  async deleteBeach(id) {
    const response = await this.api.delete(`/beaches/${id}`);
    return response.data;
  }

  // User Profile functions
  async getMe() {
    const response = await this.api.get('/users/me');
    return response.data;
  }

  async updateMe(fullName, preferences) {
    const body = {};
    if (fullName !== undefined) body.fullName = fullName;
    if (preferences !== undefined) body.preferences = preferences;
    
    const response = await this.api.put('/users/me', body);
    return response.data;
  }

  async changePassword(currentPassword, newPassword) {
    const response = await this.api.put('/users/me/password', {
      currentPassword,
      newPassword
    });
    return response.data;
  }

  // Forecast functions
  async getForecasts(params = {}) {
    const response = await this.api.get('/forecasts', { params });
    return response.data;
  }

  // Get forecasts for specific beach with time range
  async getBeachForecasts(beachId, from = null, to = null, limit = 50) {
    const params = { beachId, limit };
    if (from) params.from = from;
    if (to) params.to = to;
    
    const response = await this.api.get('/forecasts', { params });
    return response.data;
  }

  async getLatestForecast(beachId) {
    const response = await this.api.get('/forecasts/latest', {
      params: { beachId }
    });
    return response.data;
  }

  async getCompare(beachId, hours) {
    const response = await this.api.get('/forecasts/compare', {
      params: { beachId, hours }
    });
    return response.data;
  }

  async getCompareAdvanced(beachId, hoursArray = ['3', '6']) {
    const hours = Array.isArray(hoursArray) ? hoursArray.join(',') : hoursArray;
    const response = await this.api.get('/forecasts/compare', {
      params: { beachId, hours }
    });
    return response.data;
  }

  // Notification functions
  async getNotifications(params = {}) {
    const response = await this.api.get('/notifications', { params });
    return response.data;
  }

  async getUnreadCount() {
    const response = await this.api.get('/notifications/unread-count');
    return response.data;
  }

  async markNotificationAsRead(id) {
    const response = await this.api.put(`/notifications/${id}/read`);
    return response.data;
  }

  async markAllNotificationsAsRead() {
    const response = await this.api.put('/notifications/mark-all-read');
    return response.data;
  }

  async deleteNotification(id) {
    const response = await this.api.delete(`/notifications/${id}`);
    return response.data;
  }

  // Favourites functions
  async getFavourites() {
    const response = await this.api.get('/favourites');
    return response.data;
  }

  async addToFavourites(beachId) {
    const response = await this.api.post('/favourites', { beachId });
    return response.data;
  }

  async removeFromFavourites(beachId) {
    const response = await this.api.delete(`/favourites/${beachId}`);
    return response.data;
  }

  // LiveCam functions
  async getLiveCams(beachId = null) {
    const params = beachId ? { beachId } : {};
    const response = await this.api.get('/livecams', { params });
    return response.data;
  }

  // New beach cameras endpoint
  async getBeachCams() {
    const response = await this.api.get('/beach-cams');
    return response.data;
  }

  // Get camera for specific beach by slug
  async getBeachCam(slug) {
    const response = await this.api.get(`/beaches/${slug}/cam`);
    return response.data;
  }

  async createLiveCam(data) {
    const response = await this.api.post('/livecams', data);
    return response.data;
  }

  async updateLiveCam(id, data) {
    const response = await this.api.put(`/livecams/${id}`, data);
    return response.data;
  }

  async deleteLiveCam(id) {
    const response = await this.api.delete(`/livecams/${id}`);
    return response.data;
  }

  // Stars functions
  async getStarStatus(beachId) {
    const response = await this.api.get(`/stars/status?beachId=${beachId}`);
    return response.data.data;
  }

  async getStarsCount(beachId) {
    const response = await this.api.get(`/stars/count?beachId=${beachId}`);
    return response.data.data;
  }

  async toggleStar(beachId, rating = null) {
    const response = await this.api.post('/stars', { beachId, rating });
    return response.data.data;
  }

  async rateBeach(beachId, rating, review = '') {
    const response = await this.api.post(`/beaches/${beachId}/rate`, { rating, review });
    return response.data;
  }

  async deleteBeachRating(beachId) {
    const response = await this.api.delete(`/beaches/${beachId}/rate`);
    return response.data;
  }

  // Admin Dashboard functions
  async getAdminStats() {
    const response = await this.api.get('/admin/dashboard/stats');
    return response.data;
  }

  async getAdminUsers(params = {}) {
    const response = await this.api.get('/admin/dashboard/users', { params });
    return response.data;
  }

  async deleteUser(userId) {
    const response = await this.api.delete(`/admin/dashboard/users/${userId}`);
    return response.data;
  }

  async updateUserRole(userId, role) {
    const response = await this.api.put(`/admin/dashboard/users/${userId}/role`, { role });
    return response.data;
  }

  async getAdminBeaches(params = {}) {
    const response = await this.api.get('/admin/dashboard/beaches', { params });
    return response.data;
  }

  async getAdminReports(params = {}) {
    const response = await this.api.get('/admin/dashboard/reports', { params });
    return response.data;
  }

  async deleteReport(reportId) {
    const response = await this.api.delete(`/admin/dashboard/reports/${reportId}`);
    return response.data;
  }
}

//מספקת מידע על החופים במערכת
export const apiService = new ApiService();
export default apiService;

//מחזירה את כל החופים במערכת
export const getBeachDetails = () => apiService.api.get('/beaches/details').then(res => res.data);
export const getBeachByIdDetails = (id) => apiService.api.get(`/beaches/${id}/details`).then(res => res.data);