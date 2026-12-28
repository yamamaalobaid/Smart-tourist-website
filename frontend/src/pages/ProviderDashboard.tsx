import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProviderShell from '../components/ProviderShell';
import { CalendarCheck, CalendarDays, CheckCircle2, Clock3, Eye, Save, Search, Users, XCircle } from 'lucide-react';
import apiClient from '../services/api';
import { useAuthStore } from '../store/authStore';

const empty = {
  nameAr: '', nameEn: '', category: 'hotel', descriptionAr: '', descriptionEn: '',
  addressAr: '', addressEn: '', phone: '', email: '', website: '',
  paymentQrImage: '',
  serviceDetails: { primary: '', price: '', availability: '', cancellationPolicy: '', terms: '', catalog: [] as any[], deliveryLocations: [] as string[] },
};

export default function ProviderDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [business, setBusiness] = useState<any>(null);
  const [form, setForm] = useState(empty);
  const [paymentQrImage, setPaymentQrImage] = useState('');
  const [bookings, setBookings] = useState<any[]>([]);
  const [shoppingRequests, setShoppingRequests] = useState<any[]>([]);
  const [shoppingMessages, setShoppingMessages] = useState<Record<string, string>>({});
  const [shoppingQuotes, setShoppingQuotes] = useState<Record<string, string>>({});
  const [deliveryLocationsText, setDeliveryLocationsText] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});
  const [providerMessages, setProviderMessages] = useState<Record<string, string>>({});
  const tab = new URLSearchParams(window.location.search).get('tab') || 'overview';
  useEffect(() => {
    if (!user || user.role !== 'business_owner') { navigate('/'); return; }
    let active = true;
    const refresh = () => {
      Promise.all([
        apiClient.get('/business'),
        apiClient.get('/business/bookings'),
        apiClient.get('/business/service-requests'),
      ]).then(([b, r, shopping]) => {
        if (!active) return;
        if (b.data.data) {
          setBusiness(b.data.data);
          setPaymentQrImage(b.data.data.paymentQrImage || '');
          setForm({ ...empty, ...b.data.data, serviceDetails: { ...empty.serviceDetails, ...(b.data.data.serviceDetails || {}) } });
          setDeliveryLocationsText(Array.isArray(b.data.data.serviceDetails?.deliveryLocations)
            ? b.data.data.serviceDetails.deliveryLocations.join('\n')
            : '');
        }
        setBookings(r.data.data || []);
        setShoppingRequests(shopping.data.data || []);
      }).catch((err) => {
        if (active) setError(err.response?.data?.message || 'تعذر تحميل بيانات المشروع.');
      }).finally(() => {
        if (active) setLoading(false);
      });
    };
    refresh();
    const interval = tab === 'profile' ? undefined : window.setInterval(refresh, 15000);
    const handleVisibility = () => {
      if (tab !== 'profile' && document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      if (interval) window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, navigate]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const deliveryLocations = deliveryLocationsText
      .split(/\r?\n/)
      .map((location) => location.trim())
      .filter(Boolean);
    if (deliveryLocations.length > 30 || deliveryLocations.some((location) => location.length > 150)) {
      setError('أضف حتى 30 نقطة توصيل، على ألا يتجاوز اسم النقطة 150 حرفاً.');
      return;
    }
    try {
      const response = await apiClient.patch('/business/profile', {
        ...form,
        serviceDetails: { ...form.serviceDetails, deliveryLocations },
        paymentQrImage,
      });
      setBusiness(response.data.data);
      setMessage('تم حفظ بيانات المشروع بنجاح.');
    } catch (err: any) { setError(err.response?.data?.message || 'تعذر حفظ البيانات.'); }
  };
  const updateBooking = async (id: string, status: string, serviceStatus?: string, totalAmount?: number, providerMessage?: string) => {
    try {
      const response = await apiClient.patch(`/business/bookings/${id}`, { status, serviceStatus, totalAmount, providerMessage });
      setBookings(bookings.map((b) => b._id === id ? { ...b, ...response.data.data, userId: b.userId, placeId: b.placeId } : b));
    } catch (err: any) { setError(err.response?.data?.message || 'تعذر تحديث حالة الحجز.'); }
  };
  const verifyPayment = async (id: string) => {
    try {
      const response = await apiClient.patch(`/business/bookings/${id}/verify-payment`);
      setBookings(bookings.map((booking) => booking._id === id ? { ...booking, ...response.data.data, userId: booking.userId, placeId: booking.placeId } : booking));
      setMessage('تم التحقق من الحوالة وتسجيلها.');
    } catch (err: any) { setError(err.response?.data?.message || 'تعذر التحقق من الحوالة.'); }
  };

  const updateShoppingRequest = async (id: string, status: 'quoted' | 'cancelled' | 'completed', quotedTotal?: number) => {
    const providerMessage = shoppingMessages[id] || '';
    if (status === 'cancelled' && !providerMessage.trim()) {
      setError('اكتب سبب الرفض قبل إلغاء طلب التسوق.');
      return;
    }
    if (status === 'quoted' && (!Number.isFinite(quotedTotal) || Number(quotedTotal) <= 0)) {
      setError('أدخل السعر الإجمالي بالليرة السورية قبل إرسال العرض.');
      return;
    }
    try {
      const response = await apiClient.patch(`/business/service-requests/${id}`, { status, providerMessage, quotedTotal });
      setShoppingRequests((current) => current.map((request) => request._id === id ? response.data.data : request));
      setMessage(status === 'cancelled' ? 'تم رفض الطلب وإرسال السبب للمستخدم.' : 'تم تحديث طلب التسوق بنجاح.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'تعذر تحديث طلب التسوق.');
    }
  };
  const handleQrUpload = (file?: File) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1_800_000) {
      setError('اختر صورة PNG أو JPEG أو WebP بحجم لا يتجاوز 1.8 ميغابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPaymentQrImage(String(reader.result || ''));
    reader.onerror = () => setError('تعذرت قراءة صورة QR.');
    reader.readAsDataURL(file);
  };
  const pending = bookings.filter((b) => b.status === 'pending').length;
  const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
  const revenue = bookings.filter((b) => b.paymentStatus === 'paid').reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const cancelled = bookings.filter((b) => b.status === 'cancelled').length;
  const conversion = bookings.length ? Math.round((confirmed / bookings.length) * 100) : 0;
  const categoryLabel: Record<string, string> = { hotel: 'فندق', restaurant: 'مطعم', tour: 'جولة سياحية', experience: 'تجربة سياحية', shop: 'متجر', activity: 'نشاط سياحي', taxi: 'تكسي ومواصلات', luggage_delivery: 'توصيل الأمتعة', tourist_transport: 'نقل سياحي', tour_guide: 'مرشد سياحي', car_rental: 'تأجير سيارات' };
  const statusLabel: Record<string, string> = { pending: 'بانتظار المراجعة', confirmed: 'مؤكد', completed: 'مكتمل', cancelled: 'مرفوض أو ملغى' };
  const serviceStatusLabel: Record<string, string> = { requested: 'طلب جديد', accepted: 'تم القبول', driver_assigned: 'تم تعيين السائق', picked_up: 'تم الاستلام', in_transit: 'قيد التوصيل', delivered: 'تم التسليم', approved: 'تمت الموافقة', active: 'قيد الاستخدام', returned: 'تمت الإعادة', completed: 'مكتمل', cancelled: 'ملغى' };
  const detailLabel: Record<string, string> = {
    vehicleType: 'نوع المركبة', pickupLocation: 'نقطة الانطلاق', dropoffLocation: 'الوجهة',
    route: 'مسار الرحلة', rentalDays: 'مدة الإيجار', deliveryLocation: 'مكان التسليم',
    pickupAddress: 'مكان الاستلام', deliveryAddress: 'مكان التسليم', luggageCount: 'عدد الحقائب',
    language: 'اللغة', hours: 'عدد الساعات', guests: 'عدد الأشخاص', notes: 'ملاحظات',
  };
  const formatDate = (value?: string) => value ? new Intl.DateTimeFormat('ar-SY', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value)) : 'موعد غير محدد';
  const bookingDate = (booking: any) => booking.startDate || booking.bookingDate;
  const filteredBookings = useMemo(() => bookings.filter((booking) => {
    const matchesStatus = bookingFilter === 'all' || booking.status === bookingFilter;
    const query = bookingSearch.trim().toLowerCase();
    const searchable = `${booking.bookingNumber || ''} ${booking.userId?.firstName || ''} ${booking.userId?.lastName || ''} ${booking.placeId?.nameAr || ''}`.toLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  }), [bookings, bookingFilter, bookingSearch]);
  const upcomingBookings = useMemo(() => bookings
    .filter((booking) => booking.status !== 'cancelled' && new Date(bookingDate(booking)).getTime() >= Date.now())
    .sort((a, b) => new Date(bookingDate(a)).getTime() - new Date(bookingDate(b)).getTime())
    .slice(0, 5), [bookings]);
  const serviceOptions = (booking: any) => {
    const category = booking.placeId?.category;
    if (category === 'taxi' || category === 'tourist_transport') return ['requested', 'accepted', 'driver_assigned', 'picked_up', 'completed', 'cancelled'];
    if (category === 'luggage_delivery') return ['requested', 'accepted', 'picked_up', 'in_transit', 'delivered', 'cancelled'];
    if (category === 'car_rental') return ['requested', 'approved', 'active', 'returned', 'completed', 'cancelled'];
    return ['requested', 'accepted', 'completed', 'cancelled'];
  };
  const generalStatus = (serviceStatus: string) => serviceStatus === 'requested' ? 'pending' : serviceStatus === 'cancelled' ? 'cancelled' : serviceStatus === 'completed' || serviceStatus === 'delivered' || serviceStatus === 'returned' ? 'completed' : 'confirmed';
  if (loading) return <ProviderShell><div className="py-20 text-center text-gray-400">جاري تحميل مساحة العمل...</div></ProviderShell>;
  return <ProviderShell>
    {error && <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">{error}</div>}
    {business && <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-accent">{categoryLabel[business.category] || business.category}</p><h1 className="mt-1 text-3xl font-black">{business.nameAr}</h1><p className="mt-2 text-gray-400">أدر مشروعك وطلبات زبائنك من مكان واحد.</p></div><span className="rounded-full bg-green-500/15 px-4 py-2 text-sm text-green-300">{business.status === 'approved' ? 'نشط ومعتمد' : business.status}</span></div>}
    {tab === 'overview' && <><div className="grid gap-4 md:grid-cols-4">{[
      [CalendarCheck, 'إجمالي الحجوزات', bookings.length, 'text-accent'], [Clock3, 'طلبات بانتظارك', pending, 'text-yellow-300'], [CheckCircle2, 'حجوزات مؤكدة', confirmed, 'text-green-300'], [Users, 'مدفوعات متحقق منها', `${revenue} ل.س`, 'text-blue-300'],
    ].map(([Icon, label, value, color]: any) => <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-5"><Icon className={color} /><p className="mt-5 text-sm text-gray-400">{label}</p><p className="mt-1 text-2xl font-black">{value}</p></div>)}</div><div className="mt-8 grid gap-6 lg:grid-cols-3"><div className="rounded-2xl border border-white/10 bg-white/5 p-6 lg:col-span-2"><h2 className="mb-4 text-xl font-bold">آخر الطلبات</h2>{bookings.slice(0, 5).map((b) => <div key={b._id} className="flex items-center justify-between border-b border-white/10 py-4 last:border-0"><span>{b.userId?.firstName || 'زائر'} — {b.placeId?.nameAr}</span><span className="text-sm text-gray-400">{statusLabel[b.status] || b.status}</span></div>)}{!bookings.length && <p className="text-gray-500">لا توجد حجوزات بعد.</p>}</div><div className="rounded-2xl border border-white/10 bg-white/5 p-6"><h2 className="mb-4 font-bold">أداء الحجوزات</h2><div className="space-y-4 text-sm"><div className="flex justify-between"><span className="text-gray-400">نسبة التأكيد</span><strong className="text-green-300">{conversion}%</strong></div><div className="flex justify-between"><span className="text-gray-400">ملغاة</span><strong className="text-red-300">{cancelled}</strong></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-gold" style={{ width: `${conversion}%` }} /></div></div></div></div><div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-6"><div className="mb-4 flex items-center gap-3"><CalendarDays className="text-accent" /><div><h2 className="font-bold">المواعيد القادمة</h2><p className="text-sm text-gray-400">أقرب الطلبات التي تحتاج إلى متابعة.</p></div></div>{upcomingBookings.length ? <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">{upcomingBookings.map((b) => <div key={b._id} className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-xs text-accent">{formatDate(bookingDate(b))}</p><p className="mt-2 truncate text-sm font-bold">{b.placeId?.nameAr || 'طلب خدمة'}</p><p className="mt-1 text-xs text-gray-400">{statusLabel[b.status] || b.status}</p></div>)}</div> : <p className="text-sm text-gray-500">لا توجد مواعيد قادمة.</p>}</div></>}
    {tab === 'bookings' && (
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black">إدارة الحجوزات والطلبات</h2>
            <p className="mt-2 text-sm text-gray-400">حدد السعر النهائي قبل قبول الطلب، ثم تحقق من رمز الحوالة يدوياً.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="relative">
              <Search size={17} className="absolute right-3 top-3.5 text-gray-500" />
              <input value={bookingSearch} onChange={(e) => setBookingSearch(e.target.value)} placeholder="ابحث برقم الحجز أو اسم الزبون" className="w-64 rounded-xl border border-white/10 bg-black/20 py-3 pl-3 pr-10 text-sm" />
            </label>
            <select value={bookingFilter} onChange={(e) => setBookingFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#111c25] p-3 text-sm">
              <option value="all">كل الحالات</option><option value="pending">بانتظار المراجعة</option><option value="confirmed">مؤكد</option><option value="completed">مكتمل</option><option value="cancelled">ملغى</option>
            </select>
          </div>
        </div>
        <div className="space-y-3">
          {shoppingRequests.length > 0 && (
            <div className="mb-6 space-y-3">
              <h3 className="text-lg font-bold text-accent">طلبات التسوق الخاصة بالمتجر</h3>
              {shoppingRequests.map((request) => (
                <div key={request._id} className="rounded-2xl border border-accent/20 bg-accent/5 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-bold">{request.userId?.firstName || 'زبون'} {request.userId?.lastName || ''}</p>
                      <p className="mt-2 text-sm text-gray-400">
                        {Array.isArray(request.details?.items)
                          ? request.details.items.map((item: any) => `${item.productName} × ${item.quantity}`).join('، ')
                          : (request.details?.products || []).join('، ') || 'طلب تسوق'}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        نقطة التوصيل: {String(request.details?.deliveryLocation || 'غير محددة')}
                      </p>
                      {Array.isArray(request.details?.items) && request.details.items.some((item: any) => Object.keys(item.customizations || {}).length > 0) && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {request.details.items.flatMap((item: any) => Object.entries(item.customizations || {}).map(([key, value]) => (
                            <span key={`${item.productId}-${key}`} className="rounded-lg bg-accent/10 px-3 py-2 text-xs text-accent">
                              {item.productName} · {key === 'finish' ? 'التشطيب' : key === 'size' ? 'المقاس' : 'النقش'}: {String(value)}
                            </span>
                          )))}
                        </div>
                      )}
                      {request.details?.deliveryInstructions && (
                        <p className="mt-2 text-sm text-gray-400">ملاحظات التوصيل: {request.details.deliveryInstructions}</p>
                      )}
                      {request.details?.quotedTotal && (
                        <p className="mt-2 font-bold text-accent">السعر الإجمالي: {Number(request.details.quotedTotal).toLocaleString('ar-SY')} ل.س</p>
                      )}
                    </div>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs">
                      {request.status === 'quoted' ? 'بانتظار موافقة العميل' : request.status === 'confirmed' ? 'بانتظار التوصيل' : request.status === 'cancelled' ? 'ملغى' : request.status === 'completed' ? 'تم التوصيل' : 'بانتظار المراجعة'}
                    </span>
                  </div>
                  {request.status === 'pending' && (
                    <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
                      <input
                        type="number"
                        min="1"
                        value={shoppingQuotes[request._id] || ''}
                        onChange={(e) => setShoppingQuotes((current) => ({ ...current, [request._id]: e.target.value }))}
                        placeholder="السعر الإجمالي (ل.س)"
                        aria-label="السعر الإجمالي لطلب المتجر"
                        className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
                      />
                      <textarea
                        value={shoppingMessages[request._id] || ''}
                        onChange={(e) => setShoppingMessages((current) => ({ ...current, [request._id]: e.target.value }))}
                        placeholder="تفاصيل العرض أو سبب الرفض..."
                        className="min-h-20 rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
                      />
                      <button type="button" onClick={() => updateShoppingRequest(request._id, 'quoted', Number(shoppingQuotes[request._id]))} className="rounded-xl bg-green-500/15 px-4 py-3 text-sm font-bold text-green-300">
                        إرسال عرض السعر
                      </button>
                      <button type="button" onClick={() => updateShoppingRequest(request._id, 'cancelled')} className="rounded-xl bg-red-500/15 px-4 py-3 text-sm font-bold text-red-300">
                        رفض الطلب
                      </button>
                    </div>
                  )}
                  {request.status === 'confirmed' && (
                    <div className="mt-4 flex flex-wrap items-start gap-3">
                      <textarea
                        value={shoppingMessages[request._id] || ''}
                        onChange={(e) => setShoppingMessages((current) => ({ ...current, [request._id]: e.target.value }))}
                        placeholder="رسالة للعميل أو سبب إلغاء الطلب..."
                        aria-label="رسالة عن طلب التوصيل"
                        className="min-h-20 w-full max-w-md rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => updateShoppingRequest(request._id, 'completed')}
                        className="rounded-xl bg-green-500/15 px-4 py-3 text-sm font-bold text-green-300"
                      >
                        تأكيد التوصيل
                      </button>
                      <button
                        type="button"
                        onClick={() => updateShoppingRequest(request._id, 'cancelled')}
                        className="rounded-xl bg-red-500/15 px-4 py-3 text-sm font-bold text-red-300"
                      >
                        إلغاء الطلب
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {filteredBookings.map((b) => (
            <div key={b._id} className="rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-accent/40">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-bold">{b.userId?.firstName || 'زائر'} {b.userId?.lastName || ''}</p>
                    <span className="rounded-full bg-accent/10 px-3 py-1 text-xs text-accent">{categoryLabel[b.serviceType] || categoryLabel[b.placeId?.category] || 'خدمة'}</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-400">{b.placeId?.nameAr || 'طلب خدمة'} · {formatDate(bookingDate(b))} · {b.numberOfGuests || 1} ضيف</p>
                  <p className="mt-1 text-xs text-gray-500">رقم الطلب: {b.bookingNumber || b._id}</p>
                  {b.totalAmount > 0 && <p className="mt-2 font-bold text-accent">السعر المحدد: {b.totalAmount.toLocaleString('ar-SY')} {b.currency || 'SYP'}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs ${b.status === 'confirmed' ? 'bg-green-500/15 text-green-300' : b.status === 'cancelled' ? 'bg-red-500/15 text-red-300' : b.status === 'completed' ? 'bg-blue-500/15 text-blue-300' : 'bg-yellow-500/15 text-yellow-300'}`}>
                    {serviceStatusLabel[b.serviceStatus || b.status] || statusLabel[b.status] || b.status}
                  </span>
                  {b.status === 'pending' && (
                    <input
                      type="number"
                      min="1"
                      value={quoteAmounts[b._id] || ''}
                      onChange={(e) => setQuoteAmounts({ ...quoteAmounts, [b._id]: e.target.value })}
                      placeholder="السعر النهائي (SYP)"
                      aria-label="السعر النهائي بالليرة السورية"
                      className="w-44 rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
                    />
                  )}
                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <textarea
                      value={providerMessages[b._id] || b.providerMessage || ''}
                      onChange={(e) => setProviderMessages((current) => ({ ...current, [b._id]: e.target.value }))}
                      placeholder="رسالة للمستخدم: قبول، نقص مبلغ، عدم توفر مكان..."
                      aria-label="رسالة المزود للمستخدم"
                      className="min-h-20 w-full max-w-md rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
                    />
                  )}
                  {b.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const quote = Number(quoteAmounts[b._id] || b.totalAmount);
                          if (!Number.isFinite(quote) || quote <= 0) {
                            setError('أدخل السعر النهائي قبل قبول الحجز.');
                            return;
                          }
                          void updateBooking(b._id, 'confirmed', 'accepted', quote, providerMessages[b._id] || '');
                        }}
                        className="rounded-xl bg-green-500/15 px-4 py-3 text-sm font-bold text-green-300"
                      >
                        قبول الحجز
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const message = (providerMessages[b._id] || '').trim();
                          if (!message) {
                            setError('اكتب سبب الرفض حتى يصل للمستخدم.');
                            return;
                          }
                          void updateBooking(b._id, 'cancelled', 'cancelled', undefined, message);
                        }}
                        className="rounded-xl bg-red-500/15 px-4 py-3 text-sm font-bold text-red-300"
                      >
                        رفض الحجز
                      </button>
                    </div>
                  )}
                  <select
                    value={b.serviceStatus || (b.status === 'confirmed' ? 'accepted' : b.status)}
                    onChange={(e) => {
                      const nextServiceStatus = e.target.value;
                      const nextStatus = generalStatus(nextServiceStatus);
                      const quote = Number(quoteAmounts[b._id] || b.totalAmount);
                      updateBooking(b._id, nextStatus, nextServiceStatus, nextStatus === 'confirmed' ? quote : undefined, providerMessages[b._id] || b.providerMessage || '');
                    }}
                    aria-label="تحديث حالة الخدمة"
                    className="rounded-xl border border-white/10 bg-[#111c25] p-3"
                  >
                    {serviceOptions(b)
                      .filter((option) => option !== 'completed' || b.paymentStatus === 'paid')
                      .map((option) => <option key={option} value={option}>{serviceStatusLabel[option]}</option>)}
                  </select>
                  {b.paymentStatus === 'submitted' && (
                    <button onClick={() => verifyPayment(b._id)} className="rounded-xl bg-green-500/15 px-4 py-3 text-sm font-bold text-green-300">
                      تحقق من الحوالة {b.transactionId ? `(${b.transactionId})` : ''}
                    </button>
                  )}
                  {b.paymentStatus === 'paid' && <span className="text-sm font-bold text-green-300">تم التحقق من الدفع</span>}
                </div>
              </div>
              {b.serviceDetails && Object.keys(b.serviceDetails).length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  {Object.entries(b.serviceDetails).map(([key, value]) => <span key={key} className="rounded-lg bg-accent/10 px-3 py-2 text-xs text-accent">{detailLabel[key] || key}: {String(value)}</span>)}
                </div>
              )}
            </div>
          ))}
          {!filteredBookings.length && <p className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-gray-500">{bookings.length ? 'لا توجد نتائج مطابقة للفلاتر الحالية.' : 'لا توجد طلبات حجوزات حالياً.'}</p>}
        </div>
      </section>
    )}
    {tab === 'profile' && (
      <section>
        <h2 className="mb-6 text-2xl font-black">ملف المشروع وإعداداته</h2>
        <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-6 md:grid-cols-2">
          {Object.keys(empty).filter((key) => key !== 'serviceDetails').map((key) => (
            <input key={key} value={(form as any)[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={key} className="rounded-xl border border-white/10 bg-black/20 p-3" required={['nameAr', 'nameEn', 'category'].includes(key)} />
          ))}
          <input value={form.serviceDetails?.primary || ''} onChange={(e) => setForm({ ...form, serviceDetails: { ...form.serviceDetails, primary: e.target.value } })} placeholder={business?.category === 'hotel' ? 'أنواع الغرف والخدمات' : business?.category === 'restaurant' ? 'نوع المطبخ وساعات العمل' : business?.category === 'taxi' ? 'المناطق، نوع السيارة، التعرفة' : business?.category === 'luggage_delivery' ? 'الأوزان والمناطق ومدة التوصيل' : business?.category === 'tour_guide' ? 'اللغات والتخصصات' : business?.category === 'tourist_transport' ? 'نوع المركبات والمسارات' : 'تفاصيل الخدمة الأساسية'} className="rounded-xl border border-accent/30 bg-black/20 p-3 md:col-span-2" />
          <input value={form.serviceDetails?.price || ''} onChange={(e) => setForm({ ...form, serviceDetails: { ...form.serviceDetails, price: e.target.value } })} placeholder="سعر إرشادي يبدأ من (ل.س)" className="rounded-xl border border-accent/30 bg-black/20 p-3" />
          <input value={form.serviceDetails?.availability || ''} onChange={(e) => setForm({ ...form, serviceDetails: { ...form.serviceDetails, availability: e.target.value } })} placeholder="التوفر وساعات العمل" className="rounded-xl border border-accent/30 bg-black/20 p-3" />
          <textarea value={form.serviceDetails?.cancellationPolicy || ''} onChange={(e) => setForm({ ...form, serviceDetails: { ...form.serviceDetails, cancellationPolicy: e.target.value } })} placeholder="سياسة الإلغاء والاسترداد" className="min-h-24 rounded-xl border border-accent/30 bg-black/20 p-3 md:col-span-2" />
          <textarea value={form.serviceDetails?.terms || ''} onChange={(e) => setForm({ ...form, serviceDetails: { ...form.serviceDetails, terms: e.target.value } })} placeholder="الشروط والتعليمات قبل الطلب" className="min-h-24 rounded-xl border border-accent/30 bg-black/20 p-3 md:col-span-2" />
          {business?.category === 'shop' && (
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-bold text-accent">نقاط التوصيل المتاحة</label>
              <p className="mb-3 text-xs leading-5 text-gray-400">أضف نقطة واحدة في كل سطر. سيختار العميل من هذه النقاط فقط.</p>
              <textarea
                value={deliveryLocationsText}
                onChange={(e) => setDeliveryLocationsText(e.target.value)}
                placeholder={'مثال: فندق ...، بهو الاستقبال\nمثال: نقطة استلام المتجر'}
                className="mb-5 min-h-28 w-full rounded-xl border border-accent/30 bg-black/20 p-3"
              />
              <label className="mb-2 block text-sm font-bold text-accent">كتالوج المتجر (JSON قابل للتعديل)</label>
              <p className="mb-3 text-xs leading-5 text-gray-400">
                لا تظهر صورة المنتج إلا عند إضافة رابط صورة فعلية مطابقة للمنتج مع الحقل "imageIsActual": true.
              </p>
              <textarea
                value={JSON.stringify(form.serviceDetails?.catalog || [], null, 2)}
                onChange={(e) => {
                  try {
                    const catalog = JSON.parse(e.target.value);
                    if (Array.isArray(catalog)) setForm({ ...form, serviceDetails: { ...form.serviceDetails, catalog } });
                  } catch {}
                }}
                className="min-h-56 w-full rounded-xl border border-accent/30 bg-black/20 p-3 font-mono text-xs leading-6"
              />
              <p className="mt-2 text-xs text-gray-500">يمكنك تعديل الاسم، الوصف، السعر، الصورة، الألوان، المقاسات وخيار النقش لكل منتج.</p>
            </div>
          )}
          <div className="rounded-xl border border-white/10 p-4 md:col-span-2">
            <label className="mb-3 block font-bold">رمز QR الخاص بحساب Sham Cash</label>
            <p className="mb-4 text-sm text-gray-400">سيظهر هذا الرمز للعميل بعد قبولك للحجز وتحديد السعر. أنت وحدك تتحقق من رمز الحوالة.</p>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleQrUpload(e.target.files?.[0])} className="block w-full text-sm text-gray-300" />
            {paymentQrImage && (
              <div className="mt-4 flex items-center gap-4">
                <img src={paymentQrImage} alt="Sham Cash QR" className="h-32 w-32 rounded-lg bg-white object-contain p-2" />
                <button type="button" onClick={() => setPaymentQrImage('')} className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-300">إزالة الرمز</button>
              </div>
            )}
          </div>
          <button className="flex items-center justify-center gap-2 rounded-xl bg-gradient-gold py-3 font-bold text-secondary"><Save size={18} /> حفظ بيانات المشروع</button>
          {message && <p className="text-green-300">{message}</p>}
        </form>
      </section>
    )}
  </ProviderShell>;
}
