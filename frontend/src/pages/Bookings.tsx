import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuthStore } from '../store/authStore';
import bookingService, { BookingRecord } from '../services/bookings';
import { travelAssistantService, ServiceRequest } from '../services/travelAssistant';
import { motion } from 'framer-motion';
import { Calendar, AlertCircle, CalendarClock, Users, Trash2 } from 'lucide-react';

export default function Bookings() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [transferCodes, setTransferCodes] = useState<Record<string, string>>({});
  const [paymentSubmitting, setPaymentSubmitting] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed'>('all');
  const detailLabel: Record<string, string> = {
    vehicleType: 'نوع المركبة', pickupLocation: 'نقطة الانطلاق', dropoffLocation: 'الوجهة',
    route: 'مسار الرحلة', rentalDays: 'مدة الإيجار', deliveryLocation: 'مكان التسليم',
    pickupAddress: 'مكان الاستلام', deliveryAddress: 'مكان التسليم', luggageCount: 'عدد الحقائب',
    language: 'اللغة', hours: 'عدد الساعات', guests: 'عدد الأشخاص',
  };
  const serviceStatusLabel: Record<string, string> = { requested: 'طلب جديد', accepted: 'تم القبول', driver_assigned: 'تم تعيين السائق', picked_up: 'تم الاستلام', in_transit: 'قيد التوصيل', delivered: 'تم التسليم', approved: 'تمت الموافقة', active: 'قيد الاستخدام', returned: 'تمت الإعادة', completed: 'مكتمل', cancelled: 'ملغى' };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    fetchBookings();
  }, [user, navigate]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const [data, requests] = await Promise.all([
        bookingService.list(),
        travelAssistantService.getServiceRequests(),
      ]);
      setBookings(data);
      setServiceRequests(requests);
      setInfo(searchParams.get('booking_request') === 'sent' ? 'تم إرسال طلب الحجز؛ انتظر مراجعة مقدم الخدمة والسعر النهائي.' : '');
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل في جلب الحجوزات');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (bookingId: string) => {
    if (!window.confirm('هل أنت متأكد من إلغاء هذا الحجز؟')) return;

    try {
      const cancelled = await bookingService.cancel(bookingId);
      setBookings(bookings.map(b => b.id === bookingId ? cancelled : b));
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل إلغاء الحجز');
    }
  };

  const handleTransferSubmit = async (bookingId: string) => {
    setError('');
    setPaymentSubmitting(bookingId);
    try {
      const updated = await bookingService.submitShamCashTransfer(bookingId, transferCodes[bookingId] || '');
      setBookings((current) => current.map((booking) => booking.id === bookingId ? updated : booking));
      setTransferCodes((current) => ({ ...current, [bookingId]: '' }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'تعذر إرسال رمز الحوالة');
    } finally {
      setPaymentSubmitting(null);
    }
  };

  const handleStripePayment = async (bookingId: string) => {
    setError('');
    setPaymentSubmitting(bookingId);
    try {
      const session = await bookingService.createStripeSession(bookingId);
      if (session.url) {
        window.location.assign(session.url);
        return;
      }
      setError('تعذر فتح صفحة الدفع الآمن');
    } catch (err: any) {
      setError(err.response?.data?.message || 'تعذر إنشاء جلسة الدفع الآمن');
    } finally {
      setPaymentSubmitting(null);
    }
  };

  const handleCancelServiceRequest = async (requestId: string) => {
    if (!window.confirm('هل أنت متأكد من إلغاء هذا الطلب؟')) return;
    try {
      const cancelled = await travelAssistantService.cancelServiceRequest(requestId);
      setServiceRequests(serviceRequests.map((request) => request.id === requestId ? cancelled : request));
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل إلغاء الطلب');
    }
  };

  const handleShoppingQuoteResponse = async (requestId: string, accepted: boolean) => {
    try {
      const updated = await travelAssistantService.respondToShoppingQuote(requestId, accepted);
      setServiceRequests((current) => current.map((request) => request.id === requestId ? updated : request));
      setInfo(accepted ? 'وافقت على السعر، وأُرسل التأكيد إلى المتجر.' : 'تم رفض عرض السعر وإلغاء الطلب.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'تعذرت معالجة عرض السعر.');
    }
  };

  const filteredBookings = filter === 'all' 
    ? bookings 
    : bookings.filter(b => b.status === filter);

  const serviceTypeLabel: Record<string, string> = {
    shopping: 'طلب تسوق',
    transport: 'طلب نقل',
    luggage: 'طلب أمتعة',
  };
  const requestStatusLabel: Record<string, string> = {
    pending: 'قيد الانتظار',
    quoted: 'بانتظار موافقتك على السعر',
    confirmed: 'مؤكد',
    completed: 'مكتمل',
    cancelled: 'ملغى',
  };
  const requestMatchesFilter = (request: ServiceRequest) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return request.status === 'pending' || request.status === 'quoted';
    if (filter === 'confirmed') return request.status === 'confirmed';
    return request.status === 'completed';
  };
  const filteredServiceRequests = serviceRequests.filter(requestMatchesFilter);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'قيد الانتظار' },
      confirmed: { bg: 'bg-green-500/20', text: 'text-green-400', label: 'مؤكد' },
      completed: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'مكتمل' },
      cancelled: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'ملغي' },
    };
    const style = statusMap[status] || statusMap['pending'];
    return <span className={`px-4 py-1.5 rounded-full border border-glassBorder text-sm font-bold tracking-wide ${style.bg} ${style.text}`}>{style.label}</span>;
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background font-outfit">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 md:pt-32 pb-12 md:pb-16 font-cairo">
        <div className="flex items-center gap-4 mb-10">
           <div className="p-3 bg-surface border border-glassBorder rounded-xl shadow-[0_0_15px_rgba(212,175,55,0.15)]">
             <Calendar className="w-8 h-8 text-accent" />
           </div>
           <div>
             <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">حجوزاتي</h1>
             <p className="mt-2 text-sm md:text-base font-light text-gray-400">تابع حالة حجوزاتك ونظّم مواعيد زياراتك بسهولة.</p>
           </div>
        </div>

        {error && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 backdrop-blur-md">
            <AlertCircle className="text-red-500 w-6 h-6 shrink-0" />
            <p className="text-red-400 font-medium">{error}</p>
          </motion.div>
        )}
        {info && <p role="status" className="mb-8 rounded-xl border border-accent/30 bg-accent/10 p-4 text-accent">{info}</p>}

        {/* Filter Buttons */}
        <motion.div 
           initial={{ opacity: 0, y: -10 }} 
           animate={{ opacity: 1, y: 0 }}
           className="mb-10 flex flex-wrap gap-3"
        >
          {(['all', 'pending', 'confirmed', 'completed'] as const).map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-6 py-2.5 rounded-full font-bold transition-all border ${
                filter === status
                  ? 'bg-gradient-gold text-secondary shadow-[0_0_15px_rgba(212,175,55,0.3)] border-transparent'
                  : 'bg-white/5 border-glassBorder text-gray-400 hover:text-white hover:border-gray-500'
              }`}
            >
              {status === 'all' ? 'الكل' : status === 'pending' ? 'قيد الانتظار' : status === 'confirmed' ? 'مؤكد' : 'مكتمل'}
            </button>
          ))}
        </motion.div>

        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin w-10 h-10 border-4 border-accent border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-gray-400 font-light tracking-widest">جاري تحميل الحجوزات...</p>
          </div>
        ) : filteredBookings.length === 0 && filteredServiceRequests.length === 0 ? (
          <motion.div 
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             className="glass-panel rounded-2xl p-16 text-center border border-glassBorder"
          >
            <Calendar className="w-20 h-20 text-gray-600 mx-auto mb-6 opacity-50" />
            <p className="text-3xl text-gray-400 mb-6 font-bold">لا توجد حجوزات</p>
            <p className="text-gray-500 font-light mb-8 max-w-md mx-auto">لم تقم بإجراء أي حجوزات بعد. استكشف أجمل المعالم في دمشق واصنع ذكريات لا تُنسى.</p>
            <button
              onClick={() => navigate('/places')}
              className="px-8 py-4 bg-gradient-gold text-secondary font-bold rounded-xl hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] transition-all"
            >
              استكشف الأماكن
            </button>
          </motion.div>
        ) : (
          <div className="grid gap-6">
            {filteredServiceRequests.map((request) => (
              <motion.div
                key={`service-${request.id}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl border border-accent/20 p-8"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-glassBorder pb-6 md:flex-row md:items-center">
                  <div>
                    <h3 className="text-2xl font-bold text-white">{serviceTypeLabel[request.requestType]}</h3>
                    <p className="mt-2 text-sm text-gray-400">طلب محفوظ ضمن رحلتك</p>
                  </div>
                  <span className="rounded-full bg-accent/10 px-4 py-1.5 text-sm font-bold text-accent">
                    {requestStatusLabel[request.status] || request.status}
                  </span>
                </div>
                {request.requestType === 'shopping' ? (
                  <div className="mt-5 space-y-3">
                    {typeof request.details.shopName === 'string' && (
                      <p className="font-bold text-accent">{request.details.shopName}</p>
                    )}
                    {Array.isArray(request.details.items) && request.details.items.map((rawItem, index) => {
                      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) return null;
                      const item = rawItem as Record<string, unknown>;
                      const customizations = item.customizations && typeof item.customizations === 'object' && !Array.isArray(item.customizations)
                        ? item.customizations as Record<string, unknown>
                        : {};
                      return (
                        <div key={`${String(item.productId)}-${index}`} className="rounded-xl border border-glassBorder bg-white/5 p-4">
                          <p className="font-bold text-white">{String(item.productName || 'منتج')} × {String(item.quantity || 1)}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {Object.entries(customizations).map(([key, value]) => (
                              <span key={key} className="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs text-accent">
                                {key === 'finish' ? 'التشطيب' : key === 'size' ? 'المقاس' : 'النقش'}: {String(value)}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {typeof request.details.deliveryLocation === 'string' && (
                      <p className="text-sm text-gray-300">نقطة التوصيل: {request.details.deliveryLocation}</p>
                    )}
                    {typeof request.details.deliveryInstructions === 'string' && request.details.deliveryInstructions && (
                      <p className="text-sm text-gray-400">تعليمات التوصيل: {request.details.deliveryInstructions}</p>
                    )}
                    {typeof request.details.quotedTotal === 'number' && (
                      <p className="text-lg font-bold text-accent">السعر الإجمالي: {request.details.quotedTotal.toLocaleString('ar-SY')} ل.س</p>
                    )}
                    {typeof request.details.providerMessage === 'string' && request.details.providerMessage && (
                      <p className="rounded-xl border border-accent/20 bg-accent/5 p-3 text-sm text-gray-300">رسالة المتجر: {request.details.providerMessage}</p>
                    )}
                  </div>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {Object.entries(request.details).map(([key, value]) => (
                      <span key={key} className="rounded-lg border border-glassBorder bg-white/5 px-3 py-2 text-sm text-gray-300">
                        {detailLabel[key] || key}: {String(value)}
                      </span>
                    ))}
                  </div>
                )}
                <p className="mt-5 text-sm text-gray-500">
                  تاريخ الطلب: {new Date(request.createdAt).toLocaleDateString('ar-SA')}
                </p>
                {request.status === 'quoted' && request.requestType === 'shopping' && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      onClick={() => handleShoppingQuoteResponse(request.id, true)}
                      className="rounded-lg bg-green-500/15 px-5 py-2.5 font-bold text-green-300"
                    >
                      أوافق على السعر
                    </button>
                    <button
                      onClick={() => handleShoppingQuoteResponse(request.id, false)}
                      className="rounded-lg border border-red-500/30 bg-red-500/10 px-5 py-2.5 font-bold text-red-300"
                    >
                      أرفض العرض
                    </button>
                  </div>
                )}
                {request.status === 'pending' && (
                  <button
                    onClick={() => handleCancelServiceRequest(request.id)}
                    className="mt-5 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-5 py-2.5 font-bold text-red-400 transition-all hover:bg-red-500 hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                    إلغاء الطلب
                  </button>
                )}
              </motion.div>
            ))}
            {filteredBookings.map((booking, i) => (
              <motion.div 
                 key={booking.id} 
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 transition={{ delay: i * 0.1 }}
                 className="glass-panel p-8 rounded-2xl border border-glassBorder relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-bl-full pointer-events-none transition-transform group-hover:scale-110"></div>
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-glassBorder pb-6">
                  <div>
                    <h3 className="text-3xl font-bold text-white mb-3">{booking.placeName}</h3>
                    {getStatusBadge(booking.status)}
                    {booking.serviceStatus && <p className="mt-3 text-sm text-accent">حالة الخدمة: {serviceStatusLabel[booking.serviceStatus] || booking.serviceStatus}</p>}
                  </div>
                  <div className="md:text-right bg-white/5 p-4 rounded-xl border border-glassBorder">
                    <p className="text-sm text-gray-400 font-light mb-1">السعر النهائي</p>
                    <p className="text-2xl font-bold text-accent font-outfit">{booking.totalPrice > 0 ? `${booking.totalPrice.toLocaleString('ar-SA')} ${booking.currency}` : 'بانتظار عرض السعر'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                  <div className="flex items-center gap-4 bg-white/5 p-4 rounded-xl border border-glassBorder">
                    <CalendarClock className="w-8 h-8 text-primary" />
                    <div>
                       <p className="text-xs text-gray-500 mb-1 font-light tracking-wide">تاريخ البداية</p>
                       <p className="text-lg font-bold text-gray-200">
                         {new Date(booking.startDate).toLocaleDateString('ar-SA')}
                       </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 bg-white/5 p-4 rounded-xl border border-glassBorder">
                    <CalendarClock className="w-8 h-8 text-primary" />
                    <div>
                       <p className="text-xs text-gray-500 mb-1 font-light tracking-wide">تاريخ النهاية</p>
                       <p className="text-lg font-bold text-gray-200">
                         {new Date(booking.endDate).toLocaleDateString('ar-SA')}
                       </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 bg-white/5 p-4 rounded-xl border border-glassBorder">
                    <Users className="w-8 h-8 text-primary" />
                    <div>
                       <p className="text-xs text-gray-500 mb-1 font-light tracking-wide">عدد الأشخاص</p>
                       <p className="text-lg font-bold text-gray-200">{booking.guests} ضيف</p>
                    </div>
                  </div>
                </div>

                {booking.serviceDetails && Object.keys(booking.serviceDetails).length > 0 && (
                  <div className="mb-8 rounded-xl border border-accent/20 bg-accent/5 p-5">
                    <p className="mb-3 text-sm font-bold text-accent">تفاصيل الخدمة</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(booking.serviceDetails).map(([key, value]) => (
                        <span key={key} className="rounded-lg border border-accent/20 bg-black/10 px-3 py-2 text-sm text-gray-200">
                          {detailLabel[key] || key}: {String(value)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {booking.status === 'pending' && (
                  <p className="mb-6 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm text-yellow-200">
                    طلبك بانتظار مراجعة مقدم الخدمة وتأكيد التوفر والسعر النهائي. لم يتم تحصيل أي مبلغ.
                  </p>
                )}
                {(booking.providerMessage || booking.cancellationReason) && (
                  <div className={`mb-6 rounded-xl border p-4 text-sm leading-7 ${booking.status === 'cancelled' ? 'border-red-500/20 bg-red-500/5 text-red-200' : 'border-accent/20 bg-accent/5 text-gray-200'}`}>
                    <p className="mb-1 font-bold">{booking.status === 'cancelled' ? 'رسالة إلغاء المزود' : 'رسالة مقدم الخدمة'}</p>
                    <p>{booking.cancellationReason || booking.providerMessage}</p>
                  </div>
                )}
                {booking.status === 'confirmed' && booking.paymentStatus === 'pending' && (
                  <div className="mb-6 rounded-xl border border-accent/20 bg-accent/5 p-5">
                    <button
                      type="button"
                      onClick={() => handleStripePayment(booking.id)}
                      disabled={paymentSubmitting === booking.id}
                      className="mb-4 w-full rounded-xl bg-gradient-gold px-5 py-3 font-bold text-secondary disabled:opacity-50"
                    >
                      {paymentSubmitting === booking.id ? 'جارٍ إنشاء جلسة الدفع...' : 'الدفع الآمن عبر البطاقة'}
                    </button>
                    <h4 className="mb-3 font-bold text-accent">الدفع اليدوي عبر المحافظ المحلية</h4>
                    {(booking.paymentApp || booking.paymentAccount) && (
                      <div className="mb-4 rounded-xl border border-white/10 bg-black/20 p-4 text-sm">
                        {booking.paymentApp && <p className="font-bold text-white">وسيلة الدفع: {booking.paymentApp}</p>}
                        {booking.paymentAccount && <p className="mt-2 text-accent">حساب الدفع: {booking.paymentAccount}</p>}
                        {booking.paymentNote && <p className="mt-2 text-xs text-gray-400">{booking.paymentNote}</p>}
                      </div>
                    )}
                    {booking.paymentQrImage ? (
                      <>
                        <img src={booking.paymentQrImage} alt="رمز الدفع الخاص بمقدم الخدمة" className="mb-4 h-40 w-40 rounded-lg bg-white object-contain p-2" />
                        <p className="mb-4 text-sm text-gray-300">حوّل المبلغ الظاهر إلى مقدم الخدمة، ثم أدخل رمز الحوالة. لن يُعتبر الدفع مؤكداً حتى يتحقق منه مقدم الخدمة.</p>
                        <div className="flex flex-col gap-3 sm:flex-row">
                          <input
                            value={transferCodes[booking.id] || ''}
                            onChange={(e) => setTransferCodes((current) => ({ ...current, [booking.id]: e.target.value }))}
                            placeholder="رمز الحوالة"
                            aria-label="رمز الحوالة"
                            className="min-w-0 flex-1 rounded-xl border border-glassBorder bg-black/20 px-4 py-3"
                          />
                          <button
                            type="button"
                            onClick={() => handleTransferSubmit(booking.id)}
                            disabled={paymentSubmitting === booking.id}
                            className="rounded-xl bg-accent px-5 py-3 font-bold text-secondary disabled:opacity-50"
                          >
                            {paymentSubmitting === booking.id ? 'جارٍ الإرسال...' : 'إرسال للتحقق'}
                          </button>
                        </div>
                      </>
                    ) : <p className="text-sm text-gray-300">قبل الدفع، يجب أن يضيف مقدم الخدمة رمز QR الخاص به. لم يتم تحصيل أي مبلغ.</p>}
                  </div>
                )}
                {booking.paymentStatus === 'submitted' && (
                  <p className="mb-6 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-blue-200">
                    تم إرسال رمز الحوالة لمقدم الخدمة. حالة الدفع معلّقة حتى يتحقق منها.
                  </p>
                )}
                {booking.paymentStatus === 'paid' && (
                  <p className="mb-6 rounded-xl border border-green-500/20 bg-green-500/5 p-4 text-sm text-green-200">
                    تم التحقق من الحوالة وأصبح الحجز مكتملًا.
                  </p>
                )}

                {booking.notes && (
                  <div className="mb-8 p-5 bg-white/5 rounded-xl border border-glassBorder">
                    <p className="text-sm text-gray-400 mb-2 font-light">ملاحظات الحجز:</p>
                    <p className="text-gray-300 font-light">{booking.notes}</p>
                  </div>
                )}

                <div className="flex justify-between items-center text-sm text-gray-500 pt-4 border-t border-glassBorder">
                  <p className="font-light tracking-wide">تاريخ تقديم الطلب: <span className="font-outfit">{new Date(booking.createdAt).toLocaleDateString('ar-SA')}</span></p>
                  {booking.status === 'pending' && (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      className="flex items-center gap-2 px-5 py-2.5 bg-red-500/10 text-red-500 border border-red-500/30 rounded-lg hover:bg-red-500 hover:text-white transition-all font-bold"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>إلغاء الحجز</span>
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
