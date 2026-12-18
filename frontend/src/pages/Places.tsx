import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import PlaceCard from '../components/PlaceCard';
import { placeService, Place, PLACE_CATEGORY_OPTIONS } from '../services/places';
import Loading from '../components/Loading';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, MapPin } from 'lucide-react';
import { useI18n } from '../services/i18n';

const TOURIST_CATEGORIES = 'historic,mosque,church,park,garden,museum,theater,market,cafe,spa';

export default function Places() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [search, setSearch] = useState(searchParams.get('search') || searchParams.get('q') || '');

  useEffect(() => {
    const fetchPlaces = async () => {
      setLoading(true);
      try {
        const response = await placeService.getPlaces({
          category: category || TOURIST_CATEGORIES,
          search: search || undefined,
        });
        setPlaces(response || []);
      } catch (error) {
        console.error('Failed to fetch places:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlaces();
  }, [category, search]);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (category) params.category = category;
    if (search) params.search = search;
    setSearchParams(params);
  }, [category, search, setSearchParams]);

  return (
    <div className="min-h-screen bg-background text-gray-100 font-outfit">
      <Navbar />

      {/* Header */}
      <section className="page-header text-white">
        <div className="absolute inset-0 bg-gradient-to-r from-primaryDark/20 to-transparent pointer-events-none" />
        <div className="absolute -left-24 top-8 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
        <div className="page-header-inner">
          <span className="section-kicker">{t('local_guide')}</span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="page-header-title font-cairo text-gradient"
          >
            {t('explore_places')}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="page-header-subtitle"
          >
            {t('explore_places_desc')}
          </motion.p>
        </div>
      </section>

      <div className="page-content">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className="md:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-panel glass-panel-hover sticky top-24 p-6"
            >
              <div className="flex items-center gap-2 mb-8">
                <Filter className="w-6 h-6 text-accent" />
                <h2 className="text-2xl font-bold text-white font-cairo">{t('filters')}</h2>
              </div>

              {/* Search */}
              <div className="mb-8 relative">
                <label className="block text-sm font-medium text-gray-400 mb-2 font-cairo">{t('search_label')}</label>
                <div className="relative">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('search')}
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-glassBorder rounded-lg focus:outline-none focus:border-accent text-white placeholder-gray-500 font-cairo transition-colors"
                  />
                  <Search className="w-5 h-5 text-gray-500 absolute left-3 top-3.5" />
                </div>
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-4 font-cairo">{t('category')}</label>
                <div className="space-y-2">
                  <button
                    onClick={() => setCategory('')}
                    className={`block w-full text-right px-4 py-3 rounded-lg transition-all font-cairo ${
                      category === ''
                        ? 'bg-gradient-gold text-secondary font-bold shadow-lg shadow-accent/20'
                        : 'bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                  >
                    {t('all')}
                  </button>
                  {PLACE_CATEGORY_OPTIONS.filter((option) => option.value).map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setCategory(option.value)}
                      className={`block w-full text-right px-4 py-3 rounded-lg transition-all font-cairo ${
                        category === option.value
                          ? 'bg-gradient-gold text-secondary font-bold shadow-lg shadow-accent/20'
                          : 'bg-white/5 text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Places Grid */}
          <div className="md:col-span-3">
            <div className="mb-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <span className="text-sm text-gray-400 font-cairo">{t('results_available')}</span>
              <span className="rounded-full bg-accent/10 px-3 py-1 text-sm font-bold text-accent">{places.length}</span>
            </div>
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <Loading />
              </div>
            ) : places.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-panel text-center py-20 flex flex-col items-center justify-center border-dashed"
              >
                <MapPin className="w-16 h-16 text-gray-600 mb-6" />
                <p className="text-gray-400 text-xl font-cairo">{t('no_places')}</p>
              </motion.div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8">
                <AnimatePresence>
                  {places.map((place, index) => (
                    <motion.div
                      key={place._id || place.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <PlaceCard place={place} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
