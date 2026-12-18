import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import AddReview from '../components/AddReview';
import { placeService, Place } from '../services/places';
import { useAuthStore } from '../store/authStore';
import Loading from '../components/Loading';
import { useI18n } from '../services/i18n';
import { BadgeCheck } from 'lucide-react';
import { trackEvent } from '../services/analytics';
import { isBookableCategory } from '../utils/bookingEligibility';

export default function PlaceDetail() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const { t, language } = useI18n();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviews, setReviews] = useState<Array<any>>([]);
  const [gettingDirections, setGettingDirections] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageMessage, setImageMessage] = useState('');
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    if (!id) return;
    trackEvent('place_view', `/places/${id}`, { placeId: id });
    placeService.getPlaceById(id)
      .then(setPlace)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/places/${id}/reviews`)
      .then(r => r.ok ? r.json() : { data: [] })
      .then(data => setReviews(data.data || (Array.isArray(data) ? data : [])))
      .catch(() => setReviews([]));
  }, [id]);

  useEffect(() => {
    if (!user || !place) { setIsFavorite(false); return; }
    placeService.getFavorites()
      .then(favs => {
        const found = (favs || []).some((f: any) => {
          const pid = f.placeId || f.place?._id || f._id;
          return pid === place._id;
        });
        setIsFavorite(Boolean(found));
      })
      .catch(() => {});
  }, [user, place]);

  const buildMapQuery = () => {
    if (!place) return '';
    if (typeof place.latitude === 'number' && typeof place.longitude === 'number')
      return `${place.latitude},${place.longitude}`;
    return encodeURIComponent(place.addressEn || place.addressAr || place.nameAr || '');
  };

  const openDirections = (mode: 'driving' | 'walking' | 'transit') => {
    if (!place) return;
    setGettingDirections(true);
    const dest = typeof place.latitude === 'number'
      ? `${place.latitude},${place.longitude}`
      : encodeURIComponent(place.addressEn || place.addressAr || place.nameAr || '');
    const open = (origin?: string) => {
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=${mode}${origin ? `&origin=${origin}` : ''}`,
        '_blank'
      );
      setGettingDirections(false);
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        p => open(`${p.coords.latitude},${p.coords.longitude}`),
        () => open(),
        { timeout: 5000 }
      );
    } else {
      open();
    }
  };

  if (loading) return <Loading />;
  if (!place) return <div className="text-center py-20 text-white">{t('place_not_found')}</div>;
  const canBook =
    place.bookingEnabled !== false &&
    place.isProviderBusiness === true &&
    isBookableCategory(place.category);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImageMessage('');
    setImageError('');
    if (!file.type.startsWith('image/')) {
      setImageError('اختر ملف صورة صالحاً.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setImageError('حجم الصورة يجب ألا يتجاوز 6 ميغابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string' || !id) return;
      try {
        setUploadingImage(true);
        const response = await placeService.addImage(id, reader.result);
        setImageMessage(response.message || 'تم إرسال الصورة للمراجعة.');
      } catch (error: any) {
        setImageError(error.response?.data?.message || 'تعذر رفع الصورة.');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.onerror = () => setImageError('تعذر قراءة الصورة.');
    reader.readAsDataURL(file);
  };

  const images: string[] = [];
  if (place.featuredImage) images.push(place.featuredImage);
  (place.images || []).forEach(img => {
    if (!images.includes(img.imageUrl)) images.push(img.imageUrl);
  });

  return (
    <div className="min-h-screen bg-background text-white font-cairo overflow-x-hidden">
      <Navbar />

      {/* ─── Cinematic Hero ─────────────────────────────── */}
      <div className="relative h-[70vh] min-h-[500px] overflow-hidden">
        {images[0] ? (
          <img src={images[0]} alt={language === 'ar' ? place.nameAr : place.nameEn} className="w-full h-full object-cover scale-110 animate-slow-zoom" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-surface to-background flex items-center justify-center">
            <span className="text-9xl opacity-20">📍</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-8 md:p-16">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="px-4 py-1.5 bg-accent/20 border border-accent/40 text-accent text-xs font-bold uppercase tracking-widest rounded-full">
                  {place.category}
                </span>
                {place.totalReviews > 10 && (
                  <span className="px-3 py-1.5 bg-green-500/20 border border-green-500/30 text-green-400 text-xs font-bold rounded-full">
                    ✓ موثّق
                  </span>
                )}
              </div>
              <h1 className="text-5xl md:text-7xl font-black mb-2 drop-shadow-2xl">{language === 'ar' ? place.nameAr : place.nameEn}</h1>
              <p className="text-gray-400 text-xl font-light tracking-wide font-outfit">{language === 'ar' ? place.nameEn : place.nameAr}</p>
            </div>
            <div className="flex gap-3 shrink-0">
              {user && (
                <button
                  onClick={async () => {
                    try {
                      if (isFavorite) { await placeService.removeFavorite(place._id); setIsFavorite(false); }
                      else { await placeService.addFavorite(place._id); setIsFavorite(true); }
                    } catch {}
                  }}
                  className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-2xl transition-all ${
                    isFavorite ? 'bg-red-500/20 border-red-500/40' : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {isFavorite ? '❤️' : '🤍'}
                </button>
              )}
              {canBook ? (
                <button
                  onClick={() => window.location.replace(`/book/${place._id}`)}
                  className="px-8 py-4 bg-accent text-secondary font-black rounded-2xl hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all"
                >
                  {t('book_now')}
                </button>
              ) : (
                <span className="rounded-2xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-bold text-gray-300">
                  {isBookableCategory(place.category)
                    ? 'الحجز غير متاح — لا يوجد مزود معتمد مرتبط بهذا المكان'
                    : 'زيارة حرة — لا يحتاج حجزًا'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pb-32">
        {/* ─── Rating & Nav Bar ──────────────────────────── */}
        <div className="glass-panel p-6 border border-white/5 -mt-8 relative z-10 flex flex-wrap items-center justify-between gap-6 mb-12">
          <div className="flex items-center gap-6">
            <div className="text-center">
              {place.totalReviews > 0 && (
                <>
                  <div className="text-5xl font-black text-accent font-outfit">{place.averageRating.toFixed(1)}</div>
                  <div className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">من 5</div>
                </>
              )}
            </div>
            <div>
              <div className="flex gap-1 mb-1">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className={`w-5 h-5 ${i < Math.round(place.averageRating) ? 'text-accent' : 'text-gray-700'}`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              {place.totalReviews > 0 && (
                <p className="text-sm text-gray-400">بناءً على <span className="text-white font-bold">{place.totalReviews}</span> تقييم</p>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            {([['driving', '🚗', 'سيارة'], ['walking', '🚶', 'مشي'], ['transit', '🚌', 'باص']] as const).map(
              ([mode, icon, label]) => (
                <button
                  key={mode}
                  onClick={() => openDirections(mode)}
                  disabled={gettingDirections}
                  className="px-5 py-3 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 hover:border-accent/30 transition-all text-sm font-bold flex items-center gap-2"
                >
                  <span>{icon}</span>
                  <span className="hidden md:inline">{label}</span>
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          {/* ─── Main Column ──────────────────────────────── */}
          <div className="lg:col-span-2 space-y-10">

            {/* Description — Point 3 */}
            <div className="glass-panel p-8 border border-white/5">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <span className="w-1 h-8 bg-accent rounded-full" />{t('about_place')}
              </h2>
              <p className="text-gray-300 leading-relaxed text-lg">{language === 'ar' ? place.descriptionAr : place.descriptionEn || place.descriptionAr || t('no_description')}</p>
              {(place as any).serviceDetails?.primary && (
                <div className="mt-6 rounded-2xl border border-accent/20 bg-accent/5 p-5">
                  <h3 className="mb-2 font-bold text-accent">{language === 'ar' ? 'تفاصيل الخدمة' : 'Service details'}</h3>
                  <p className="text-gray-300">{(place as any).serviceDetails.primary}</p>
                </div>
              )}
              {(place as any).serviceDetails && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    ['price', 'الأسعار'],
                    ['availability', 'التوفر'],
                    ['cancellationPolicy', 'سياسة الإلغاء'],
                    ['terms', 'الشروط'],
                  ].map(([key, label]) => (place as any).serviceDetails[key] ? (
                    <div key={key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                      <p className="text-xs font-bold text-accent">{label}</p>
                      <p className="mt-2 text-sm text-gray-300">{(place as any).serviceDetails[key]}</p>
                    </div>
                  ) : null)}
                </div>
              )}
            </div>

            {/* Photo Gallery — Point 10 */}
            {(images.length > 1 || user) && (
              <div className="glass-panel p-8 border border-white/5">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                  <span className="w-1 h-8 bg-accent rounded-full" />{t('photo_gallery')}
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {images.map((img, i) => (
                    <div key={i} className="aspect-square rounded-2xl overflow-hidden border border-white/5 group">
                      <img src={img} alt={`${language === 'ar' ? place.nameAr : place.nameEn} ${i + 1}`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    </div>
                  ))}
                  {user && (
                    <label className="aspect-square rounded-2xl border border-dashed border-white/20 flex flex-col items-center justify-center gap-2 hover:border-accent/50 hover:bg-accent/5 transition-all cursor-pointer">
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleImageUpload} disabled={uploadingImage} />
                    <span className="text-3xl">📷</span>
                    <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">{uploadingImage ? 'جاري الرفع...' : 'أضف صورة'}</span>
                    </label>
                  )}
                </div>
                {imageMessage && <p className="mt-4 text-sm text-green-300">{imageMessage}</p>}
                {imageError && <p className="mt-4 text-sm text-red-300">{imageError}</p>}
                {user && <p className="mt-2 text-xs text-gray-500">تتم مراجعة صور الزوار قبل ظهورها للجميع.</p>}
              </div>
            )}

            {/* Map */}
            <div className="glass-panel p-8 border border-white/5">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <span className="w-1 h-8 bg-accent rounded-full" />{t('location')}
              </h2>
              <div className="rounded-2xl overflow-hidden border border-white/10">
                <iframe
                  title="place-map"
                  src={`https://www.google.com/maps?q=${buildMapQuery()}&z=15&output=embed`}
                  className="w-full h-72 border-0"
                  loading="lazy"
                />
              </div>
              {(place.addressAr || place.addressEn) && (
                <div className="mt-4 flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5">
                  <span className="text-accent text-xl">📍</span>
                  <p className="text-gray-300">{language === 'ar' ? place.addressAr : place.addressEn}</p>
                </div>
              )}
            </div>

            {/* Reviews — Point 10 */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <span className="w-1 h-8 bg-accent rounded-full" />{t('reviews')}
                </h2>
                {user && (
                  <button
                    onClick={() => setShowReviewForm(v => !v)}
                    className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${
                      showReviewForm
                        ? 'bg-white/10 border border-white/20'
                        : 'bg-accent/20 border border-accent/30 text-accent hover:bg-accent hover:text-secondary'
                    }`}
                  >
                    {showReviewForm ? `✕ ${t('close')}` : `+ ${t('add_review')}`}
                  </button>
                )}
              </div>

              {showReviewForm && user && id && (
                <AddReview
                  placeId={id}
                  onReviewAdded={async () => {
                    setShowReviewForm(false);
                    try {
                      const r = await fetch(`/api/places/${id}/reviews`);
                      if (r.ok) { const d = await r.json(); setReviews(d.data || d || []); }
                      setPlace(await placeService.getPlaceById(id));
                    } catch {}
                  }}
                />
              )}

              {reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((rev: any, i: number) => (
                    <div key={i} className="glass-panel p-6 border border-white/5 hover:border-white/10 transition-all">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-accent/20 rounded-xl flex items-center justify-center text-accent font-bold">
                            {(rev.user?.firstName || 'م')[0]}
                          </div>
                          <div>
                            <p className="font-bold text-sm">{rev.user?.firstName || 'مستخدم'} {rev.user?.lastName || ''}</p>
                            {rev.isVerifiedVisit && <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-green-300"><BadgeCheck size={12} /> زيارة موثقة</span>}
                            <p className="text-xs text-gray-500">{new Date(rev.createdAt || Date.now()).toLocaleDateString('ar-SY')}</p>
                          </div>
                        </div>
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, j) => (
                            <svg key={j} className={`w-4 h-4 ${j < rev.rating ? 'text-accent' : 'text-gray-700'}`} fill="currentColor" viewBox="0 0 20 20">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          ))}
                        </div>
                      </div>
                      {rev.commentAr && <p className="text-gray-300 leading-relaxed">{rev.commentAr}</p>}
                      {rev.commentEn && <p className="text-gray-500 text-sm mt-2 italic font-outfit">{rev.commentEn}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass-panel p-12 border border-white/5 text-center">
                  <div className="text-6xl mb-4 opacity-30">💬</div>
                  <p className="text-gray-500">{t('first_review')}</p>
                </div>
              )}
            </div>
          </div>

          {/* ─── Sidebar ──────────────────────────────────── */}
          <div>
            <div className="glass-panel p-6 border border-white/5 sticky top-28 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2 mb-2">
                <span className="w-1 h-6 bg-accent rounded-full" />{t('quick_info')}
              </h3>

              {place.entryFee !== undefined && (
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3"><span className="text-xl">🎟️</span><span className="text-gray-400 text-sm">{t('entry_fee')}</span></div>
                  <span className="font-bold text-accent font-outfit">{place.entryFee === 0 ? t('free') : `${place.entryFee} ${t('syp')}`}</span>
                </div>
              )}
              {place.contactPhone && (
                <a href={`tel:${place.contactPhone}`} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-accent/30 transition-all group">
                  <div className="flex items-center gap-3"><span className="text-xl">📞</span><span className="text-gray-400 text-sm">هاتف</span></div>
                  <span className="font-bold text-sm font-outfit group-hover:text-accent transition-colors">{place.contactPhone}</span>
                </a>
              )}
              {place.contactEmail && (
                <a href={`mailto:${place.contactEmail}`} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-accent/30 transition-all group">
                  <div className="flex items-center gap-3"><span className="text-xl">✉️</span><span className="text-gray-400 text-sm">بريد</span></div>
                  <span className="font-bold text-xs font-outfit group-hover:text-accent transition-colors truncate max-w-[140px]">{place.contactEmail}</span>
                </a>
              )}
              {place.website && (
                <a href={place.website} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-accent/30 transition-all group">
                  <div className="flex items-center gap-3"><span className="text-xl">🌐</span><span className="text-gray-400 text-sm">موقع</span></div>
                  <span className="text-xs text-accent font-bold font-outfit">زيارة ←</span>
                </a>
              )}
              {place.dataSourceUrl && (
                <a href={place.dataSourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-4 bg-green-500/5 rounded-xl border border-green-500/20 hover:border-green-500/40 transition-all">
                  <div className="flex items-center gap-3"><span className="text-xl">✓</span><span className="text-gray-400 text-sm">مصدر موثق</span></div>
                  <span className="text-xs text-green-300 font-bold font-outfit">{place.dataSource || 'عرض المصدر'} ←</span>
                </a>
              )}

              <button
                onClick={() => {
                  if (navigator.share) navigator.share({ title: place.nameAr, url: location.href });
                  else { navigator.clipboard.writeText(location.href); }
                }}
                className="w-full py-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all font-bold text-sm flex items-center justify-center gap-2"
              >
                🔗 <span>مشاركة المكان</span>
              </button>

              {canBook ? (
                <button
                  onClick={() => window.location.replace(`/book/${place._id}`)}
                  className="w-full py-5 bg-accent text-secondary font-black rounded-xl hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all text-lg"
                >
                  احجز الآن ←
                </button>
              ) : (
                <div className="w-full rounded-xl border border-white/10 bg-white/5 py-5 text-center text-sm font-bold text-gray-300">
                  زيارة حرة — لا يحتاج حجزًا
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
