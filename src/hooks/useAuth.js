import { useState, useEffect, createContext, useContext } from 'react';
import apiService from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { jsx as _jsx } from "react/jsx-runtime";

const AuthContext = createContext(undefined);
//מספק מידע על המשתמש המחובר לכל חלקי האפליקציה באמצעות React Context.
export const AuthProvider = ({
  children
}) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();
  const {
    toast
  } = useToast();
  //מפענחת טוקן ומוציאה ממנו את פרטי המשתמש.
  //מקבלת טוקן ומייל לגיבוי מחזירה אובייקט משתמש
  const parseUserFromToken = (token, fallbackEmail = "") => {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      const rawName = payload.name || payload.email || fallbackEmail;
      const cleanName = rawName.includes('@') ? rawName.split('@')[0] : rawName;
      return {
        id: payload.sub,
        name: cleanName,
        role: payload.role
      };
    } catch {
      return { name: fallbackEmail };
    }
  };
//טוענת את המשתמש המחובר בלוקלסטורג' בזמן טעינה ראשונית.
//לא מקבלת כלום לא מחזירה כלום
  const refresh = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setIsLoading(false);
      return;
    }
    const userObj = parseUserFromToken(token);
    setUser(userObj);
    setIsLoading(false);
  };
//התחברות של המשתמש.
//מקבלת מייל וסיסמא מחזירה כלום או שגיאה
  const signIn = async (email, password) => {
    try {
      const { token } = await apiService.signIn(email, password);
      const userObj = parseUserFromToken(token, email);
      
      // ניקוי cache אחרי קבלת הטוקן החדש
      queryClient.clear();
      
      setUser(userObj);
      
      // רענון נתונים עם הטוקן החדש
      queryClient.invalidateQueries();
      
      toast({
        title: "Welcome back!",
        description: "You've successfully signed in."
      });
    } catch (error) {
      toast({
        title: "Sign in failed",
        description: error.response?.data?.message || "Invalid email or password",
        variant: "destructive"
      });
      throw error;
    }
  };
  //הירשמות של המשתמש.
  //מקבלת מייל וסיסמא מחזירה כלום או שגיאה
  const signUp = async data => {
    try {
      const { token } = await apiService.signUp(data);
      let userObj = parseUserFromToken(token, data.email);
      if (data.fullName) userObj = { ...userObj, name: data.fullName.trim() };
      
      // ניקוי cache אחרי קבלת הטוקן החדש
      queryClient.clear();
      
      setUser(userObj);
      
      // רענון נתונים עם הטוקן החדש
      queryClient.invalidateQueries();
      
      toast({
        title: "Welcome to SurfingPoint!",
        description: "Your account has been created successfully."
      });
    } catch (error) {
      toast({
        title: "Sign up failed",
        description: error.response?.data?.message || "Something went wrong. Please try again.",
        variant: "destructive"
      });
      throw error;
    }
  };
  //התנתקות של המשתמש.
  //לא מקבלת כלום מחזירה כלום או שגיאה
  const signOut = async () => {
    try {
      await apiService.signOut();
      
      // ניקוי מלא של כל ה-cache כדי שמשתמש חדש לא יראה נתונים של משתמש קודם
      queryClient.clear();
      
      // ניקוי localStorage
      localStorage.removeItem('authToken');
      
      setUser(null);
      toast({
        title: "Signed out",
        description: "You've been successfully signed out."
      });
    } catch (error) {
      // ניקוי cache גם במקרה של שגיאה
      queryClient.clear();
      localStorage.removeItem('authToken');
      setUser(null);
    }
  };
  //טוען את המשתמש המחובר בזמן טעינה ראשונית.מריץ את ריפראש
  useEffect(() => {
    refresh();
  }, []);
  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut,
    refresh
  };
  return _jsx(AuthContext.Provider, {
    value: value,
    children: children
  });
};
//מחזירה את המשתמש המחובר
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};