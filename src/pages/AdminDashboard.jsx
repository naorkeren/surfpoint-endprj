import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import apiService from '@/services/api';
import { 
  Users, 
  MapPin, 
  Activity, 
  TrendingUp, 
  Loader2,
  Crown,
  AlertTriangle
} from 'lucide-react';
import AdminUsers from '@/components/admin/AdminUsers';
import AdminBeaches from '@/components/admin/AdminBeaches';
import AdminReports from '@/components/admin/AdminReports';
import AdminStats from '@/components/admin/AdminStats';
import waterBackground from '@/assets/water1.jpg';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    // בדיקה שהמשתמש הוא Admin
    if (!user) {
      navigate('/signin');
      return;
    }

    // לצורך פיתוח: בדיקה פשוטה של role
    // בפרודקשן כדאי לבדוק זאת גם בצד השרת
    const checkAdminAccess = async () => {
      try {
        const response = await apiService.getAdminStats();
        if (response.ok) {
          setStats(response.data);
        }
      } catch (error) {
        if (error.response?.status === 403) {
          navigate('/');
        }
      } finally {
        setLoading(false);
      }
    };

    checkAdminAccess();
  }, [user, navigate]);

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
        <div className="relative flex items-center justify-center h-screen">
          <div className="flex items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span>Loading dashboard...</span>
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
      
      <Navbar />
      
      <div className="relative container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Crown className="w-8 h-8 text-yellow-500" />
            <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          </div>
          <p className="text-muted-foreground">
            Manage users, beaches, and system settings
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview">
              <Activity className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users className="w-4 h-4 mr-2" />
              Users
            </TabsTrigger>
            <TabsTrigger value="beaches">
              <MapPin className="w-4 h-4 mr-2" />
              Beaches
            </TabsTrigger>
            <TabsTrigger value="reports">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Reports
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <AdminStats stats={stats} />
          </TabsContent>

          <TabsContent value="users">
            <AdminUsers />
          </TabsContent>

          <TabsContent value="beaches">
            <AdminBeaches />
          </TabsContent>

          <TabsContent value="reports">
            <AdminReports />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;

