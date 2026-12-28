import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BedDouble, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import Navbar from '../components/Navbar';
import PlaceCard from '../components/PlaceCard';
import Loading from '../components/Loading';
import { placeService, Place } from '../services/places';
import Map from '../components/Map';

export default function Hotels() {
  const [hotels, setHotels] = useState<Place[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('rating');

  useEffect(() => {
    setLoading(true);
    placeService.getPlaces({ category: 'hotel', search: search || undefined, sortBy: sort, sortOrder: 'DESC' })
      .then(setHotels)
      .catch(() => setHotels([]))
      .finally(() => setLoading(false));
  }, [search, sort]);

  return (
    <div className="min-h-screen bg-background text-white font-cairo">
      <Navbar />
      <section className="relative overflow-hidden px-5 pb-16 pt-36">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(212,175,55,0.2),transparent_42%)]" />
        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-sm text-accent"><BedDouble size={16} /> إقامة مختارة في دمشق</span>
            <h1 className="text-4xl font-black leading-tight md:text-6xl">اختر إقامتك<br /><span className="text-gradient">بثقة وراحة</span></h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-400">تصفح فنادق دمشق المتاحة وحقق خيارات الإقامة والتوفر مباشرة مع المزود المعتمد.</p>
          </div>
          <div className="mt-9 flex max-w-2xl items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur-xl">
            <Search className="text-accent" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث باسم الفندق أو المنطقة..." className="w-full bg-transparent p-2 text-white outline-none placeholder:text-gray-500" />
          </div>
          <div className="mt-8 flex flex-wrap gap-3 text-sm text-gray-300">
            <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3"><MapPin size={17} className="text-primary" /> مواقع داخل دمشق</span>
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-5 pb-24">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-accent">دليل الإقامة</p><h2 className="mt-1 text-3xl font-black">الفنادق المتاحة <span className="text-base font-normal text-gray-500">({hotels.length})</span></h2></div><div className="flex items-center gap-3"><select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-white/10 bg-[#111c25] px-4 py-2 text-sm text-gray-300"><option value="rating">الأعلى تقييماً</option><option value="newest">الأحدث</option><option value="name">الاسم</option></select><Link to="/places?category=hotel" className="text-sm text-gray-400 hover:text-accent">عرض الكل</Link></div></div>
        {loading ? <div className="py-20"><Loading /></div> : hotels.length ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{hotels.map((hotel, index) => <motion.div key={hotel._id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}><PlaceCard place={hotel} /></motion.div>)}</div> : <div className="rounded-3xl border border-dashed border-white/15 py-20 text-center text-gray-400">لا توجد فنادق مطابقة للبحث حالياً.</div>}
        {hotels.some((hotel) => typeof hotel.latitude === 'number' && typeof hotel.longitude === 'number') && <section className="mt-12 overflow-hidden rounded-3xl border border-white/10 bg-white/5"><div className="border-b border-white/10 p-5"><h2 className="font-bold">مواقع الفنادق على الخريطة</h2><p className="mt-1 text-sm text-gray-500">اختر الفندق الأقرب إلى خط سيرك في دمشق.</p></div><Map height="360px" markers={hotels.filter((hotel) => typeof hotel.latitude === 'number' && typeof hotel.longitude === 'number').map((hotel) => ({ lat: hotel.latitude as number, lng: hotel.longitude as number, title: hotel.nameAr, id: hotel._id as any }))} /></section>}
      </main>
    </div>
  );
}
