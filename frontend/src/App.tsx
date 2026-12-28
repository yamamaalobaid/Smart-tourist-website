import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import './index.css';
import { I18nProvider, applyLegacyTranslations, useI18n } from './services/i18n';
import Home from './pages/Home';
import Places from './pages/Places';
import PlaceDetail from './pages/PlaceDetail';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Register from './pages/Register';
import Favorites from './pages/Favorites';
import Profile from './pages/Profile';
import Bookings from './pages/Bookings';
import BookingPage from './pages/Booking';
import Explore from './pages/Explore';
import ItineraryPlanner from './components/ItineraryPlanner';
import Itineraries from './pages/Itineraries';
import SharedItinerary from './pages/SharedItinerary';
import Chat from './pages/Chat';
import AdminDashboard from './pages/AdminDashboard';
import AdminAddPlace from './pages/AdminAddPlace';
import AdminEditPlace from './pages/AdminEditPlace';
import AdminEditUser from './pages/AdminEditUser';
import Emergency from './components/Emergency';
import Shopping from './components/Shopping';
import Health from './components/Health';
import Analytics from './components/Analytics';
import TimeMirror from './components/TimeMirror';
import ProviderDashboard from './pages/ProviderDashboard';
import Hotels from './pages/Hotels';
import Restaurants from './pages/Restaurants';
import ProviderServices from './pages/ProviderServices';
import AIChatWidget from './components/AIChatWidget';
import CurrencyConverter from './pages/CurrencyConverter';
import { useAuthStore } from './store/authStore';
import { trackEvent } from './services/analytics';

function AnalyticsTracker() {
  const location = useLocation();
  const { language } = useI18n();
  useEffect(() => {
    trackEvent('page_view', `${location.pathname}${location.search}`);
    const frameId = window.requestAnimationFrame(() => applyLegacyTranslations(language));
    return () => window.cancelAnimationFrame(frameId);
  }, [location.pathname, location.search, language]);
  return null;
}

function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="scroll-progress-track"
      style={{ '--scroll-progress': `${progress}%` } as React.CSSProperties}
    >
      <span />
    </div>
  );
}

function RoleAwareHome() {
  const { user } = useAuthStore();
  return user?.role === 'business_owner' ? <Navigate to="/provider" replace /> : <Home />;
}

function ProviderBoundary({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const location = useLocation();
  if (user?.role === 'business_owner' && !location.pathname.startsWith('/provider')) {
    return <Navigate to="/provider" replace />;
  }
  return <>{children}</>;
}

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user } = useAuthStore();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <I18nProvider>
      <Router>
        <ScrollProgress />
        <AnalyticsTracker />
        <ProviderBoundary>
        <Routes>
          <Route path="/" element={<RoleAwareHome />} />
          <Route path="/places" element={<Places />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/services" element={<ProtectedRoute><ProviderServices /></ProtectedRoute>} />
          <Route path="/places/:id" element={<PlaceDetail />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
          <Route path="/book/:placeId" element={<ProtectedRoute><BookingPage /></ProtectedRoute>} />
          <Route path="/bookings" element={<ProtectedRoute><Bookings /></ProtectedRoute>} />
          <Route path="/itineraries" element={<ProtectedRoute><ItineraryPlanner /></ProtectedRoute>} />
          <Route path="/itineraries/saved" element={<ProtectedRoute><Itineraries /></ProtectedRoute>} />
          <Route path="/itineraries/edit/:id" element={<ProtectedRoute><ItineraryPlanner /></ProtectedRoute>} />
          <Route path="/itineraries/shared/:id" element={<ProtectedRoute><SharedItinerary /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/places/add" element={<ProtectedRoute roles={['admin']}><AdminAddPlace /></ProtectedRoute>} />
          <Route path="/admin/places/edit/:id" element={<ProtectedRoute roles={['admin']}><AdminEditPlace /></ProtectedRoute>} />
          <Route path="/admin/users/edit/:id" element={<ProtectedRoute roles={['admin']}><AdminEditUser /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/register" element={<Register />} />
          <Route path="/emergency" element={<ProtectedRoute><Emergency /></ProtectedRoute>} />
          <Route path="/shopping" element={<ProtectedRoute><Shopping /></ProtectedRoute>} />
          <Route path="/transport" element={<ProtectedRoute><Navigate to="/services?category=taxi" replace /></ProtectedRoute>} />
          <Route path="/health" element={<ProtectedRoute><Health /></ProtectedRoute>} />
          <Route path="/luggage" element={<ProtectedRoute><Navigate to="/services?category=luggage_delivery" replace /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute roles={['admin']}><Analytics /></ProtectedRoute>} />
          <Route path="/currency" element={<ProtectedRoute><CurrencyConverter /></ProtectedRoute>} />
          <Route path="/time-mirror" element={<ProtectedRoute><TimeMirror /></ProtectedRoute>} />
          <Route path="/provider" element={<ProtectedRoute roles={['business_owner']}><ProviderDashboard /></ProtectedRoute>} />
        </Routes>
        </ProviderBoundary>
        <AIChatWidget />
      </Router>
    </I18nProvider>
  );
}

export default App;
