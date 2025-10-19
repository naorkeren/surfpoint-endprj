import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BeachCard } from "@/components/BeachCard.jsx";
import { Navbar } from "@/components/Navbar";
import { MapPin, Waves, Loader2, Search } from "lucide-react";
import { useBeaches } from "@/hooks/useBeaches";
import { Input } from "@/components/ui/input";
import heroImage from "@/assets/wave2.jpg";
import waterBackground from "@/assets/water1.jpg";
import { useState } from "react";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const Index = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const {
    data: beaches = [],
    isLoading,
    error
  } = useBeaches();
  const handleBeachClick = beachId => {
    navigate(`/beach/${beachId}`);
  };
  const handleLocationSearch = () => {
    navigate("/map");
  };

  // Filter beaches based on search term and sort by rating
  const filteredBeaches = (searchTerm.trim() === "" 
    ? beaches 
    : beaches.filter(beach => 
        beach.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        beach.region.toLowerCase().includes(searchTerm.toLowerCase())
      ))
    .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
  return /*#__PURE__*/_jsxs("div", {
    className: "min-h-screen",
    children: [/*#__PURE__*/_jsx(Navbar, {}), /*#__PURE__*/_jsxs("div", {
      className: "relative h-[400px] sm:h-[450px] md:h-[500px] overflow-hidden",
      children: [/*#__PURE__*/_jsx("img", {
        src: heroImage,
        alt: "Perfect surf waves",
        className: "w-full h-full object-cover"
      }), /*#__PURE__*/_jsx("div", {
        className: "absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent"
      }), /*#__PURE__*/_jsx("div", {
        className: "absolute inset-0 flex items-center justify-center pt-16 sm:pt-0",
        children: /*#__PURE__*/_jsxs("div", {
          className: "text-center text-white space-y-4 sm:space-y-6 max-w-4xl px-4",
          children: [/*#__PURE__*/_jsxs("div", {
            className: "flex items-center justify-center mb-2 sm:mb-4",
            children: [/*#__PURE__*/_jsx(Waves, {
              className: "w-6 h-6 sm:w-8 sm:h-8 mr-2 sm:mr-3 animate-wave text-ocean-light"
            }), /*#__PURE__*/_jsx("h1", {
              className: "text-4xl sm:text-5xl md:text-6xl font-bold",
              children: "SurfingPoint"
            })]
          }), /*#__PURE__*/_jsx("p", {
            className: "text-lg sm:text-xl md:text-2xl text-ocean-light/90 mb-6 sm:mb-8",
            children: "Your Surf Companion"
          }),           /*#__PURE__*/_jsx("div", {
            className: "flex flex-col sm:flex-row gap-4 justify-center items-center max-w-lg mx-auto",
            children: /*#__PURE__*/_jsxs(Button, {
              variant: "wave",
              size: "lg",
              className: "w-full sm:w-auto text-sm sm:text-base px-6 py-2 sm:px-8 sm:py-3",
              onClick: handleLocationSearch,
              children: [/*#__PURE__*/_jsx(MapPin, {
                className: "w-4 h-4 mr-2"
              }), "Find Beaches Near Me"]
            })
          })]
        })
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "relative",
      children: [/*#__PURE__*/_jsx("div", {
        className: "h-px bg-white/30"
      }), /*#__PURE__*/_jsxs("div", {
        className: "absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10",
        children: /*#__PURE__*/_jsxs("div", {
          className: "bg-white/90 backdrop-blur-sm rounded-full px-24 py-1 shadow-lg border border-white/50",
          children: [/*#__PURE__*/_jsxs("div", {
            className: "flex items-center gap-3",
            children: [/*#__PURE__*/_jsx(Search, {
              className: "w-5 h-5 text-gray-500"
            }), /*#__PURE__*/_jsx("input", {
              type: "text",
              placeholder: "Search for your beach",
              className: "border-0 bg-transparent focus:ring-0 focus:outline-none text-lg placeholder:text-gray-500 w-full",
              value: searchTerm,
              onChange: (e) => {
                setSearchTerm(e.target.value);
              }
            })]
          })]
        })
      })]
    }), /*#__PURE__*/_jsxs("div", {
      className: "relative",
      style: {
        backgroundImage: `url(${waterBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      },
      children: [/*#__PURE__*/_jsx("div", {
        className: "absolute inset-0 bg-black/20"
      }), /*#__PURE__*/_jsxs("div", {
        className: "relative container mx-auto px-4 py-8 sm:py-10",
        children: [isLoading && /*#__PURE__*/_jsxs("div", {
        className: "flex items-center justify-center py-12",
        children: [/*#__PURE__*/_jsx(Loader2, {
          className: "w-8 h-8 animate-spin text-primary"
        }), /*#__PURE__*/_jsx("span", {
          className: "ml-2 text-white",
          children: "Loading beaches..."
        })]
      }), error && /*#__PURE__*/_jsxs("div", {
        className: "text-center py-8 sm:py-12",
        children: [/*#__PURE__*/_jsx(Waves, {
          className: "w-12 h-12 sm:w-16 sm:h-16 mx-auto text-destructive mb-3 sm:mb-4"
        }), /*#__PURE__*/_jsx("h3", {
          className: "text-lg sm:text-xl font-semibold text-white mb-2",
          children: "Failed to load beaches"
        }), /*#__PURE__*/_jsx("p", {
          className: "text-sm sm:text-base text-white/80 px-4",
          children: "Please check your connection and try again"
        })]
            }), !isLoading && !error && /*#__PURE__*/_jsx("div", {
              className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-7xl mx-auto",
              children: filteredBeaches.map(beach => /*#__PURE__*/_jsx(BeachCard, {
                beach: {
                  ...beach,
                  date: new Date(beach.lastUpdated).toLocaleString()
                },
                onClick: handleBeachClick
              }, beach.id))
            }), !isLoading && !error && filteredBeaches.length === 0 && searchTerm.trim() !== "" && /*#__PURE__*/_jsxs("div", {
              className: "text-center py-8 sm:py-12",
              children: [/*#__PURE__*/_jsx(Waves, {
                className: "w-12 h-12 sm:w-16 sm:h-16 mx-auto text-muted-foreground mb-3 sm:mb-4"
              }), /*#__PURE__*/_jsx("h3", {
                className: "text-lg sm:text-xl font-semibold text-white mb-2",
                children: "No beaches found"
              }), /*#__PURE__*/_jsx("p", {
                className: "text-sm sm:text-base text-white/80 px-4",
                children: `No beaches found matching "${searchTerm}". Try a different search term.`
              })]
            }), !isLoading && !error && beaches.length === 0 && /*#__PURE__*/_jsxs("div", {
              className: "text-center py-8 sm:py-12",
              children: [/*#__PURE__*/_jsx(Waves, {
                className: "w-12 h-12 sm:w-16 sm:h-16 mx-auto text-muted-foreground mb-3 sm:mb-4"
              }), /*#__PURE__*/_jsx("h3", {
                className: "text-lg sm:text-xl font-semibold text-white mb-2",
                children: "No beaches found"
              }), /*#__PURE__*/_jsx("p", {
                className: "text-sm sm:text-base text-white/80 px-4",
                children: "Try adjusting your search or explore beaches near you"
              })]
            })]
          })]
        })]
      });
};
export default Index;