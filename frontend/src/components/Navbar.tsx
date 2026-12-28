import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Clock3,
  Compass,
  ChefHat,
  Car,
  Heart,
  Hotel,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Search,
  User,
  X,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import LanguageSwitcher, { useI18n } from '../services/i18n';
import NotificationBell from './NotificationBell';
import ThemeSwitcher from './ThemeSwitcher';

const serviceLinks = [
  { to: '/emergency', key: 'emergency', icon: Navigation },
  { to: '/shopping', key: 'shopping', icon: Compass },
  { to: '/health', key: 'health', icon: Heart },
  { to: '/analytics', key: 'analytics', icon: Compass },
  { to: '/time-mirror', key: 'time_mirror', icon: Compass },
  { to: '/currency', key: 'currency_converter', icon: Clock3 },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [desktopExploreOpen, setDesktopExploreOpen] = useState(false);
  const [desktopServicesOpen, setDesktopServicesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
    setDesktopExploreOpen(false);
    setDesktopServicesOpen(false);
  }, [location.pathname]);

  const isActive = (path: string) => location.pathname === path;
  const accountAction = () => {
    logout();
    navigate('/');
  };

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45 }}
      className={`fixed inset-x-0 top-0 z-50 px-3 pt-3 font-cairo transition-all duration-300 sm:px-5 ${
        scrolled ? 'pt-2' : 'pt-3'
      }`}
    >
      <div
        className={`mx-auto max-w-7xl rounded-2xl border transition-all duration-300 ${
          scrolled
            ? 'theme-surface border-accent/20 shadow-[0_16px_48px_rgba(0,0,0,0.42)] backdrop-blur-2xl'
            : 'theme-surface border-white/10 backdrop-blur-xl'
        }`}
      >
        <div className="flex h-[68px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="group flex shrink-0 items-center gap-3" aria-label={t('back_home')}>
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-gold text-secondary shadow-[0_0_24px_rgba(212,175,55,0.2)] transition duration-500 group-hover:rotate-6 group-hover:scale-110">
              <MapPin size={21} strokeWidth={2.5} />
              <span className="absolute -bottom-1 -left-1 h-2.5 w-2.5 rounded-full border-2 border-[#0b1118] bg-primary" />
            </span>
            <span className="hidden text-lg font-bold tracking-tight text-white transition-colors group-hover:text-accent sm:block">
              {t('site_name')}
            </span>
          </Link>

          <div className="desktop-utility-links hidden flex-1 items-center justify-center gap-2 lg:flex">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDesktopExploreOpen((open) => !open);
                  setDesktopServicesOpen(false);
                }}
                className={`nav-item ${desktopExploreOpen || ['/places', '/explore', '/hotels', '/restaurants'].includes(location.pathname) ? 'nav-item-active' : ''}`}
              >
                <Compass size={15} /> {t('explore')} <ChevronDown size={14} className={`transition-transform ${desktopExploreOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {desktopExploreOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    className="theme-surface absolute right-0 top-full mt-3 w-72 rounded-2xl border border-accent/20 p-2 shadow-2xl"
                  >
                    {[
                      ['/places', t('places'), Search],
                      ['/explore', t('explore'), Compass],
                      ['/hotels', t('hotel_search'), Hotel],
                      ['/restaurants', t('restaurants'), ChefHat],
                    ].map(([to, label, Icon]: any) => (
                      <Link key={to} to={to} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition hover:bg-accent/10 hover:text-accent ${isActive(to) ? 'bg-accent/10 text-accent' : 'text-gray-300'}`}>
                        <Icon size={16} /> {label}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {user && (
              <>
                <Link to="/itineraries" className={`nav-item ${isActive('/itineraries') ? 'nav-item-active' : ''}`}><Navigation size={15} /> {t('my_trip')}</Link>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopServicesOpen((open) => !open);
                      setDesktopExploreOpen(false);
                    }}
                    className={`nav-item ${desktopServicesOpen || ['/shopping', '/emergency', '/health', '/chat', '/currency', '/time-mirror', '/analytics'].includes(location.pathname) ? 'nav-item-active' : ''}`}
                  >
                    <Car size={15} /> {t('services')} <ChevronDown size={14} className={`transition-transform ${desktopServicesOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence>
                    {desktopServicesOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        className="theme-surface absolute right-0 top-full mt-3 w-72 rounded-2xl border border-accent/20 p-2 shadow-2xl"
                      >
                        {[
                          ['/chat', t('assistant'), Compass],
                          ['/shopping', t('shopping'), Compass],
                          ['/emergency', t('emergency'), Navigation],
                          ['/health', t('health'), Heart],
                          ['/time-mirror', t('time_mirror'), Clock3],
                          ['/currency', t('currency_converter'), Clock3],
                          ['/analytics', t('analytics'), Compass],
                        ].map(([to, label, Icon]: any) => (
                          <Link key={to} to={to} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition hover:bg-accent/10 hover:text-accent ${isActive(to) ? 'bg-accent/10 text-accent' : 'text-gray-300'}`}>
                            <Icon size={16} /> {label}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <NotificationBell />
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-200 transition hover:border-accent/50 hover:text-accent"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <User size={16} />
                  </span>
                  <span className="max-w-[90px] truncate">{user.firstName || t('my_account')}</span>
                </Link>
                <button onClick={accountAction} className="icon-action text-red-300 hover:bg-red-500/10" title={t('logout')}>
                  <LogOut size={17} />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-3 py-2 text-sm text-gray-300 transition hover:text-accent">
                  {t('login')}
                </Link>
                <Link to="/register" className="rounded-xl bg-gradient-gold px-4 py-2.5 text-sm font-bold text-secondary shadow-[0_0_18px_rgba(212,175,55,0.16)] transition hover:-translate-y-0.5">
                  {t('register')}
                </Link>
              </>
            )}
            <div className="mr-1 border-r border-white/10 pr-2">
              <ThemeSwitcher />
            </div>
            <div className="mr-1 border-r border-white/10 pr-2">
              <LanguageSwitcher />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeSwitcher />
            <LanguageSwitcher />
            <button onClick={() => setIsOpen((open) => !open)} className="icon-action" aria-label={t('open_menu')}>
              {isOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-white/10 lg:hidden"
            >
              <div className="space-y-1 px-3 py-3">
                <Link to="/" className={`mobile-nav-item ${isActive('/') ? 'mobile-nav-item-active' : ''}`}>{t('home')}</Link>
                <div className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
                  <p className="px-3 py-2 text-xs font-bold text-gray-500">اكتشف دمشق</p>
                  <div className="grid grid-cols-2 gap-1">
                    <Link to="/hotels" className={`mobile-nav-item ${isActive('/hotels') ? 'mobile-nav-item-active' : ''}`}><Hotel size={17} /> الفنادق</Link>
                    <Link to="/restaurants" className={`mobile-nav-item ${isActive('/restaurants') ? 'mobile-nav-item-active' : ''}`}><ChefHat size={17} /> المطاعم</Link>
                    <Link to="/places" className={`mobile-nav-item ${isActive('/places') ? 'mobile-nav-item-active' : ''}`}><Search size={17} /> الأماكن</Link>
                    <Link to="/explore" className={`mobile-nav-item ${isActive('/explore') ? 'mobile-nav-item-active' : ''}`}><Compass size={17} /> الاستكشاف</Link>
                  </div>
                </div>
                {user && (
                  <>
                    <Link to="/itineraries" className={`mobile-nav-item ${isActive('/itineraries') ? 'mobile-nav-item-active' : ''}`}><Navigation size={17} /> {t('my_trip')}</Link>
                    <Link to="/time-mirror" className={`mobile-nav-item ${isActive('/time-mirror') ? 'mobile-nav-item-active' : ''}`}><Clock3 size={17} /> {t('time_mirror')}</Link>
                    {user.role !== 'business_owner' && (
                      <Link to="/favorites" className={`mobile-nav-item ${isActive('/favorites') ? 'mobile-nav-item-active' : ''}`}><Heart size={17} /> {t('favorites')}</Link>
                    )}
                    <div className="mt-3 border-t border-white/10 pt-3">
                      <p className="px-3 pb-2 text-xs font-semibold text-gray-500">{t('additional_services')}</p>
                      <div className="grid grid-cols-2 gap-1">
                        {serviceLinks.slice(1).map(({ to, key }) => <Link key={to} to={to} className="rounded-xl px-3 py-2 text-sm text-gray-400 transition hover:bg-white/5 hover:text-accent">{t(key)}</Link>)}
                      </div>
                    </div>
                    <Link to="/profile" className="mobile-nav-item mt-3 border-t border-white/10 pt-4"><User size={17} /> {t('my_profile')}</Link>
                    <button onClick={accountAction} className="mobile-nav-item w-full text-red-300"><LogOut size={17} /> {t('logout')}</button>
                  </>
                )}
                {!user && (
                  <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                    <Link to="/login" className="rounded-xl border border-white/10 px-3 py-3 text-center text-sm text-gray-300">{t('login')}</Link>
                    <Link to="/register" className="rounded-xl bg-gradient-gold px-3 py-3 text-center text-sm font-bold text-secondary">{t('register')}</Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}
