import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import './index.css';
import { I18nProvider } from './services/i18n';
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
  useEffect(() => {
    trackEvent('page_view', `${location.pathname}${location.search}`);
  }, [location.pathname, location.search]);
  return null;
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

function App() {
  return (
    <I18nProvider>
      <Router>
        <AnalyticsTracker />
        <ProviderBoundary>
        <Routes>
          <Route path="/" element={<RoleAwareHome />} />
          <Route path="/places" element={<Places />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/restaurants" element={<Restaurants />} />
          <Route path="/services" element={<ProviderServices />} />
          <Route path="/places/:id" element={<PlaceDetail />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/book/:placeId" element={<BookingPage />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/itineraries" element={<ItineraryPlanner />} />
          <Route path="/itineraries/saved" element={<Itineraries />} />
          <Route path="/itineraries/shared/:id" element={<SharedItinerary />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/places/add" element={<AdminAddPlace />} />
          <Route path="/admin/places/edit/:id" element={<AdminEditPlace />} />
          <Route path="/admin/users/edit/:id" element={<AdminEditUser />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/register" element={<Register />} />
          <Route path="/emergency" element={<Emergency />} />
          <Route path="/shopping" element={<Shopping />} />
          <Route path="/transport" element={<Navigate to="/services?category=taxi" replace />} />
          <Route path="/health" element={<Health />} />
          <Route path="/luggage" element={<Navigate to="/services?category=luggage_delivery" replace />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/currency" element={<CurrencyConverter />} />
          <Route path="/time-mirror" element={<TimeMirror />} />
          <Route path="/provider" element={<ProviderDashboard />} />
        </Routes>
        </ProviderBoundary>
        <AIChatWidget />
      </Router>
    </I18nProvider>
  );
}

export default App;
