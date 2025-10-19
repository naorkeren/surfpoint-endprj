import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Waves, Calendar, MapPin, Loader2 } from 'lucide-react';
import { useBeaches } from '@/hooks/useBeaches';
import { apiService } from '@/services/api';
import waterBackground from '@/assets/water1.jpg';

const Forecast = () => {
  const { data: beaches = [], isLoading: beachesLoading } = useBeaches();
  const [weeklyForecasts, setWeeklyForecasts] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAllBeaches, setShowAllBeaches] = useState(false);
  
  // Calculate displayed beaches based on showAllBeaches state
  const displayedBeaches = showAllBeaches ? beaches : beaches.slice(0, 12);

  // Generate next 7 days
  const getNext7Days = () => {
    const days = [];
    const today = new Date();
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayName = dayNames[date.getDay()];
      const dayNumber = date.getDate();
      
      days.push({
        dayName,
        dayNumber,
        fullDate: date.toISOString().split('T')[0]
      });
    }
    
    return days;
  };

  const days = getNext7Days();

  // Fetch weekly forecasts for all beaches once
  useEffect(() => {
    const fetchWeeklyForecasts = async () => {
      if (!beaches.length) return;
      
      setLoading(true);
      const forecasts = {};
      
      try {
        for (const beach of beaches) {
          const response = await apiService.getBeachForecasts(
            beach.id, 
            days[0].fullDate, 
            days[6].fullDate, 
            168 // 7 days * 24 hours
          );
          
          if (response.data) {
            forecasts[beach.id] = response.data;
          }
        }
        
        setWeeklyForecasts(forecasts);
      } catch (error) {
        console.error('Failed to fetch weekly forecasts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWeeklyForecasts();
  }, [beaches]);

  // Get forecast for specific beach and day
  const getForecastForDay = (beachId, dayIndex) => {
    const beachForecasts = weeklyForecasts[beachId];
    if (!beachForecasts) return null;

    const targetDate = days[dayIndex].fullDate;
    const dayForecasts = beachForecasts.filter(forecast => 
      forecast.forecastDate.startsWith(targetDate)
    );

    if (dayForecasts.length === 0) return null;

    // Calculate average wave height for the day
    const avgWaveHeight = dayForecasts.reduce((sum, f) => sum + f.waveHeight, 0) / dayForecasts.length;
    const maxWaveHeight = Math.max(...dayForecasts.map(f => f.waveHeight));
    const minWaveHeight = Math.min(...dayForecasts.map(f => f.waveHeight));

    return {
      avg: avgWaveHeight,
      max: maxWaveHeight,
      min: minWaveHeight,
      count: dayForecasts.length
    };
  };

  // Get wave height range text
  const getWaveHeightText = (forecast) => {
    if (!forecast) return '0-0.3m';
    
    const min = Math.max(0, forecast.min);
    const max = forecast.max;
    
    if (min === max) {
      return `${min.toFixed(1)}m`;
    }
    
    return `${min.toFixed(1)}-${max.toFixed(1)}m`;
  };

  // Get visual indicator color based on wave height
  const getVisualIndicator = (forecast) => {
    if (!forecast) return ['bg-gray-300', 'bg-gray-300', 'bg-gray-300'];
    
    const avg = forecast.avg;
    
    if (avg >= 2.0) {
      // High waves - green center, orange sides
      return ['bg-orange-400', 'bg-green-500', 'bg-orange-400'];
    } else if (avg >= 1.0) {
      // Medium waves - all orange
      return ['bg-orange-400', 'bg-orange-400', 'bg-orange-400'];
    } else {
      // Low waves - all orange
      return ['bg-orange-400', 'bg-orange-400', 'bg-orange-400'];
    }
  };

  if (beachesLoading || loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center relative">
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
          <div className="flex items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-muted-foreground">Loading weekly forecast...</span>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
      <Navbar />
      <div className="min-h-screen relative">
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
        <div className="relative container mx-auto px-4 py-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Calendar className="w-8 h-8 text-primary" />
              <h1 className="text-3xl font-bold text-foreground">Weekly Surf Forecast</h1>
            </div>
            <p className="text-muted-foreground">
              Surf conditions for the next 7 days across all beaches
            </p>
          </div>

          {/* Forecast Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Waves className="w-5 h-5" />
                Beach Forecast Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  {/* Header Row */}
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-4 font-semibold text-foreground min-w-[150px]">
                        Beach
                      </th>
                      {days.map((day, index) => (
                        <th key={index} className="text-center p-4 font-semibold text-foreground min-w-[120px]">
                          <div className="flex flex-col">
                            <span className="text-sm">{day.dayName}</span>
                            <span className="text-xs text-muted-foreground">{day.dayNumber}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  
                  {/* Beach Rows */}
                  <tbody>
                    {displayedBeaches.map((beach, index) => (
                      <tr 
                        key={beach.id} 
                        className="border-b hover:bg-muted/50 transition-all duration-300"
                        style={{
                          animationDelay: `${index * 50}ms`,
                          animation: 'fadeInUp 0.3s ease-out forwards'
                        }}
                      >
                        {/* Beach Name */}
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium text-foreground">{beach.name}</span>
                          </div>
                        </td>
                        
                        {/* Daily Forecasts */}
                        {days.map((day, dayIndex) => {
                          const forecast = getForecastForDay(beach.id, dayIndex);
                          const waveText = getWaveHeightText(forecast);
                          const indicators = getVisualIndicator(forecast);
                          
                          return (
                            <td key={dayIndex} className="p-4 text-center">
                              <div className="space-y-2">
                                {/* Wave Height Text */}
                                <div className="text-sm font-medium text-foreground">
                                  {waveText}
                                </div>
                                
                                {/* Visual Indicator */}
                                <div className="flex justify-center">
                                  <div className="flex gap-1">
                                    {indicators.map((color, i) => (
                                      <div
                                        key={i}
                                        className={`w-2 h-2 rounded-sm ${color}`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Legend */}
          <Card className="mt-6">
            <CardContent className="pt-6">
              <div className="flex items-center justify-center gap-8 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-400 rounded-sm"></div>
                  <span className="text-muted-foreground">Normal conditions</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-500 rounded-sm"></div>
                  <span className="text-muted-foreground">Great surf conditions</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Button */}
          <div className="mt-8 text-center">
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => setShowAllBeaches(!showAllBeaches)}
              className="transition-all duration-300"
            >
              {showAllBeaches ? 'Show Less' : 'View All Forecasts'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Forecast;
