import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Waves, Mail, Lock, Eye, EyeOff, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/useAuth";
import waterBackground from "@/assets/water1.jpg";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export default function SignUp() {
  const navigate = useNavigate();
  const {
    signUp
  } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: ""
  });
  const handleSubmit = async e => {
    e.preventDefault();
    if (!agreedToTerms) {
      return;
    }
    setIsLoading(true);
    try {
      await signUp({
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
      });
      navigate("/");
    } catch (error) {
      // Error is handled by the auth hook
    } finally {
      setIsLoading(false);
    }
  };
  return /*#__PURE__*/_jsxs("div", {
    className: "min-h-screen flex items-center justify-center p-4 relative",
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
    }), /*#__PURE__*/_jsxs("div", {
      className: "relative w-full max-w-md space-y-8",
      children: [/*#__PURE__*/_jsxs("div", {
        className: "flex flex-col items-center space-y-2",
        children: [/*#__PURE__*/_jsxs(Link, {
          to: "/",
          className: "flex items-center space-x-2 hover:opacity-80 transition-opacity",
          children: [/*#__PURE__*/_jsx(Waves, {
            className: "w-12 h-12 text-primary animate-wave"
          }), /*#__PURE__*/_jsx("span", {
            className: "text-3xl font-bold bg-gradient-ocean bg-clip-text text-transparent",
            children: "SurfingPoint"
          })]
        }), /*#__PURE__*/_jsx("p", {
          className: "text-muted-foreground",
          children: "Join the surf community!"
        })]
      }), /*#__PURE__*/_jsxs(Card, {
        className: "shadow-xl border-0 backdrop-blur-sm bg-white/95",
        children: [/*#__PURE__*/_jsxs(CardHeader, {
          className: "space-y-1",
          children: [/*#__PURE__*/_jsx(CardTitle, {
            className: "text-2xl text-center",
            children: "Create an account"
          }), /*#__PURE__*/_jsx(CardDescription, {
            className: "text-center",
            children: "Enter your details to start tracking your surf sessions"
          })]
        }), /*#__PURE__*/_jsx(CardContent, {
          children: /*#__PURE__*/_jsxs("form", {
            onSubmit: handleSubmit,
            className: "space-y-4",
            children: [/*#__PURE__*/_jsxs("div", {
              className: "space-y-2",
              children: [/*#__PURE__*/_jsx(Label, {
                htmlFor: "fullName",
                children: "Full Name"
              }), /*#__PURE__*/_jsxs("div", {
                className: "relative",
                children: [/*#__PURE__*/_jsx(User, {
                  className: "absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                }), /*#__PURE__*/_jsx(Input, {
                  id: "fullName",
                  type: "text",
                  placeholder: "John Surfer",
                  value: formData.fullName,
                  onChange: e => setFormData({
                    ...formData,
                    fullName: e.target.value
                  }),
                  className: "pl-10",
                  required: true
                })]
              })]
            }), /*#__PURE__*/_jsxs("div", {
              className: "space-y-2",
              children: [/*#__PURE__*/_jsx(Label, {
                htmlFor: "email",
                children: "Email"
              }), /*#__PURE__*/_jsxs("div", {
                className: "relative",
                children: [/*#__PURE__*/_jsx(Mail, {
                  className: "absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                }), /*#__PURE__*/_jsx(Input, {
                  id: "email",
                  type: "email",
                  placeholder: "surfer@example.com",
                  value: formData.email,
                  onChange: e => setFormData({
                    ...formData,
                    email: e.target.value
                  }),
                  className: "pl-10",
                  required: true
                })]
              })]
            }), /*#__PURE__*/_jsxs("div", {
              className: "space-y-2",
              children: [/*#__PURE__*/_jsx(Label, {
                htmlFor: "password",
                children: "Password"
              }), /*#__PURE__*/_jsxs("div", {
                className: "relative",
                children: [/*#__PURE__*/_jsx(Lock, {
                  className: "absolute left-3 top-3 h-4 w-4 text-muted-foreground"
                }), /*#__PURE__*/_jsx(Input, {
                  id: "password",
                  type: showPassword ? "text" : "password",
                  placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
                  value: formData.password,
                  onChange: e => setFormData({
                    ...formData,
                    password: e.target.value
                  }),
                  className: "pl-10 pr-10",
                  required: true
                  
                }), /*#__PURE__*/_jsx("button", {
                  type: "button",
                  onClick: () => setShowPassword(!showPassword),
                  className: "absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors",
                  children: showPassword ? /*#__PURE__*/_jsx(EyeOff, {
                    className: "h-4 w-4"
                  }) : /*#__PURE__*/_jsx(Eye, {
                    className: "h-4 w-4"
                  })
                })]
              }), /*#__PURE__*/_jsx("p", {
                className: "text-xs text-muted-foreground",
                children: ""
              })]
            }), /*#__PURE__*/_jsxs("div", {
              className: "flex items-center space-x-2",
              children: [/*#__PURE__*/_jsx(Checkbox, {
                id: "terms",
                checked: agreedToTerms,
                onCheckedChange: checked => setAgreedToTerms(checked)
              }), /*#__PURE__*/_jsxs("label", {
                htmlFor: "terms",
                className: "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
                children: ["I agree to the", " ", /*#__PURE__*/_jsx(Link, {
                  to: "/terms",
                  className: "text-primary hover:underline",
                  children: "terms and conditions"
                })]
              })]
            }), /*#__PURE__*/_jsx(Button, {
              type: "submit",
              className: "w-full",
              variant: "surf",
              disabled: isLoading || !agreedToTerms,
              children: isLoading ? "Creating account..." : "Sign up"
            })]
          })
        }), /*#__PURE__*/_jsxs(CardFooter, {
          className: "flex flex-col space-y-4",
          children: [/*#__PURE__*/_jsxs("div", {
            className: "relative w-full",
            children: [/*#__PURE__*/_jsx("div", {
              className: "absolute inset-0 flex items-center",
              children: /*#__PURE__*/_jsx("span", {
                className: "w-full border-t"
              })
            }), /*#__PURE__*/_jsx("div", {
              className: "relative flex justify-center text-xs uppercase",
              children: /*#__PURE__*/_jsx("span", {
                className: "bg-background px-2 text-muted-foreground",
                children: "Or continue with"
              })
            })]
          }), /*#__PURE__*/_jsxs("div", {
            className: "grid grid-cols-2 gap-4 w-full",
            children: [/*#__PURE__*/_jsxs(Button, {
              variant: "outline",
              type: "button",
              disabled: isLoading,
              children: [/*#__PURE__*/_jsxs("svg", {
                className: "mr-2 h-4 w-4",
                viewBox: "0 0 24 24",
                children: [/*#__PURE__*/_jsx("path", {
                  d: "M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z",
                  fill: "#4285F4"
                }), /*#__PURE__*/_jsx("path", {
                  d: "M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z",
                  fill: "#34A853"
                }), /*#__PURE__*/_jsx("path", {
                  d: "M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z",
                  fill: "#FBBC05"
                }), /*#__PURE__*/_jsx("path", {
                  d: "M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z",
                  fill: "#EA4335"
                })]
              }), "Google"]
            }), /*#__PURE__*/_jsxs(Button, {
              variant: "outline",
              type: "button",
              disabled: isLoading,
              children: [/*#__PURE__*/_jsx("svg", {
                className: "mr-2 h-4 w-4",
                fill: "currentColor",
                viewBox: "0 0 24 24",
                children: /*#__PURE__*/_jsx("path", {
                  d: "M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"
                })
              }), "GitHub"]
            })]
          }), /*#__PURE__*/_jsxs("p", {
            className: "text-center text-sm text-muted-foreground",
            children: ["Already have an account?", " ", /*#__PURE__*/_jsx(Link, {
              to: "/signin",
              className: "text-primary hover:underline font-medium",
              children: "Sign in"
            })]
          })]
        })]
      })]
    })]
  });
}