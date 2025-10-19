import React from "react";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { Waves, Menu, LogOut, User, Bell } from "lucide-react";
import { toast } from "sonner";
import { apiService } from "@/services/api";

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();
  const isAdmin = user?.role === 'Admin';

  // טעינת ספירת התראות לא נקראות
  useEffect(() => {
    const loadUnreadCount = async () => {
      if (!isAuthenticated) {
        setUnreadCount(0);
        return;
      }
      
      try {
        const response = await apiService.getUnreadCount();
        if (response.ok) {
          setUnreadCount(response.data.unreadCount);
        }
      } catch (error) {
        console.error('Failed to load unread count:', error);
      }
    };

    loadUnreadCount();

    // עדכון כל 30 שניות
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/");
    } catch {
      /* error handled */
    }
  };

  const handleFavouritesClick = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to view your favourites');
      navigate('/signin');
      return;
    }
    navigate('/favourites');
  };

  const navigationItems = [
    { name: "Beaches", href: "/" },
    { name: "Forecast", href: "/forecast" },
    { name: "Favourites", href: "/favourites" },
    ...(isAdmin ? [{ name: "Dashboard", href: "/admin/dashboard" }] : [])
  ];

  const displayName = (user?.fullName || user?.name || "User").trim();

  const Avatar = () => (
    <div className="w-8 h-8 rounded-full bg-gradient-ocean flex items-center justify-center text-white text-sm font-medium uppercase">
      {displayName[0].toUpperCase()}
    </div>
  );

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-border/50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
          >
            <Waves className="w-8 h-8 text-primary animate-wave" />
            <span className="ml-2 text-2xl font-bold bg-gradient-ocean bg-clip-text text-transparent">
              SurfingPoint
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center space-x-8">
            {navigationItems.map((item) => (
              item.name === "Favourites" ? (
                <button
                  key={item.name}
                  onClick={handleFavouritesClick}
                  className="text-foreground hover:text-primary transition-colors font-medium"
                >
                  {item.name}
                </button>
              ) : (
                <Link
                  key={item.name}
                  to={item.href}
                  className="text-foreground hover:text-primary transition-colors font-medium"
                >
                  {item.name}
                </Link>
              )
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center space-x-4">
            {!isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <Button variant="ghost" onClick={() => navigate("/signin")}>Sign In</Button>
                <Button variant="surf" onClick={() => navigate("/signup")}>Sign Up</Button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                {/* Notifications Bell */}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => navigate("/notifications")}
                  className="relative"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 text-xs"
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Badge>
                  )}
                </Button>
                
                <Button variant="ghost" size="sm" onClick={() => navigate("/profile")}>
                  <User className="w-4 h-4 mr-2" /> Profile
                </Button>
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  <LogOut className="w-4 h-4 mr-2" /> Sign Out
                </Button>
                <span className="text-sm font-medium text-foreground">{displayName}</span>
              </div>
            )}
          </div>

          {/* Mobile hamburger */}
          <div className="md:hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <div className="flex flex-col space-y-6 mt-6">
                  <div className="flex items-center space-x-2 pb-4 border-b border-border">
                    <Waves className="w-6 h-6 text-primary animate-wave" />
                    <span className="text-xl font-bold bg-gradient-ocean bg-clip-text text-transparent">
                      SurfingPoint
                    </span>
                  </div>

                  {/* Links */}
                  <div className="flex flex-col space-y-4">
                    {navigationItems.map((item) => (
                      item.name === "Favourites" ? (
                        <button
                          key={item.name}
                          onClick={(e) => {handleFavouritesClick(e); setIsOpen(false);}}
                          className="text-lg font-medium text-foreground hover:text-primary transition-colors text-left"
                        >
                          {item.name}
                        </button>
                      ) : (
                        <Link
                          key={item.name}
                          to={item.href}
                          className="text-lg font-medium text-foreground hover:text-primary transition-colors"
                          onClick={() => setIsOpen(false)}
                        >
                          {item.name}
                        </Link>
                      )
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col space-y-3 pt-4 border-t border-border">

                    {!isAuthenticated ? (
                      <>
                        <Button variant="ghost" className="w-full justify-start" onClick={() => {navigate("/signin"); setIsOpen(false);}}>Sign In</Button>
                        <Button variant="surf" className="w-full" onClick={() => {navigate("/signup"); setIsOpen(false);}}>Sign Up</Button>
                      </>
                    ) : (
                      <>
                        <div className="px-3 py-2 text-sm font-medium text-foreground">
                          <span className="text-sm text-foreground">{displayName}</span>
                        </div>
                        
                        {/* Notifications (Mobile) */}
                        <Button 
                          variant="ghost" 
                          className="w-full justify-start relative" 
                          onClick={() => {navigate("/notifications"); setIsOpen(false);}}
                        >
                          <Bell className="w-4 h-4 mr-2" /> 
                          Notifications
                          {unreadCount > 0 && (
                            <Badge 
                              variant="destructive" 
                              className="ml-auto h-5 min-w-5 flex items-center justify-center p-0 text-xs"
                            >
                              {unreadCount > 9 ? '9+' : unreadCount}
                            </Badge>
                          )}
                        </Button>
                        
                        <Button variant="ghost" className="w-full justify-start" onClick={() => {navigate("/profile"); setIsOpen(false);}}>
                          <User className="w-4 h-4 mr-2" /> Profile
                        </Button>
                        <Button variant="ghost" className="w-full justify-start" onClick={() => {handleSignOut(); setIsOpen(false);}}>
                          <LogOut className="w-4 h-4 mr-2" /> Sign Out
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
};