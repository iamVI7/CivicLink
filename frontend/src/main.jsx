// frontend/src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import 'leaflet/dist/leaflet.css';
import './index.css';
import { NotificationProvider } from './context/NotificationContext';
import NotificationPopup from './components/Layout/NotificationPopup';
import ErrorBoundary from './components/Layout/ErrorBoundary';  // ← NEW

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>                                              {/* ← WRAP */}
      <NotificationProvider>
        <App />
        <NotificationPopup />
      </NotificationProvider>
    </ErrorBoundary>
  </React.StrictMode>
);