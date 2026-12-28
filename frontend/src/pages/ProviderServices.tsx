import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Car, CheckCircle2, Clock3, Luggage, MapPinned, Search, ShieldCheck, ShoppingBag, UserRound, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import PlaceCard from '../components/PlaceCard';
import Loading from '../components/Loading';
import { placeService, Place } from '../services/places';
import bookingService from '../services/bookings';
import { useAuthStore } from '../store/authStore';

const serviceOptions = [
  { value: 'taxi', label: 'تكسي ومواصلات', icon: Car },
  { value: 'luggage_delivery', label: 'توصيل الأمتعة', icon: Luggage },
  { value: 'tourist_transport', label: 'نقل سياحي', icon: MapPinned },
  { value: 'tour_guide', label: 'مرشد سياحي', icon: UserRound },
  { value: 'car_rental', label: 'تأجير سيارات', icon: Car },
  { value: 'shop', label: 'متجر حرف وهدايا', icon: ShoppingBag },
];

export default function ProviderServices() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [services, setServices] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Place | null>(null);
  const [bookingDate, setBookingDate] = useState('');
  const [guests, setGuests] = useState(1);
  const [notes, setNotes] = useState('');
  const [serviceDetails, setServiceDetails] = useState<Record<string, string | number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const category = params.get('category') || 'taxi';
  const current = serviceOptions.find((option) => option.value === category) || serviceOptions[0];
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    placeService.getPlaces({ category })
      .then((data) => { if (active) setServices(data); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'تعذر تحميل مزودي الخدمة'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category]);

  const requestService = (provider: Place) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setMessage('');
    setSelected(provider);
    setBookingDate('');
    setGuests(1);
    setNotes('');
    setServiceDetails({});
  };

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || !bookingDate) return;
    try {
      setSubmitting(true);
      const start = new Date(`${bookingDate}T09:00:00`);
      const days = category === 'car_rental' ? Math.max(1, Number(serviceDetails.days) || 1) : 1;
      const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
      await bookingService.create({
        placeId: selected._id,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        guests,
        serviceType: ['taxi', 'tourist_transport', 'car_rental', 'luggage_delivery'].includes(category) ? 'transport' : 'activity',
        notes,
        serviceDetails,
      });
      setSelected(null);
      setMessage('تم إرسال طلبك إلى مقدم الخدمة. انتظر تأكيد التوفر والسعر النهائي قبل الدفع.');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذر إرسال الطلب حالياً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white font-cairo">
      <Navbar />
      <section className="relative overflow-hidden px-5 pb-14 pt-36">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(212,175,55,0.18),transparent_42%)]" />
        <div className="relative mx-auto max-w-7xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-sm text-accent"><ShieldCheck size={16} /> مزودون معتمدون فقط</span>
          <h1 className="mt-5 text-4xl font-black md:text-6xl">خدمات تحتاجها<br /><span className="text-gradient">في رحلتك</span></h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-gray-400">تظهر هنا الخدمات التي أضافها واعتمدها مقدموها. الطلب ينتظر تأكيد المزود ولا يعتبر حجزاً مؤكداً.</p>
        </div>
      </section>
      <main className="mx-auto max-w-7xl px-5 pb-24">
        <div className="mb-10 grid gap-5 md:grid-cols-2">
          <button onClick={() => setParams({ category: 'taxi' })} className="group rounded-3xl border border-accent/20 bg-gradient-to-br from-accent/15 to-white/5 p-6 text-right transition hover:-translate-y-1 hover:border-accent/50">
            <div className="mb-5 flex items-center justify-between"><span className="rounded-2xl bg-accent/15 p-3 text-accent"><Car size={26} /></span><span className="text-xs text-gray-500">خدمة النقل</span></div>
            <h2 className="text-2xl font-black">النقل والتكسي</h2>
            <p className="mt-2 text-sm leading-6 text-gray-400">طلبات مباشرة إلى مزودي النقل المعتمدين.</p>
            <span className="mt-5 inline-block text-sm font-bold text-accent">عرض مزودي النقل ←</span>
          </button>
          <button onClick={() => setParams({ category: 'luggage_delivery' })} className="group rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/15 to-white/5 p-6 text-right transition hover:-translate-y-1 hover:border-primary/50">
            <div className="mb-5 flex items-center justify-between"><span className="rounded-2xl bg-primary/15 p-3 text-primary"><Luggage size={26} /></span><span className="text-xs text-gray-500">خدمة الأمتعة</span></div>
            <h2 className="text-2xl font-black">توصيل الأمتعة</h2>
            <p className="mt-2 text-sm leading-6 text-gray-400">اطلب الخدمة من مقدم معتمد عند توفره.</p>
            <span className="mt-5 inline-block text-sm font-bold text-primary">عرض مزودي الأمتعة ←</span>
          </button>
        </div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {serviceOptions.map(({ value, label, icon: Icon }) => (
              <button key={value} onClick={() => setParams({ category: value })} className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm transition ${category === value ? 'border-accent bg-accent text-secondary font-bold' : 'border-white/10 bg-white/5 text-gray-300 hover:border-accent/40'}`}>
                <Icon size={17} />{label}
              </button>
            ))}
          </div>
          <Link to="/places" className="text-sm text-gray-400 hover:text-accent">الأماكن السياحية</Link>
        </div>
        {message && <div role="status" className="mb-6 flex items-center gap-3 rounded-2xl border border-green-400/20 bg-green-500/10 p-4 text-green-200"><CheckCircle2 size={20} />{message}</div>}
        {error && <div role="alert" className="mb-6 rounded-2xl border border-red-400/20 bg-red-500/10 p-4 text-red-200">{error}</div>}
        <div className="mb-6 flex items-center justify-between">
          <div><p className="text-sm text-accent">{current.label}</p><h2 className="mt-1 text-2xl font-black">مزودون معتمدون <span className="text-base font-normal text-gray-500">({services.length})</span></h2></div>
          <div className="flex items-center gap-2 text-gray-400"><Clock3 /><Search /></div>
        </div>
        {loading ? <Loading /> : services.length ? (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div key={service._id} className="flex flex-col gap-3">
                <PlaceCard place={service} />
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm">
                  {service.serviceDetails?.primary && <p className="text-gray-300">{service.serviceDetails.primary}</p>}
                  {service.serviceDetails?.price && <p className="mt-2 text-accent">سعر إرشادي: {service.serviceDetails.price} SYP — السعر النهائي يؤكده المزود</p>}
                  {service.serviceDetails?.availability && <p className="mt-2 text-gray-400">التوفر: {service.serviceDetails.availability}</p>}
                </div>
                <button onClick={() => requestService(service)} className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 font-bold text-accent transition hover:bg-accent hover:text-secondary">
                  إرسال طلب إلى {service.nameAr}
                </button>
              </div>
            ))}
          </div>
        ) : <div className="rounded-3xl border border-dashed border-white/15 py-20 text-center text-gray-400">لا يوجد مزود معتمد لهذه الخدمة حالياً. لا نعرض أسعاراً أو خدمات غير مؤكدة.</div>}
      </main>
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={submitRequest} className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#111c25] p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div><p className="text-sm text-accent">طلب {current.label}</p><h2 className="mt-1 text-2xl font-black">{selected.nameAr}</h2></div>
              <button type="button" onClick={() => setSelected(null)} className="text-gray-400 hover:text-white" aria-label="إغلاق"><X /></button>
            </div>
            <div className="mb-5 rounded-2xl border border-accent/20 bg-accent/5 p-4 text-sm leading-6 text-gray-300">
              السعر الظاهر إرشادي إن وُجد. يراجع المزود الطلب ويؤكد السعر النهائي والتوفر قبل إرسال أي رمز دفع.
            </div>
            <label className="mb-4 block text-sm text-gray-300">التاريخ<input required type="date" min={today} value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            <label className="mb-4 block text-sm text-gray-300">{category === 'luggage_delivery' ? 'عدد الحقائب' : 'عدد الأشخاص'}<input required type="number" min={1} max={20} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            {category === 'taxi' && <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm text-gray-300">نقطة الانطلاق<input required value={String(serviceDetails.pickup || '')} onChange={(e) => setServiceDetails({ ...serviceDetails, pickup: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
              <label className="block text-sm text-gray-300">الوجهة<input required value={String(serviceDetails.destination || '')} onChange={(e) => setServiceDetails({ ...serviceDetails, destination: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            </div>}
            {category === 'tourist_transport' && <label className="mb-4 block text-sm text-gray-300">مسار الرحلة<input required value={String(serviceDetails.route || '')} onChange={(e) => setServiceDetails({ ...serviceDetails, route: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>}
            {category === 'car_rental' && <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm text-gray-300">مدة الإيجار (أيام)<input required type="number" min={1} max={60} value={Number(serviceDetails.days || 1)} onChange={(e) => setServiceDetails({ ...serviceDetails, days: Number(e.target.value) })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
              <label className="block text-sm text-gray-300">مكان التسليم<input required value={String(serviceDetails.dropoff || '')} onChange={(e) => setServiceDetails({ ...serviceDetails, dropoff: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            </div>}
            {category === 'luggage_delivery' && <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm text-gray-300">مكان الاستلام<input required value={String(serviceDetails.pickup || '')} onChange={(e) => setServiceDetails({ ...serviceDetails, pickup: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
              <label className="block text-sm text-gray-300">مكان التسليم<input required value={String(serviceDetails.dropoff || '')} onChange={(e) => setServiceDetails({ ...serviceDetails, dropoff: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            </div>}
            {category === 'tour_guide' && <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-sm text-gray-300">لغة الجولة<select value={String(serviceDetails.language || 'العربية')} onChange={(e) => setServiceDetails({ ...serviceDetails, language: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white"><option>العربية</option><option>الإنجليزية</option><option>الفرنسية</option></select></label>
              <label className="block text-sm text-gray-300">عدد الساعات<input required type="number" min={1} max={12} value={Number(serviceDetails.hours || 3)} onChange={(e) => setServiceDetails({ ...serviceDetails, hours: Number(e.target.value) })} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            </div>}
            <label className="mb-6 block text-sm text-gray-300">تفاصيل إضافية<textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-2 min-h-24 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-white" /></label>
            <button disabled={submitting} className="w-full rounded-xl bg-accent py-3 font-black text-secondary disabled:opacity-50">{submitting ? 'جاري إرسال الطلب...' : 'إرسال الطلب للمزود'}</button>
          </form>
        </div>
      )}
    </div>
  );
}
