import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpLeft,
  Bot,
  CalendarDays,
  ChevronLeft,
  Compass,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Store,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { placeService, Place } from '../services/places';
import { useAuthStore } from '../store/authStore';
import { useI18n } from '../services/i18n';

const categoryLabel = (category: string, language: string) => {
  const labels: Record<string, [string, string]> = {
    historic: ['تاريخي', 'Historic'],
    mosque: ['ديني', 'Religious'],
    church: ['ديني', 'Religious'],
    museum: ['متحف', 'Museum'],
    market: ['سوق', 'Market'],
    restaurant: ['مطعم', 'Restaurant'],
    cafe: ['مقهى', 'Cafe'],
    park: ['طبيعة', 'Nature'],
    hotel: ['فندق', 'Hotel'],
    theater: ['ثقافة', 'Culture'],
  };
  const label = labels[category] || ['وجهة', 'Destination'];
  return language === 'ar' ? label[0] : label[1];
};

export default function Home() {
  const { t, language } = useI18n();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [places, setPlaces] = useState<Place[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');

  useEffect(() => {
    let active = true;
    placeService.getPlaces({ limit: 100, sortBy: 'newest' })
      .then((results) => {
        if (active) {
          const visible = results
            .filter((place) => !place.isProviderBusiness)
            .sort((a, b) => {
              const aImage = Boolean(a.featuredImage || a.images?.length);
              const bImage = Boolean(b.featuredImage || b.images?.length);
              if (aImage !== bImage) return aImage ? -1 : 1;
              if (a.category !== 'hotel' && b.category === 'hotel') return -1;
              if (a.category === 'hotel' && b.category !== 'hotel') return 1;
              return (b.averageRating || 0) - (a.averageRating || 0);
            });
          setPlaces(visible);
        }
      })
      .catch(() => {
        if (active) setError(t('home_load_error'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [t]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setFavoriteIds(new Set());
      return () => { active = false; };
    }
    placeService.getFavorites()
      .then((favorites) => {
        if (!active) return;
        const ids = (favorites || []).map((favorite: any) =>
          String(favorite.placeId || favorite.place?._id || favorite.place?.id || favorite._id || favorite.id || ''),
        ).filter(Boolean);
        setFavoriteIds(new Set(ids));
      })
      .catch(() => {
        if (active) setFavoriteError(t('favorites_load_error'));
      });
    return () => { active = false; };
  }, [user, t]);

  const featuredPlaces = useMemo(() => {
    const highlightedNames = new Set(['خان أسعد باشا', 'شارع المستقيم']);
    const highlighted = places.filter((place) => highlightedNames.has(place.nameAr));
    const others = places.filter((place) => !highlightedNames.has(place.nameAr));
    return [...highlighted, ...others].slice(0, 6);
  }, [places]);
  const heroImage = featuredPlaces.find((place) => place.featuredImage)?.featuredImage;

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? `/places?search=${encodeURIComponent(query)}` : '/places');
  };

  const toggleFavorite = async (placeId: string) => {
    setFavoriteError('');
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      if (favoriteIds.has(placeId)) {
        await placeService.removeFavorite(placeId);
        setFavoriteIds((current) => {
          const next = new Set(current);
          next.delete(placeId);
          return next;
        });
      } else {
        await placeService.addFavorite(placeId);
        setFavoriteIds((current) => new Set(current).add(placeId));
      }
    } catch {
      setFavoriteError(t('favorite_update_error'));
    }
  };

  const serviceCards = [
    { to: '/chat', icon: Bot, title: t('home_ai_title'), description: t('home_ai_description'), tone: 'teal' },
    { to: '/itineraries', icon: CalendarDays, title: t('home_plan_title'), description: t('home_plan_description'), tone: 'gold' },
    { to: '/shopping', icon: Store, title: t('home_shop_title'), description: t('home_shop_description'), tone: 'rose' },
    { to: '/emergency', icon: ShieldCheck, title: t('home_safety_title'), description: t('home_safety_description'), tone: 'blue' },
  ];

  return (
    <div className="home-page min-h-screen overflow-hidden bg-background font-cairo text-white">
      <Navbar />

      <main>
        <section className="home-hero relative isolate min-h-[680px] pt-28 sm:pt-32">
          <div className="hero-background absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_35%,rgba(47,183,170,0.12),transparent_38%),linear-gradient(180deg,rgba(8,16,24,0.2),var(--theme-bg))]" />
          <div className="page-section grid min-h-[590px] items-center gap-12 pb-16 pt-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="relative z-10 text-center lg:text-start"
            >
              <span className="section-kicker">
                <Compass size={15} />
                {t('home_kicker')}
              </span>
              <h1 className="home-hero-title mx-auto max-w-3xl overflow-visible text-5xl font-black leading-[1.12] tracking-tight text-white sm:text-6xl lg:mx-0">
                {t('home_title')}
                <span className="mt-2 block max-w-full text-gradient">{t('home_title_accent')}</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-gray-400 sm:text-lg lg:mx-0">
                {t('home_subtitle')}
              </p>

              <form onSubmit={handleSearch} className="glass-panel mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-2xl p-2 sm:rounded-full lg:mx-0">
                <Search className="mr-3 shrink-0 text-accent" size={20} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t('search_places')}
                  aria-label={t('search_places')}
                  className="min-w-0 flex-1 bg-transparent px-1 py-3 text-white outline-none placeholder:text-gray-500"
                />
                <button type="submit" className="btn-primary shrink-0 rounded-xl px-5 sm:rounded-full sm:px-7">
                  {t('search')}
                  <Search size={17} />
                </button>
              </form>

              <div className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
                {[
                  ['historic', t('historic_landmarks')],
                  ['restaurant', t('authentic_restaurants')],
                  ['', t('home_all_places')],
                ].map(([category, label]) => (
                  <Link
                    key={label}
                    to={category ? `/places?category=${category}` : '/places'}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-gray-400 transition hover:border-accent/40 hover:text-accent"
                  >
                    {label}
                  </Link>
                ))}
              </div>

              <div className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-gray-400 lg:justify-start">
                <span className="flex items-center gap-2"><MapPin size={16} className="text-accent" />{t('home_damascus')}</span>
                <span className="flex items-center gap-2"><Star size={16} className="fill-accent text-accent" />{t('home_curated')}</span>
                <span className="flex items-center gap-2"><Heart size={16} className="text-accent" />{t('home_personal')}</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.12 }}
              className="relative mx-auto w-full max-w-xl lg:mx-0"
            >
              <div className="absolute -inset-5 rounded-[2rem] bg-accent/10 blur-3xl" />
              <div className="hero-media relative h-[360px] overflow-hidden rounded-[1.75rem] border border-white/10 bg-surface shadow-[0_30px_90px_rgba(0,0,0,0.42)] sm:h-[480px]">
                {heroImage ? (
                  <img src={heroImage} alt={t('home_hero_image_alt')} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_50%_35%,rgba(47,183,170,0.28),transparent_48%),linear-gradient(140deg,#172b36,#0c151e_65%,#1d211c)]">
                    <MapPin className="h-20 w-20 text-accent/50" strokeWidth={1} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07111b] via-[#07111b]/10 to-black/5" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-xs text-white/80 backdrop-blur-md">{t('home_hero_badge')}</span>
                  <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">{t('home_hero_heading')}</h2>
                  <p className="mt-2 max-w-sm text-sm leading-7 text-white/70">{t('home_hero_caption')}</p>
                  <Link to="/places" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-accent hover:text-white">
                    {t('home_explore_cta')} <ChevronLeft size={17} />
                  </Link>
                </div>
                <div className="absolute right-5 top-5 flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-2 text-xs text-white/80 backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  {t('home_city_label')}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="page-section py-14 sm:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="section-kicker">{t('home_destinations_kicker')}</span>
              <h2 className="text-3xl font-bold sm:text-4xl">{t('home_destinations_title')}</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-gray-400">{t('home_destinations_description')}</p>
            </div>
            <Link to="/places" className="hidden items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 transition hover:border-accent/40 hover:text-accent sm:inline-flex">
              {t('home_view_all')} <ChevronLeft size={17} />
            </Link>
          </div>

          {favoriteError && <p role="alert" className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-200">{favoriteError}</p>}
          {error && <p role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center text-sm text-red-200">{error}</p>}
          {loading && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => <div key={item} className="h-[360px] animate-pulse rounded-3xl border border-white/5 bg-white/[0.035]" />)}
            </div>
          )}
          {!loading && !error && featuredPlaces.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-white/[0.025] px-6 py-14 text-center">
              <MapPin className="mx-auto mb-4 text-accent" size={30} />
              <p className="text-gray-300">{t('home_no_destinations')}</p>
              <Link to="/places" className="mt-5 inline-flex text-sm font-bold text-accent">{t('home_browse_places')}</Link>
            </div>
          )}

          {!loading && featuredPlaces.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredPlaces.map((place, index) => {
                const title = language === 'en' ? place.nameEn || place.nameAr : place.nameAr || place.nameEn;
                const description = language === 'en' ? place.descriptionEn || place.descriptionAr : place.descriptionAr || place.descriptionEn;
                const image = place.featuredImage || place.images?.[0]?.imageUrl;
                return (
                  <motion.article
                    key={place._id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ delay: index * 0.07, duration: 0.35 }}
                    className="pressable-card group overflow-hidden rounded-3xl border border-white/[0.09] bg-white/[0.025] transition duration-300 hover:-translate-y-1 hover:border-accent/35 hover:bg-white/[0.045]"
                  >
                    <Link to={`/places/${place._id}`} className="relative block h-56 overflow-hidden bg-surface">
                      {image ? (
                        <img src={image} alt={title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-surface to-background"><MapPin className="text-gray-600" size={34} /></div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <span className="absolute bottom-4 right-4 rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs text-white backdrop-blur">{categoryLabel(place.category, language)}</span>
                      {place.totalReviews > 0 && (
                        <span className="absolute left-4 top-4 flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-2.5 py-1.5 text-xs text-white backdrop-blur">
                          <Star size={13} className="fill-accent text-accent" />
                          {Number(place.averageRating || 0).toFixed(1)}
                        </span>
                      )}
                    </Link>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <Link to={`/places/${place._id}`} className="min-w-0">
                          <h3 className="truncate text-xl font-bold text-white transition group-hover:text-accent">{title}</h3>
                          {(place.addressAr || place.addressEn) && (
                            <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-gray-500"><MapPin size={13} />{language === 'en' ? place.addressEn || place.addressAr : place.addressAr || place.addressEn}</p>
                          )}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void toggleFavorite(place._id)}
                          aria-label={favoriteIds.has(place._id) ? t('home_remove_favorite') : t('add_favorite')}
                          aria-pressed={favoriteIds.has(place._id)}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 text-gray-400 transition hover:border-red-400/40 hover:text-red-300"
                        >
                          <Heart size={17} className={favoriteIds.has(place._id) ? 'favorite-heart fill-red-400 text-red-400' : ''} />
                        </button>
                      </div>
                      <p className="mt-4 line-clamp-2 min-h-12 text-sm leading-6 text-gray-400">{description || t('no_description')}</p>
                      <Link to={`/places/${place._id}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent transition hover:text-white">
                        {t('home_discover_place')} <ArrowUpLeft size={16} />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
          <Link to="/places" className="btn-secondary mt-6 w-full sm:hidden">{t('home_view_all')} <ChevronLeft size={17} /></Link>
        </section>

        {user && (
        <section className="border-y border-white/[0.07] bg-white/[0.018] py-14 sm:py-20">
          <div className="page-section">
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <span className="section-kicker">{t('home_services_kicker')}</span>
              <h2 className="text-3xl font-bold sm:text-4xl">{t('home_services_title')}</h2>
              <p className="mt-3 text-sm leading-7 text-gray-400">{t('home_services_description')}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {serviceCards.map(({ to, icon: Icon, title, description, tone }) => (
                <Link key={to} to={to} className="pressable-card service-card group rounded-2xl border border-white/[0.08] bg-background/50 p-5 transition hover:-translate-y-1 hover:border-accent/35">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone === 'gold' ? 'bg-accent/10 text-accent' : tone === 'rose' ? 'bg-rose-400/10 text-rose-300' : tone === 'blue' ? 'bg-blue-400/10 text-blue-300' : 'bg-teal-400/10 text-teal-300'}`}>
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-5 font-bold text-white group-hover:text-accent">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-500">{description}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-gray-400 group-hover:text-accent">{t('home_learn_more')} <ChevronLeft size={14} /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
        )}

        {user && (
        <section className="page-section py-14 sm:py-20">
          <div className="trip-banner relative overflow-hidden rounded-[1.75rem] border border-accent/20 bg-[radial-gradient(ellipse_at_85%_50%,rgba(47,183,170,0.16),transparent_45%),linear-gradient(115deg,#101d28,#0c151e)] p-7 sm:p-10 lg:p-14">
            <div className="relative z-10 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <span className="section-kicker"><CalendarDays size={15} />{t('home_trip_kicker')}</span>
                <h2 className="text-3xl font-bold leading-tight sm:text-4xl">{t('home_trip_title')}</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">{t('home_trip_description')}</p>
              </div>
              <Link to="/itineraries" className="btn-primary shrink-0">{t('home_trip_cta')} <ChevronLeft size={17} /></Link>
            </div>
            <Compass className="absolute -bottom-16 -left-8 h-56 w-56 text-white/[0.025]" strokeWidth={0.7} />
          </div>
        </section>
        )}
      </main>

      <footer className="border-t border-white/[0.07] bg-black/10">
        <div className="page-section flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link to="/" className="text-lg font-bold text-white">{t('site_name')}</Link>
            <p className="mt-1 text-sm text-gray-500">{t('home_footer_tagline')}</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-400">
            <Link to="/places" className="hover:text-accent">{t('places')}</Link>
            <Link to="/hotels" className="hover:text-accent">{t('hotel_search')}</Link>
            <Link to="/restaurants" className="hover:text-accent">{t('restaurants')}</Link>
            <Link to="/explore" className="hover:text-accent">{t('explore')}</Link>
          </div>
          <p className="text-xs text-gray-600">© {new Date().getFullYear()} {t('site_name')}</p>
        </div>
      </footer>
    </div>
  );
}
