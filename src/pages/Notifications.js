import React, { useEffect } from 'react';
import { useNotifications } from '../hooks/useNotifications';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Skeleton } from '../components/ui/skeleton';
import { Bell, BellRing, Trash2, CheckCheck, MapPin, Waves } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import waterBackground from '@/assets/water1.jpg';

const NotificationCard = ({ notification, onMarkRead, onDelete }) => {
  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Parse message to extract main text and parameters
  const parseMessage = (message) => {
    if (!message) return { mainText: '', params: [] };
    
    // Extract parameters (everything after first Wave/Wind/Temp)
    const paramMatch = message.match(/(Wave: [^•]+|Wind: [^•]+|Temp: [^•]+)/);
    
    if (!paramMatch) {
      return { mainText: message, params: [] };
    }
    
    const mainText = message.substring(0, paramMatch.index).trim();
    const paramsText = message.substring(paramMatch.index);
    
    // Split parameters
    const params = paramsText.split(/\s*•\s*/).filter(p => p.trim());
    
    return { mainText, params };
  };

  const renderParam = (param) => {
    if (param.startsWith('Wave:')) {
      return <span className="text-primary font-bold">{param.trim()}</span>;
    } else if (param.startsWith('Wind:')) {
      return <span className="text-ocean-light font-bold">{param.trim()}</span>;
    } else if (param.startsWith('Temp:')) {
      return <span className="text-sunset font-bold">{param.trim()}</span>;
    }
    return <span>{param}</span>;
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'ideal':
        return <Waves className="h-4 w-4 text-blue-500" />;
      case 'alert':
        return <BellRing className="h-4 w-4 text-red-500" />;
      default:
        return <Bell className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'ideal':
        return <Badge variant="secondary" className="bg-blue-100 text-blue-800">Ideal Conditions</Badge>;
      case 'alert':
        return <Badge variant="destructive">Alert</Badge>;
      default:
        return <Badge variant="outline">General</Badge>;
    }
  };

  return (
    <Card className={`transition-all duration-200 ${!notification.isRead ? 'border-blue-200 bg-blue-50/50' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1">
            {getTypeIcon(notification.type)}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                {getTypeBadge(notification.type)}
                {!notification.isRead && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                )}
              </div>
              
              {(() => {
                const { mainText, params } = parseMessage(notification.message);
                return (
                  <>
                    <p className="text-sm font-medium text-gray-900 mb-2">
                      {mainText}
                    </p>
                    
                    {params.length > 0 && (
                      <div className="bg-white/80 backdrop-blur-sm rounded-lg p-3 mb-2 border border-gray-200">
                        <div className="flex flex-wrap items-center gap-3 text-base">
                          {params.map((param, index) => (
                            <div key={index} className="flex items-center">
                              {renderParam(param)}
                              {index < params.length - 1 && (
                                <span className="ml-3 text-gray-400">•</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {notification.beachId && (
                      <div className="flex items-center gap-1 text-xs text-gray-600 mb-2">
                        <MapPin className="h-3 w-3" />
                        <span>{notification.beachId.name}</span>
                        {notification.beachId.location && (
                          <span className="text-gray-400">• {notification.beachId.location}</span>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
              
              <p className="text-xs text-gray-500">
                {formatDate(notification.dateSent)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {!notification.isRead && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onMarkRead(notification._id)}
                className="text-blue-600 hover:text-blue-700"
              >
                <CheckCheck className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(notification._id)}
              className="text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const NotificationSkeleton = () => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="h-4 w-4 rounded" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-8" />
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function Notifications() {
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
  }, [loadNotifications]);

  return (
    <div className="min-h-screen relative">
      {/* Fixed background */}
      <div 
        className="fixed inset-0 w-full h-full -z-10"
        style={{
          backgroundImage: `url(${waterBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />
      <div className="absolute inset-0 bg-black/20"></div>
      
      {/* Navbar */}
      <div className="relative">
        <Navbar />
        
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                      {unreadCount} new
                    </Badge>
                  )}
                </div>
                
                {unreadCount > 0 && (
                  <Button variant="outline" size="sm" onClick={markAllAsRead}>
                    <CheckCheck className="h-4 w-4 mr-2" />
                    Mark all as read
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
          </Card>

          <div className="mt-6 space-y-4">
            {loading && notifications.length === 0 ? (
              Array.from({ length: 3 }, (_, i) => (
                <NotificationSkeleton key={i} />
              ))
            ) : notifications.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">No notifications yet</p>
                  <p className="text-sm text-gray-500">
                    When there are ideal conditions at your favourite beaches, you'll receive notifications here
                  </p>
                </CardContent>
              </Card>
            ) : (
              <>
                {notifications.map((notification) => (
                  <NotificationCard
                    key={notification._id}
                    notification={notification}
                    onMarkRead={markAsRead}
                    onDelete={deleteNotification}
                  />
                ))}
                
                {hasMore && (
                  <div className="text-center py-4">
                    <Button
                      variant="outline"
                      onClick={loadMore}
                      disabled={loading}
                    >
                      {loading ? 'Loading...' : 'Load more notifications'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
