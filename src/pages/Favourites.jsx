import React, { useEffect } from 'react';
import { useFavourites } from '../hooks/useFavourites';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { FavouriteButtonSmall } from '../components/FavouriteButton';
import { cldImgMedium } from '@/lib/cloudinary';
import { Navbar } from '../components/Navbar';
import waterBackground from '@/assets/water1.jpg';
import BeachRating from '@/components/BeachRating';
import { 
  MapPin, 
  Waves, 
  Wind, 
  Camera, 
  Clock,
  Heart,
  Plus,
  Star
} from 'lucide-react';

const FavouriteCard = ({ favourite, onNavigate }) => {
  const { beach, addedAt } = favourite;
  
  const handleClick = () => {
    onNavigate(favourite.beachId);
  };

  return (
    <Card className="group cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 overflow-hidden">
      <div className="relative h-32 sm:h-40 overflow-hidden" onClick={handleClick}>
        <img
          src={beach?.image?.publicId ? cldImgMedium(beach.image.publicId) : (beach.image?.url || '/placeholder.svg')}
          alt={`${beach.name} - Beach photo`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          onError={(e) => {
            e.target.src = '/placeholder.svg';
          }}
        />
        
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        
        {/* Favourite button */}
        <div className="absolute top-2 left-2 z-10">
          <FavouriteButtonSmall 
            beachId={favourite.beachId}
            beachName={beach.name}
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30"
          />
        </div>
        
        {/* Camera indicator */}
        {beach.hasCamera && (
          <div className="absolute top-2 right-2">
            <Badge className="bg-blue-500 text-white border-0 text-xs flex items-center gap-1">
              <Camera className="w-3 h-3" />
              Live
            </Badge>
          </div>
        )}
        
        {/* Beach name overlay */}
        <div className="absolute bottom-2 left-2">
          <h3 className="font-semibold text-white text-sm sm:text-base drop-shadow-md">
            {beach.name}
          </h3>
        </div>
      </div>

      <CardContent className="p-4" onClick={handleClick}>
        <div className="space-y-3">
          {/* Location and region */}
          <div className="space-y-1">
            {beach.location && (
              <div className="flex items-center gap-1 text-gray-600 text-sm">
                <MapPin className="w-4 h-4" />
                <span>{beach.location}</span>
              </div>
            )}
            
            {beach.region && (
              <Badge variant="outline" className="text-xs">
                {beach.region}
              </Badge>
            )}
          </div>
          
          {/* Beach Stats */}
          <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground mb-2">
            <div className="flex items-center gap-3">
              {beach.latestForecast?.waveHeight && (
                <div className="flex items-center gap-1">
                  <Waves className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>{beach.latestForecast.waveHeight}m</span>
                </div>
              )}
              {beach.latestForecast?.windSpeed && (
                <div className="flex items-center gap-1">
                  <Wind className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>{Math.round(beach.latestForecast.windSpeed)} km/h</span>
                </div>
              )}
            </div>
            
            <BeachRating beach={beach} size="sm" showCount={true} />
          </div>

          {/* Latest Report */}
          {beach.latestReport && (
            <div className="mb-2 p-2 bg-muted/50 rounded text-xs">
              <div className="font-medium text-muted-foreground mb-1">
                Latest report:
              </div>
              <div className="text-foreground line-clamp-1">
                {beach.latestReport.text || beach.latestReport.reportText}
              </div>
            </div>
          )}

          {/* Description */}
          {beach.description && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {beach.description}
            </p>
          )}
          
          {/* Added date */}
          <div className="flex items-center gap-1 text-xs text-gray-500 pt-2 border-t">
            <Clock className="w-3 h-3" />
            <span>Added: {new Date(addedAt).toLocaleDateString('en-US')}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const FavouriteSkeleton = () => (
  <Card>
    <div className="h-32 sm:h-40 bg-gray-200 animate-pulse" />
    <CardContent className="p-4">
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </CardContent>
  </Card>
);

export default function Favourites() {
  const { favourites, loading, loadFavourites } = useFavourites();
  const navigate = useNavigate();

  useEffect(() => {
    loadFavourites();
  }, [loadFavourites]);

  const handleNavigateToBeach = (beachId) => {
    navigate(`/beach/${beachId}`);
  };

  const handleNavigateToBeaches = () => {
    navigate('/');
  };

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
      <div className="relative">
        <Navbar />
        <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* Header */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Star className="h-6 w-6 text-yellow-500 fill-current" />
                <span className="text-xl font-bold">My Favourites</span>
              </div>
              
              {favourites.length > 0 && (
                <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                  {favourites.length} beaches
                </Badge>
              )}
            </div>
            
            <Button 
              variant="outline" 
              onClick={handleNavigateToBeaches}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Beaches
            </Button>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }, (_, i) => (
            <FavouriteSkeleton key={i} />
          ))}
        </div>
      ) : favourites.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                <Heart className="h-8 w-8 text-gray-400" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  No favourite beaches yet
                </h3>
                <p className="text-gray-600 max-w-md">
                  Start starring beaches to get notifications about ideal surfing conditions
                  and access them quickly from here.
                </p>
              </div>
              
              <Button 
                onClick={handleNavigateToBeaches}
                className="flex items-center gap-2 mt-4"
              >
                <Plus className="h-4 w-4" />
                Discover Beaches
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Quick stats */}
          <div className="grid grid-cols-1 gap-4 mb-8">
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{favourites.length}</div>
                <div className="text-sm text-gray-600">Favourite beaches</div>
              </CardContent>
            </Card>
          </div>

          {/* Favourites grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favourites.map((favourite) => (
              <FavouriteCard
                key={favourite._id}
                favourite={favourite}
                onNavigate={handleNavigateToBeach}
              />
            ))}
          </div>
        </>
      )}
        </div>
      </div>
    </div>
  );
}
