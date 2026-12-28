import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChefHat, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import Navbar from '../components/Navbar';
import PlaceCard from '../components/PlaceCard';
import Loading from '../components/Loading';
import { placeService, Place } from '../services/places';

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState<Place[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    placeService.getPlaces({ category: 'restaurant', search: search || undefined, sortBy: 'rating', sortOrder: 'DESC' })
      .then(setRestaurants)
      .catch(() => setRestaurants([]))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="min-h-screen bg-background text-white font-cairo">
      <Navbar />
      <section className="relative overflow-hidden px-5 pb-16 pt-36">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(212,175,55,0.2),transparent_42%)]" />
        <div className="relative mx-auto max-w-7xl">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-sm text-accent"><ChefHat size={16} /> مطاعم دمشق المختارة</span>
          <h1 className="text-4xl font-black leading-tight md:text-6xl">نكهات دمشق<br /><span className="text-gradient">على مائدتك</span></h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-400">تصفح المطاعم والمقاهي من البيانات المعتمدة. الحجز والتوفر يُعرضان فقط عند ارتباط مكان بمزود حقيقي داخل المنصة.</p>
          <div className="mt-9 flex max-w-2xl items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-xl">
            <Search className="text-accent" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث باسم المطعم أو المنطقة..." className="w-full bg-transparent p-2 text-white outline-none placeholder:text-gray-500" />
          </div>
          <div className="mt-8 flex flex-wrap gap-3 text-sm text-gray-300">
            <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3"><MapPin size={17} className="text-primary" /> داخل دمشق</span>
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-5 pb-24">
        <div className="mb-7 flex items-end justify-between"><div><p className="text-sm text-accent">دليل الطعام</p><h2 className="mt-1 text-3xl font-black">المطاعم المتاحة <span className="text-base font-normal text-gray-500">({restaurants.length})</span></h2></div><Link to="/places?category=restaurant" className="text-sm text-gray-400 hover:text-accent">عرض القائمة الكاملة</Link></div>
        {loading ? <div className="py-20"><Loading /></div> : restaurants.length ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{restaurants.map((restaurant, index) => <motion.div key={restaurant._id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}><PlaceCard place={restaurant} /></motion.div>)}</div> : <div className="rounded-3xl border border-dashed border-white/15 py-20 text-center text-gray-400">لا توجد مطاعم معتمدة مطابقة للبحث حالياً.</div>}
      </main>
    </div>
  );
}
