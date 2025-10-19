import { createRoot } from 'react-dom/client';
import App from './App.js';
import './index.css';
import "leaflet/dist/leaflet.css";
import { jsx as _jsx } from "react/jsx-runtime";

createRoot(document.getElementById("root")).render(_jsx(App, {}));