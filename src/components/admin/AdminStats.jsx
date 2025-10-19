import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, MapPin, MessageSquare, Bell, Star, Camera } from 'lucide-react';

const AdminStats = ({ stats }) => {
  if (!stats) return null;

  const statCards = [
    {
      title: 'Total Users',
      value: stats.users.total,
      subtitle: `${stats.users.active} active`,
      icon: Users,
      color: 'text-blue-500'
    },
    {
      title: 'Total Beaches',
      value: stats.beaches.total,
      subtitle: `${stats.beaches.withCamera} with camera`,
      icon: MapPin,
      color: 'text-green-500'
    },
    {
      title: 'Reports',
      value: stats.reports.total,
      subtitle: `${stats.reports.last24h} in last 24h`,
      icon: MessageSquare,
      color: 'text-orange-500'
    },
    {
      title: 'Notifications',
      value: stats.notifications.lastWeek,
      subtitle: 'Sent this week',
      icon: Bell,
      color: 'text-purple-500'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.subtitle}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Popular Beaches */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" />
            Most Popular Beaches
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.popularBeaches.map((beach, index) => (
              <div key={beach._id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-bold text-primary">#{index + 1}</span>
                  </div>
                  <div>
                    <div className="font-medium">{beach.name}</div>
                    <div className="text-sm text-muted-foreground">{beach.region}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-yellow-500 fill-current" />
                    <span className="font-bold">{beach.starsCount}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {beach.averageRating.toFixed(1)} avg ({beach.totalRatings} ratings)
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminStats;

