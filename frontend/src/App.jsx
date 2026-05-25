// frontend/src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import NotificationPopup from './components/Layout/NotificationPopup';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import MapView from './pages/MapView';
import ReportIssue from './pages/ReportIssue';
import IssueDetails from './pages/IssueDetails';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import MyReports from "./pages/MyReports";
import NotificationsPage from './pages/NotificationsPage';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';

// Components
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import ScrollToTop from './components/Layout/ScrollToTop';

function App() {
  return (
    <Router>

      <ScrollToTop />

      <AuthProvider>
        <SocketProvider>
          {/*
            NotificationProvider must be inside SocketProvider so that
            SocketToastBridge (rendered inside NotificationProvider) can
            access the socket via useSocket(). NotificationPopup renders
            both the toast container and the SocketToastBridge bridge.
          */}
          <NotificationProvider>
            <NotificationPopup />

            <div className="flex flex-col min-h-screen bg-gray-50">
              <Navbar />

              <main className="flex-grow container mx-auto px-4 py-6">
                <Routes>

                  {/* Public */}
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/map" element={<MapView />} />
                  <Route path="/issue/:id" element={<IssueDetails />} />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Password recovery */}
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password/:token" element={<ResetPassword />} />

                  {/* Legal */}
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/terms-of-service" element={<TermsOfService />} />

                  {/* My Reports (Citizen Only) */}
                  <Route
                    path="/my-reports"
                    element={
                      <ProtectedRoute requiredRole={['citizen']}>
                        <MyReports />
                      </ProtectedRoute>
                    }
                  />

                  {/* Protected */}
                  <Route
                    path="/report"
                    element={
                      <ProtectedRoute>
                        <ReportIssue />
                      </ProtectedRoute>
                    }
                  />

                  {/* Authority */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute requiredRole={['authority', 'admin']}>
                        <Dashboard />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requiredRole={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute requiredRole={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/issues"
                    element={
                      <ProtectedRoute requiredRole={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/logs"
                    element={
                      <ProtectedRoute requiredRole={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/settings"
                    element={
                      <ProtectedRoute requiredRole={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />

                  {/* 404 */}
                  <Route path="*" element={<NotFound />} />

                </Routes>
              </main>

              <Footer />

              <Toaster
                position="top-right"
                reverseOrder={false}
                gutter={6}
                containerStyle={{
                  top: 72,
                  right: 'max(calc((100vw - 1400px) / 2 + 56px), 56px)',
                }}
                toastOptions={{
                  duration: 3500,
                  style: {
                    background: '#0f0e0d',
                    color: '#f5f2ed',
                    borderRadius: '10px',
                    border: '1px solid rgba(255,255,255,0.08)',
                    padding: '10px 14px',
                    fontSize: '12.5px',
                    fontWeight: '500',
                    lineHeight: '1.45',
                    maxWidth: '260px',
                    width: 'fit-content',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.18), 0 12px 32px -4px rgba(0,0,0,0.22)',
                    letterSpacing: '-0.01em',
                    fontFamily: "'DM Sans', sans-serif",
                  },
                  success: {
                    iconTheme: { primary: '#22c55e', secondary: '#0f0e0d' },
                  },
                  error: {
                    iconTheme: { primary: '#f87171', secondary: '#0f0e0d' },
                  },
                  loading: {
                    iconTheme: { primary: '#9ca3af', secondary: '#0f0e0d' },
                  },
                }}
              />

            </div>
          </NotificationProvider>
        </SocketProvider>
      </AuthProvider>

    </Router>
  );
}

export default App;