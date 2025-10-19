import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Slider } from '../components/ui/slider';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/use-toast';
import apiService from '../services/api';
import waterBackground from '../assets/water1.jpg';
import { User, Lock, Calendar, Mail, Crown, Loader2, Waves, Wind, Thermometer, Settings } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profileData, setProfileData] = useState({
    email: '',
    fullName: '',
    role: '',
    dateJoined: ''
  });
  const [loading, setLoading] = useState(true);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [preferencesLoading, setPreferencesLoading] = useState(false);

  // Forms
  const [fullName, setFullName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Surf Preferences State
  const [waveHeight, setWaveHeight] = useState([0.5, 3.5]);
  const [waveHeightAny, setWaveHeightAny] = useState(false);

  const [windSpeed, setWindSpeed] = useState([0, 50]);
  const [windSpeedAny, setWindSpeedAny] = useState(true);

  const [temperature, setTemperature] = useState([15, 30]);
  const [temperatureAny, setTemperatureAny] = useState(true);

  // Load user data
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const response = await apiService.getMe();
        if (response.ok) {
          const userData = response.data;
          setProfileData(userData);
          setFullName(userData.fullName || '');
          
          // Load preferences
          if (userData.preferences) {
            // Wave Height
            if (userData.preferences.waveHeight) {
              setWaveHeight([
                userData.preferences.waveHeight.min || 0.5,
                userData.preferences.waveHeight.max || 3.5
              ]);
              setWaveHeightAny(userData.preferences.waveHeight.any || false);
            }
            
            // Wind Speed
            if (userData.preferences.windSpeed) {
              setWindSpeed([
                userData.preferences.windSpeed.min || 0,
                userData.preferences.windSpeed.max || 50
              ]);
              setWindSpeedAny(userData.preferences.windSpeed.any !== false);
            }
            
            // Temperature
            if (userData.preferences.temperature) {
              setTemperature([
                userData.preferences.temperature.min || 15,
                userData.preferences.temperature.max || 30
              ]);
              setTemperatureAny(userData.preferences.temperature.any !== false);
            }
          }
        } else {
          toast({
            title: "Error loading profile",
            description: "Failed to load your profile information",
            variant: "destructive"
          });
        }
      } catch (err) {
        console.error('Error loading user data:', err);
        toast({
          title: "Error loading profile",
          description: "Failed to load your profile information",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    loadUserData();
  }, [toast]);

  // Update profile
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdateLoading(true);

    try {
      const response = await apiService.updateMe(fullName);
      if (response.ok) {
        setProfileData(prev => ({ ...prev, fullName }));
        toast({
          title: "Profile updated",
          description: "Your profile has been updated successfully"
        });
      } else {
        toast({
          title: "Update failed",
          description: "Failed to update your profile",
          variant: "destructive"
        });
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      toast({
        title: "Update failed",
        description: "Failed to update your profile",
        variant: "destructive"
      });
    } finally {
      setUpdateLoading(false);
    }
  };

  // Change password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Password mismatch",
        description: "New passwords do not match",
        variant: "destructive"
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters",
        variant: "destructive"
      });
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await apiService.changePassword(currentPassword, newPassword);
      if (response.ok) {
        toast({
          title: "Password changed",
          description: "Your password has been changed successfully"
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast({
          title: "Password change failed",
          description: "Current password is incorrect",
          variant: "destructive"
        });
      }
    } catch (err) {
      console.error('Error changing password:', err);
      if (err.response?.status === 401) {
        toast({
          title: "Password change failed",
          description: "Current password is incorrect",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Password change failed",
          description: "Failed to change your password",
          variant: "destructive"
        });
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  // Save preferences
  const handleSavePreferences = async () => {
    // Client-side validation
    if (!waveHeightAny && waveHeight[0] >= waveHeight[1]) {
      toast({
        title: "Validation Error",
        description: "Minimum wave height must be less than maximum",
        variant: "destructive"
      });
      return;
    }

    if (!windSpeedAny && windSpeed[0] >= windSpeed[1]) {
      toast({
        title: "Validation Error",
        description: "Minimum wind speed must be less than maximum",
        variant: "destructive"
      });
      return;
    }

    if (!temperatureAny && temperature[0] >= temperature[1]) {
      toast({
        title: "Validation Error",
        description: "Minimum temperature must be less than maximum",
        variant: "destructive"
      });
      return;
    }

    setPreferencesLoading(true);

    try {
      const preferences = {
        waveHeight: {
          min: waveHeight[0],
          max: waveHeight[1],
          any: waveHeightAny
        },
        windSpeed: {
          min: windSpeed[0],
          max: windSpeed[1],
          any: windSpeedAny
        },
        temperature: {
          min: temperature[0],
          max: temperature[1],
          any: temperatureAny
        }
      };

      const response = await apiService.updateMe(undefined, preferences);
      if (response.ok) {
        setProfileData(prev => ({ ...prev, preferences: response.data.preferences }));
        toast({
          title: "Preferences Saved",
          description: "Your surf preferences have been updated successfully",
          duration: 3000
        });
      } else {
        toast({
          title: "Save Failed",
          description: "Failed to save your preferences",
          variant: "destructive"
        });
      }
    } catch (err) {
      console.error('Error saving preferences:', err);
      toast({
        title: "Save Failed",
        description: err.response?.data?.error?.message || "Failed to save your preferences",
        variant: "destructive"
      });
    } finally {
      setPreferencesLoading(false);
    }
  };

  // Helper function for wind direction name
  const getWindDirectionName = (degrees) => {
    if (degrees >= 337.5 || degrees < 22.5) return 'N';
    if (degrees >= 22.5 && degrees < 67.5) return 'NE';
    if (degrees >= 67.5 && degrees < 112.5) return 'E';
    if (degrees >= 112.5 && degrees < 157.5) return 'SE';
    if (degrees >= 157.5 && degrees < 202.5) return 'S';
    if (degrees >= 202.5 && degrees < 247.5) return 'SW';
    if (degrees >= 247.5 && degrees < 292.5) return 'W';
    if (degrees >= 292.5 && degrees < 337.5) return 'NW';
    return '';
  };

  if (loading) {
    return (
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
        <Navbar />
        <div className="container mx-auto px-4 md:px-6 py-8">
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading profile...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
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
      <div className="relative">
        <Navbar />
      
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-ocean-light/20 via-wave-foam to-background border-b border-border">
        <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
          <div className="flex items-center gap-3 mb-2">
            <User className="w-8 h-8 text-primary" />
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">Your Profile</h1>
          </div>
          <p className="text-muted-foreground">Manage your account settings and preferences</p>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">
          
          {/* Profile Overview Card */}
          <Card className="rounded-2xl border-border bg-card shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <User className="w-5 h-5 text-primary" />
                Profile Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <div>
                  <Label className="text-xs text-muted-foreground">Email</Label>
                  <p className="text-sm font-medium">{profileData.email}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <User className="w-4 h-4 text-muted-foreground" />
                <div>
                  <Label className="text-xs text-muted-foreground">Full Name</Label>
                  <p className="text-sm font-medium">{profileData.fullName || 'Not provided'}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                {profileData.role === 'Admin' ? (
                  <Crown className="w-4 h-4 text-sunset" />
                ) : (
                  <User className="w-4 h-4 text-muted-foreground" />
                )}
                <div>
                  <Label className="text-xs text-muted-foreground">Role</Label>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{profileData.role}</p>
                    <Badge 
                      variant={profileData.role === 'Admin' ? 'default' : 'secondary'}
                      className="text-xs rounded-full"
                    >
                      {profileData.role}
                    </Badge>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div>
                  <Label className="text-xs text-muted-foreground">Member Since</Label>
                  <p className="text-sm font-medium">
                    {profileData.dateJoined ? new Date(profileData.dateJoined).toLocaleDateString() : 'Not available'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Update Profile Form */}
          <Card className="rounded-2xl border-border bg-card shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <User className="w-5 h-5 text-primary" />
                Update Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-sm font-medium">
                    Full Name
                  </Label>
                  <Input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    required
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full rounded-xl transition-all hover:shadow-md"
                  disabled={updateLoading}
                >
                  {updateLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Updating...
                    </>
                  ) : (
                    'Update Profile'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Change Password Form */}
          <Card className="rounded-2xl border-border bg-card shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <Lock className="w-5 h-5 text-primary" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword" className="text-sm font-medium">
                    Current Password
                  </Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    required
                  />
                </div>
                
                <Separator className="my-4" />
                
                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-sm font-medium">
                    New Password
                  </Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Password must be at least 6 characters
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm font-medium">
                    Confirm Password
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    required
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full rounded-xl transition-all hover:shadow-md"
                  disabled={passwordLoading}
                >
                  {passwordLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Changing...
                    </>
                  ) : (
                    'Change Password'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Surf Preferences */}
          <Card className="xl:col-span-1 lg:col-span-2 rounded-2xl border-border bg-card shadow-sm hover:shadow-md transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <Settings className="w-5 h-5 text-primary" />
                Surf Preferences
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Set your ideal surf conditions - you'll receive notifications when conditions match
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              
              {/* Wave Height */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Waves className="w-4 h-4 text-primary" />
                    <Label className="text-sm font-medium">Wave Height (m)</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="waveHeightAny"
                      checked={waveHeightAny}
                      onChange={(e) => setWaveHeightAny(e.target.checked)}
                      className="rounded"
                    />
                    <Label htmlFor="waveHeightAny" className="text-xs text-muted-foreground cursor-pointer">
                      Any
                    </Label>
                  </div>
                </div>
                
                {!waveHeightAny && (
                  <div className="px-3">
                    <Slider
                      value={waveHeight}
                      onValueChange={setWaveHeight}
                      max={3.5}
                      min={0.5}
                      step={0.1}
                      className="w-full [&_[role=slider]]:rotate-180"
                      dir="ltr"
                      disabled={waveHeightAny}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{waveHeight[0].toFixed(1)}m</span>
                      <span>{waveHeight[1].toFixed(1)}m</span>
                    </div>
                  </div>
                )}
                {waveHeightAny && (
                  <p className="text-xs text-muted-foreground text-center">Any wave height is suitable</p>
                )}
              </div>

              <Separator />

              {/* Wind Speed */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wind className="w-4 h-4 text-primary" />
                    <Label className="text-sm font-medium">Wind Speed (km/h)</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="windSpeedAny"
                      checked={windSpeedAny}
                      onChange={(e) => setWindSpeedAny(e.target.checked)}
                      className="rounded"
                    />
                    <Label htmlFor="windSpeedAny" className="text-xs text-muted-foreground cursor-pointer">
                      Any
                    </Label>
                  </div>
                </div>
                
                {!windSpeedAny && (
                  <div className="px-3">
                    <Slider
                      value={windSpeed}
                      onValueChange={setWindSpeed}
                      max={50}
                      min={0}
                      step={5}
                      className="w-full [&_[role=slider]]:rotate-180"
                      dir="ltr"
                      disabled={windSpeedAny}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{windSpeed[0]} km/h</span>
                      <span>{windSpeed[1]} km/h</span>
                    </div>
                  </div>
                )}
                {windSpeedAny && (
                  <p className="text-xs text-muted-foreground text-center">Any wind speed is suitable</p>
                )}
              </div>

              <Separator />

              {/* Temperature */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-primary" />
                    <Label className="text-sm font-medium">Temperature (°C)</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="temperatureAny"
                      checked={temperatureAny}
                      onChange={(e) => setTemperatureAny(e.target.checked)}
                      className="rounded"
                    />
                    <Label htmlFor="temperatureAny" className="text-xs text-muted-foreground cursor-pointer">
                      Any
                    </Label>
                  </div>
                </div>
                
                {!temperatureAny && (
                  <div className="px-3">
                    <Slider
                      value={temperature}
                      onValueChange={setTemperature}
                      max={35}
                      min={10}
                      step={1}
                      className="w-full [&_[role=slider]]:rotate-180"
                      dir="ltr"
                      disabled={temperatureAny}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{temperature[0]}°C</span>
                      <span>{temperature[1]}°C</span>
                    </div>
                  </div>
                )}
                {temperatureAny && (
                  <p className="text-xs text-muted-foreground text-center">Any temperature is suitable</p>
                )}
              </div>

              <Separator />

              {/* Save Button */}
              <Button 
                onClick={handleSavePreferences}
                className="w-full rounded-xl transition-all hover:shadow-md"
                disabled={preferencesLoading}
              >
                {preferencesLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Settings className="w-4 h-4 mr-2" />
                    Save Preferences
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
          
        </div>
      </div>
    </div>
    </div>
  );
};

export default Profile;