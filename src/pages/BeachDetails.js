import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Navbar } from "@/components/Navbar";
import { useBeach, useBeachForecasts } from "@/hooks/useBeaches";
import { ArrowLeft, Waves, Wind, Users, Clock, MapPin, AlertTriangle, Loader2, Camera, CameraOff, Thermometer, Star, Send, Flag, Play } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { apiService } from "@/services/api";
import { cldImgLarge } from "@/lib/cloudinary";
import waterBackground from "@/assets/water1.jpg";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const BeachDetails = () => {
  const {
    id
  } = useParams();
  const navigate = useNavigate();
  const {
    data: beach,
    isLoading,
    error
  } = useBeach(id || '');
  
  // קבלת תחזיות אמיתיות מ-Open-Meteo
  const {
    data: forecasts,
    isLoading: forecastsLoading,
    error: forecastsError
  } = useBeachForecasts(id, null, null, 24); // 24 תחזיות (24 שעות)
  
  // Reports functionality
  const { user } = useAuth();
  const [reportText, setReportText] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);

  // Load reports
  const loadReports = async () => {
    if (!id) return;
    
    try {
      setReportsLoading(true);
      const response = await apiService.api.get(`/reports?beachId=${id}&limit=10`);
      if (response.data.ok) {
        setReports(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setReportsLoading(false);
    }
  };

  // Submit new report
  const handleSubmitReport = async () => {
    if (!reportText.trim()) {
      toast.error('Please enter a report');
      return;
    }
    
    if (!user) {
      toast.error('Please sign in to post a report');
      navigate('/signin');
      return;
    }

    try {
      setReportLoading(true);
      const response = await apiService.api.post('/reports', {
        beachId: id,
        reportText: reportText.trim()
      });
      
      if (response.data.ok) {
        toast.success('Report posted successfully!');
        setReportText('');
        loadReports(); // Reload reports
      }
    } catch (error) {
      console.error('Failed to post report:', error);
      toast.error('Failed to post report');
    } finally {
      setReportLoading(false);
    }
  };

  // Load reports on component mount
  useEffect(() => {
    loadReports();
  }, [id]);
  if (isLoading) {
    return /*#__PURE__*/_jsxs("div", {
      className: "min-h-screen bg-background",
      children: [/*#__PURE__*/_jsx(Navbar, {}), /*#__PURE__*/_jsxs("div", {
        className: "flex items-center justify-center py-24",
        children: [/*#__PURE__*/_jsx(Loader2, {
          className: "w-8 h-8 animate-spin text-primary"
        }), /*#__PURE__*/_jsx("span", {
          className: "ml-2 text-muted-foreground",
          children: "Loading beach details..."
        })]
      })]
    });
  }
  if (error || !beach) {
    return /*#__PURE__*/_jsxs("div", {
      className: "min-h-screen bg-background",
      children: [/*#__PURE__*/_jsx(Navbar, {}), /*#__PURE__*/_jsxs("div", {
        className: "container mx-auto px-4 py-8",
        children: [/*#__PURE__*/_jsxs(Button, {
          variant: "ghost",
          onClick: () => navigate(-1),
          className: "mb-6 hover:bg-ocean-light/10",
          children: [/*#__PURE__*/_jsx(ArrowLeft, {
            className: "w-4 h-4 mr-2"
          }), "Back to Beaches"]
        }), /*#__PURE__*/_jsxs("div", {
          className: "text-center py-12",
          children: [/*#__PURE__*/_jsx(Waves, {
            className: "w-16 h-16 mx-auto text-destructive mb-4"
          }), /*#__PURE__*/_jsx("h3", {
            className: "text-xl font-semibold text-foreground mb-2",
            children: "Beach not found"
          }), /*#__PURE__*/_jsx("p", {
            className: "text-muted-foreground",
            children: "The beach you're looking for doesn't exist or couldn't be loaded."
          })]
        })]
      })]
    });
  }
  const crowdColors = {
    Low: "bg-emerald-500",
    Medium: "bg-sunset",
    High: "bg-destructive"
  };
  return /*#__PURE__*/_jsxs("div", {
    className: "min-h-screen relative",
    children: [/*#__PURE__*/_jsx("div", {
      className: "fixed inset-0 w-full h-full -z-10",
      style: {
        backgroundImage: `url(${waterBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }
    }), /*#__PURE__*/_jsx("div", {
      className: "absolute inset-0 bg-black/20"
    }), /*#__PURE__*/_jsx(Navbar, {}), /*#__PURE__*/_jsxs("div", {
      className: "relative container mx-auto px-4 py-4 sm:py-6",
      children: [/*#__PURE__*/_jsxs(Button, {
        variant: "ghost",
        onClick: () => navigate(-1),
        className: "mb-4 sm:mb-6 hover:bg-ocean-light/10 text-sm sm:text-base",
        children: [/*#__PURE__*/_jsx(ArrowLeft, {
          className: "w-4 h-4 mr-2"
        }), /*#__PURE__*/_jsx("span", {
          className: "hidden sm:inline",
          children: "Back to Beaches"
        }), /*#__PURE__*/_jsx("span", {
          className: "sm:hidden",
          children: "Back"
        })]
      }), /*#__PURE__*/_jsxs("div", {
        className: "relative h-64 sm:h-80 md:h-96 rounded-lg sm:rounded-xl overflow-hidden mb-6 sm:mb-8",
        children: [/*#__PURE__*/_jsx("img", {
          src: beach?.image?.publicId ? cldImgLarge(beach.image.publicId) : (beach.image?.url || beach.Image),
          alt: beach.Name,
          className: "w-full h-full object-cover"
        }), /*#__PURE__*/_jsx("div", {
          className: "absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
        }), /*#__PURE__*/_jsx("div", {
          className: "absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6",
          children: /*#__PURE__*/_jsxs("div", {
            className: "flex flex-col sm:flex-row sm:items-end justify-between gap-3",
            children: [/*#__PURE__*/_jsxs("div", {
              className: "text-white",
              children: [/*#__PURE__*/_jsx("h1", {
                className: "text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2",
                children: beach.Name
              }), /*#__PURE__*/_jsxs("div", {
                className: "flex items-center space-x-2 text-sm sm:text-base md:text-lg",
                children: [/*#__PURE__*/_jsx(MapPin, {
                  className: "w-4 h-4 sm:w-5 sm:h-5"
                }), /*#__PURE__*/_jsxs("span", {
                  children: beach.Location
                })]
              })]
            }), /*#__PURE__*/_jsxs("div", {
              className: "flex gap-2 self-start sm:self-auto",
              children: [/*#__PURE__*/_jsxs(Badge, {
                className: `${beach.liveCam?.isActive ? 'bg-emerald-500 hover:bg-emerald-600 cursor-pointer' : 'bg-gray-500'} text-white border-0 text-sm sm:text-base px-3 py-1.5 sm:px-4 sm:py-2 transition-colors`,
                onClick: beach.liveCam?.isActive ? () => window.open(beach.liveCam.streamUrl, '_blank') : undefined,
                children: [beach.liveCam?.isActive ? /*#__PURE__*/_jsx(Camera, {
                  className: "w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2"
                }) : /*#__PURE__*/_jsx(CameraOff, {
                  className: "w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2"
                }), /*#__PURE__*/_jsx("span", {
                  className: "hidden sm:inline",
                  children: beach.liveCam?.isActive ? "Live Camera" : "No Camera"
                }), /*#__PURE__*/_jsx("span", {
                  className: "sm:hidden",
                  children: beach.liveCam?.isActive ? "Live" : "Off"
                })]
              }), beach.crowdLevel && /*#__PURE__*/_jsxs(Badge, {
                className: `${crowdColors[beach.crowdLevel]} text-white border-0 text-sm sm:text-base px-3 py-1.5 sm:px-4 sm:py-2`,
                children: [/*#__PURE__*/_jsx(Users, {
                  className: "w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2"
                }), /*#__PURE__*/_jsxs("span", {
                  className: "hidden sm:inline",
                  children: [beach.crowdLevel, " Crowd"]
                }), /*#__PURE__*/_jsx("span", {
                  className: "sm:hidden",
                  children: beach.crowdLevel
                })]
              })]
            })]
          })
        })]
      }), /*#__PURE__*/_jsxs("div", {
        className: "grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8",
        children: [/*#__PURE__*/_jsxs("div", {
          className: "lg:col-span-2 space-y-6",
          children: [/*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsxs(CardTitle, {
                className: "flex items-center",
                children: [/*#__PURE__*/_jsx(Waves, {
                  className: "w-5 h-5 mr-2 text-primary"
                }), "Current Conditions"]
              })
            }), /*#__PURE__*/_jsxs(CardContent, {
              children: [/*#__PURE__*/_jsxs("div", {
                className: "grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6",
                children: [/*#__PURE__*/_jsxs("div", {
                  className: "text-center",
                  children: [/*#__PURE__*/_jsxs("div", {
                    className: "text-xl sm:text-2xl md:text-3xl font-bold text-primary mb-1",
                    children: [beach.latestForecast?.waveHeight || beach.WaveHeight || 'N/A', beach.latestForecast?.waveHeight || beach.WaveHeight ? 'm' : '']
                  }), /*#__PURE__*/_jsxs("div", {
                    className: "text-xs sm:text-sm text-muted-foreground flex flex-col sm:flex-row items-center justify-center",
                    children: [/*#__PURE__*/_jsx(Waves, {
                      className: "w-3 h-3 sm:w-4 sm:h-4 sm:mr-1 mb-1 sm:mb-0"
                    }), /*#__PURE__*/_jsx("span", {
                      className: "hidden sm:inline",
                      children: "Wave Height"
                    }), /*#__PURE__*/_jsx("span", {
                      className: "sm:hidden",
                      children: "Waves"
                    })]
                  })]
                }), /*#__PURE__*/_jsxs("div", {
                  className: "text-center",
                  children: [/*#__PURE__*/_jsxs("div", {
                    className: "text-xl sm:text-2xl md:text-3xl font-bold text-ocean-light mb-1",
                    children: [beach.latestForecast?.windSpeed || beach.WindSpeed || 'N/A', beach.latestForecast?.windSpeed || beach.WindSpeed ? ' km/h' : '']
                  }), /*#__PURE__*/_jsxs("div", {
                    className: "text-xs sm:text-sm text-muted-foreground flex flex-col sm:flex-row items-center justify-center",
                    children: [/*#__PURE__*/_jsx(Wind, {
                      className: "w-3 h-3 sm:w-4 sm:h-4 sm:mr-1 mb-1 sm:mb-0"
                    }), /*#__PURE__*/_jsx("span", {
                      className: "hidden sm:inline",
                      children: "Wind Speed"
                    }), /*#__PURE__*/_jsx("span", {
                      className: "sm:hidden",
                      children: "Wind"
                    })]
                  })]
                }), /*#__PURE__*/_jsxs("div", {
                  className: "text-center col-span-2 md:col-span-1",
                  children: [/*#__PURE__*/_jsxs("div", {
                    className: "text-xl sm:text-2xl md:text-3xl font-bold text-sunset mb-1",
                    children: [beach.latestForecast?.temperature || beach.Temperature || 'N/A', beach.latestForecast?.temperature || beach.Temperature ? '°C' : '']
                  }), /*#__PURE__*/_jsxs("div", {
                    className: "text-xs sm:text-sm text-muted-foreground flex flex-col sm:flex-row items-center justify-center",
                    children: [/*#__PURE__*/_jsx(Thermometer, {
                      className: "w-3 h-3 sm:w-4 sm:h-4 sm:mr-1 mb-1 sm:mb-0"
                    }), /*#__PURE__*/_jsx("span", {
                      className: "hidden sm:inline",
                      children: "Temperature"
                    }), /*#__PURE__*/_jsx("span", {
                      className: "sm:hidden",
                      children: "Temp"
                    })]
                  })]
                })]
              }), /*#__PURE__*/_jsx("div", {
                className: "mt-4 p-3 bg-muted/50 rounded-lg",
                children: /*#__PURE__*/_jsxs("div", {
                  className: "flex items-center text-sm text-muted-foreground",
                  children: [/*#__PURE__*/_jsx(Clock, {
                    className: "w-4 h-4 mr-1"
                  }), "Last updated: ", new Date(beach.latestForecast?.forecastDate || beach.LastUpdated || beach.lastUpdated).toLocaleString('en-US')]
                })
              })]
            })]
          }), /*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsx(CardTitle, {
                children: "24-Hour Forecast"
              })
            }), /*#__PURE__*/_jsx(CardContent, {
              children: forecastsLoading ? /*#__PURE__*/_jsxs("div", {
                className: "flex items-center justify-center py-4",
                children: [/*#__PURE__*/_jsx(Loader2, {
                  className: "w-4 h-4 animate-spin mr-2"
                }), "Loading real-time forecasts..."]
              }) : forecasts && forecasts.length > 0 ? /*#__PURE__*/_jsx("div", {
                className: "grid grid-cols-2 md:grid-cols-4 gap-4",
                children: forecasts.slice(0, 8).sort((a, b) => new Date(a.forecastDate) - new Date(b.forecastDate)).map((forecast, index) => /*#__PURE__*/_jsxs("div", {
                  className: "text-center p-2 sm:p-3 bg-muted/30 rounded-lg",
                  children: [/*#__PURE__*/_jsx("div", {
                    className: "font-medium text-xs sm:text-sm mb-1 sm:mb-2",
                    children: new Date(forecast.forecastDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                  }), /*#__PURE__*/_jsxs("div", {
                    className: "text-base sm:text-lg font-bold text-primary mb-1",
                    children: [forecast.waveHeight, "m"]
                  }), /*#__PURE__*/_jsxs("div", {
                    className: "text-xs text-muted-foreground mb-1",
                    children: [forecast.windSpeed, " km/h"]
                  }), forecast.temperature && /*#__PURE__*/_jsxs("div", {
                    className: "text-xs text-sunset",
                    children: [forecast.temperature, "°C"]
                  }), /*#__PURE__*/_jsx("div", {
                    className: "text-xs text-green-600 mt-1",
                    children: "Live Data"
                  })]
                }, index))
              }) : /*#__PURE__*/_jsx("p", {
                className: "text-muted-foreground text-center py-4",
                children: "No real-time forecast data available"
              })
            })]
          }), beach.liveCam?.isActive && /*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsx(CardTitle, {
                children: "Live Beach Camera"
              })
            }), /*#__PURE__*/_jsx(CardContent, {
              children: /*#__PURE__*/_jsx("div", {
                className: "aspect-video bg-muted rounded-lg overflow-hidden cursor-pointer relative group",
                onClick: () => window.open(beach.liveCam.streamUrl, '_blank'),
                children: [/*#__PURE__*/_jsx("div", {
                  className: "w-full h-full bg-cover bg-center bg-no-repeat",
                  style: {
                    backgroundImage: `url(${beach?.image?.publicId ? cldImgLarge(beach.image.publicId) : (beach.image?.url || beach.Image)})`
                  }
                }), /*#__PURE__*/_jsx("div", {
                  className: "absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-all duration-300"
                }), /*#__PURE__*/_jsx("div", {
                  className: "absolute inset-0 flex items-center justify-center",
                  children: /*#__PURE__*/_jsx("div", {
                    className: "w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:bg-white/30 group-hover:scale-110 transition-all duration-300",
                    children: /*#__PURE__*/_jsx(Play, {
                      className: "w-10 h-10 ml-1 text-white"
                    })
                  })
                })]
              })
            })]
          }), /*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsx(CardTitle, {
                children: "About This Beach"
              })
            }), /*#__PURE__*/_jsx(CardContent, {
              children: /*#__PURE__*/_jsx("p", {
                className: "text-sm sm:text-base text-muted-foreground leading-relaxed",
                children: beach.description || "No description available for this beach."
              })
            })]
          }), /*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsxs(CardTitle, {
                className: "flex items-center justify-between",
                children: [/*#__PURE__*/_jsx("span", {
                  children: "Beach Reports"
                }), /*#__PURE__*/_jsxs(Badge, {
                  variant: "secondary",
                  children: [reports.length, " active reports"]
                })]
              })
            }), /*#__PURE__*/_jsxs(CardContent, {
              className: "space-y-4",
              children: [
                // Post new report section
                /*#__PURE__*/_jsxs("div", {
                  className: "space-y-3 p-4 bg-muted/30 rounded-lg",
                  children: [/*#__PURE__*/_jsx("div", {
                    className: "font-medium text-sm",
                    children: "Share current conditions:"
                  }), /*#__PURE__*/_jsx(Textarea, {
                    placeholder: "How are the conditions right now? (waves, wind, crowds, etc.)",
                    value: reportText,
                    onChange: (e) => setReportText(e.target.value),
                    className: "min-h-[80px] resize-none",
                    maxLength: 500
                  }), /*#__PURE__*/_jsxs("div", {
                    className: "flex items-center justify-between",
                    children: [/*#__PURE__*/_jsx("div", {
                      className: "text-xs text-muted-foreground",
                      children: user ? "Visible to all users for 6 hours" : "Sign in to post reports"
                    }), /*#__PURE__*/_jsxs(Button, {
                      onClick: handleSubmitReport,
                      disabled: !reportText.trim() || reportLoading || !user,
                      size: "sm",
                      children: [reportLoading ? /*#__PURE__*/_jsx(Loader2, {
                        className: "w-4 h-4 mr-2 animate-spin"
                      }) : /*#__PURE__*/_jsx(Send, {
                        className: "w-4 h-4 mr-2"
                      }), "Post"]
                    })]
                  })]
                })
              ]
            })]
          })]
        }), /*#__PURE__*/_jsxs("div", {
          className: "space-y-4 sm:space-y-6",
          children: [reports.length > 0 ? /*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsxs(CardTitle, {
                className: "text-sm flex items-center",
                children: [/*#__PURE__*/_jsx(Flag, {
                  className: "w-4 h-4 mr-2"
                }), "Current Reports"]
              })
            }), /*#__PURE__*/_jsx(CardContent, {
              className: "space-y-3",
              children: reports.map(report => /*#__PURE__*/_jsxs("div", {
                className: "border-l-4 border-primary/30 pl-3 py-2",
                children: [/*#__PURE__*/_jsxs("div", {
                  className: "flex items-center justify-between mb-1",
                  children: [/*#__PURE__*/_jsx("span", {
                    className: "font-medium text-sm",
                    children: report.userId?.username || report.userId?.email || 'Anonymous'
                  }), /*#__PURE__*/_jsx("div", {
                    className: "text-xs text-muted-foreground",
                    children: new Date(report.reportDate || report.createdAt).toLocaleString()
                  })]
                }), /*#__PURE__*/_jsx("p", {
                  className: "text-sm text-foreground",
                  children: report.reportText
                })]
              }, report._id))
            })]
          }) : /*#__PURE__*/_jsxs(Card, {
            children: [/*#__PURE__*/_jsx(CardHeader, {
              children: /*#__PURE__*/_jsx(CardTitle, {
                className: "text-sm",
                children: "Safety Notice"
              })
            }), /*#__PURE__*/_jsx(CardContent, {
              children: /*#__PURE__*/_jsxs("div", {
                className: "flex items-start space-x-2",
                children: [/*#__PURE__*/_jsx(AlertTriangle, {
                  className: "w-4 h-4 sm:w-5 sm:h-5 text-sunset mt-0.5 flex-shrink-0"
                }), /*#__PURE__*/_jsx("div", {
                  className: "text-xs sm:text-sm text-muted-foreground",
                  children: "Always check local conditions and your skill level before entering the water. Surf at your own risk."
                })]
              })
            })]
          })]
        })]
      })]
    })]
  });
};
export default BeachDetails;