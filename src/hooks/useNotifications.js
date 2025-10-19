import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/api';
import { toast } from 'sonner';

/**
 * Hook לניהול התראות - טעינה, ספירת לא נקראות, Toast אוטומטי
 */
export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  // טעינת התראות עם cursor pagination
  const loadNotifications = useCallback(async (cursor = null, replace = false) => {
    try {
      setLoading(true);
      const params = {};
      if (cursor) params.cursor = cursor;
      
      const response = await apiService.getNotifications(params);
      
      if (response.ok) {
        const { items, unreadCount: newUnreadCount, nextCursor: newNextCursor } = response.data;
        
        setNotifications(prev => replace ? items : [...prev, ...items]);
        setUnreadCount(newUnreadCount);
        setNextCursor(newNextCursor);
        setHasMore(!!newNextCursor);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  // טעינת התראות חדשות (רפרש)
  const refreshNotifications = useCallback(() => {
    loadNotifications(null, true);
  }, [loadNotifications]);

  // טעינת עוד התראות
  const loadMore = useCallback(() => {
    if (nextCursor && !loading && hasMore) {
      loadNotifications(nextCursor, false);
    }
  }, [nextCursor, loading, hasMore, loadNotifications]);

  // סימון התראה כנקראה
  const markAsRead = useCallback(async (notificationId) => {
    try {
      const response = await apiService.markNotificationAsRead(notificationId);
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(notif => 
            notif._id === notificationId 
              ? { ...notif, isRead: true }
              : notif
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      toast.error('Failed to mark notification as read');
    }
  }, []);

  // סימון כל ההתראות כנקראות
  const markAllAsRead = useCallback(async () => {
    try {
      const response = await apiService.markAllNotificationsAsRead();
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(notif => ({ ...notif, isRead: true }))
        );
        setUnreadCount(0);
        toast.success('All notifications marked as read');
      }
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      toast.error('Failed to mark all notifications as read');
    }
  }, []);

  // מחיקת התראה
  const deleteNotification = useCallback(async (notificationId) => {
    try {
      const response = await apiService.deleteNotification(notificationId);
      
      if (response.ok) {
        const deletedNotification = notifications.find(n => n._id === notificationId);
        
        setNotifications(prev => 
          prev.filter(notif => notif._id !== notificationId)
        );
        
        if (deletedNotification && !deletedNotification.isRead) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
        
        toast.success('Notification deleted');
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
      toast.error('Failed to delete notification');
    }
  }, [notifications]);

  // טעינת ספירת התראות לא נקראות
  const loadUnreadCount = useCallback(async () => {
    try {
      const response = await apiService.getUnreadCount();
      if (response.ok) {
        setUnreadCount(response.data.unreadCount);
      }
    } catch (error) {
      console.error('Failed to load unread count:', error);
    }
  }, []);

  // Toast אוטומטי עבור התראות לא נקראות בכניסה
  const showUnreadToast = useCallback(() => {
    if (unreadCount > 0) {
      const message = unreadCount === 1 
        ? 'You have 1 new notification'
        : `You have ${unreadCount} new notifications`;
      
      toast.info(message, {
        duration: 5000,
        action: {
          label: 'View',
          onClick: () => {
            // ניתן להוסיף navigation לדף התראות
            console.log('Navigate to notifications page');
          }
        }
      });
    }
  }, [unreadCount]);

  // טעינה ראשונית
  useEffect(() => {
    loadUnreadCount();
  }, [loadUnreadCount]);

  // הצגת Toast כאשר יש התראות לא נקראות
  useEffect(() => {
    if (unreadCount > 0) {
      showUnreadToast();
    }
  }, [unreadCount, showUnreadToast]);

  return {
    notifications,
    unreadCount,
    loading,
    hasMore,
    loadNotifications: refreshNotifications,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    loadUnreadCount
  };
}

export default useNotifications;
