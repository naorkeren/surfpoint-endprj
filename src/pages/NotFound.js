import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import waterBackground from "@/assets/water1.jpg";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const NotFound = () => {
  const location = useLocation();
  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);
  return /*#__PURE__*/_jsxs("div", {
    className: "min-h-screen flex items-center justify-center relative",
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
      className: "relative text-center text-white",
      children: [/*#__PURE__*/_jsx("h1", {
        className: "text-4xl font-bold mb-4",
        children: "404"
      }), /*#__PURE__*/_jsx("p", {
        className: "text-xl text-white/80 mb-4",
        children: "Oops! Page not found"
      }), /*#__PURE__*/_jsx("a", {
        href: "/",
        className: "text-blue-300 hover:text-blue-200 underline",
        children: "Return to Home"
      })]
    })]
  });
};
export default NotFound;