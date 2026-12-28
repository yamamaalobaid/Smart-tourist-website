import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Reorder } from 'framer-motion';
import {
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Link2,
  MapPin,
  MessageCircle,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import Navbar from './Navbar';
import { useAuthStore } from '../store/authStore';
import { itinerariesService } from '../services/itineraries';
import { placeService, Place } from '../services/places';

type PlannerItem = {
  id: string;
  placeId: string;
  startTime: string;
  endTime: string;
  transportMode: string;
  notes: string;
};

type PlannerDay = {
  dayNumber: number;
  date: string;
  items: PlannerItem[];
};

const getDateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const normalizeDateInput = (value: string) => {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : getDateInputValue(parsed);
};

const createDaysForRange = (startDate: string, endDate: string, currentDays: PlannerDay[]): PlannerDay[] => {
  if (!startDate || !endDate || endDate < startDate) return [];
  const existingDays = new Map(currentDays.map((day) => [day.date, day]));
  const days: PlannerDay[] = [];
  const cursor = new Date(`${startDate}T00:00:00`);
  const lastDate = new Date(`${endDate}T00:00:00`);

  while (cursor <= lastDate) {
    const date = getDateInputValue(cursor);
    const existing = existingDays.get(date);
    days.push({
      dayNumber: days.length + 1,
      date,
      items: existing?.items || [],
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
};

const toTimeInputValue = (time?: string) => {
  if (!time) return '';
  const twelveHourTime = time.match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i);
  if (!twelveHourTime) return /^\d{2}:\d{2}$/.test(time) ? time : '';
  let hour = Number(twelveHourTime[1]) % 12;
  if (twelveHourTime[3].toUpperCase() === 'PM') hour += 12;
  return `${String(hour).padStart(2, '0')}:${twelveHourTime[2]}`;
};

const addMinutes = (time: string, minutes: number) => {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = Math.min(hours * 60 + mins + minutes, 23 * 60 + 59);
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
};

const newItemId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const normalizePlannerItem = (item: any): PlannerItem => ({
  id: String(item.id || item._id || newItemId()),
  placeId: String(item.placeId?._id || item.placeId || ''),
  startTime: toTimeInputValue(item.startTime || item.time) || '09:00',
  endTime: toTimeInputValue(item.endTime) || '10:00',
  transportMode: item.transportMode || 'walk',
  notes: item.notes || '',
});

export default function ItineraryPlanner() {
  const { id: itineraryId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const storageKey = `trip-planner-draft-${user?.id || 'guest'}`;
  const [titleAr, setTitleAr] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [startDate, setStartDate] = useState(() => getDateInputValue(new Date()));
  const [endDate, setEndDate] = useState(() => getDateInputValue(new Date()));
  const [isPublic, setIsPublic] = useState(false);
  const [days, setDays] = useState<PlannerDay[]>([]);
  const [activeDay, setActiveDay] = useState(1);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(Boolean(itineraryId));
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedDay = days.find((day) => day.dayNumber === activeDay) || days[0];
  const selectedItems = selectedDay?.items || [];
  const placesById = useMemo(() => new Map(places.map((place) => [String(place.id || place._id), place])), [places]);

  useEffect(() => {
    let active = true;
    placeService.getPlaces({ limit: 100 })
      .then((results) => {
        if (active) setPlaces(results);
      })
      .catch(() => {
        if (active) setError('تعذر تحميل قائمة الأماكن. تحقق من اتصالك ثم أعد تحميل الصفحة.');
      })
      .finally(() => {
        if (active) setLoadingPlaces(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setHydrated(false);
    setError('');

    if (!itineraryId) {
      try {
        const savedDraft = localStorage.getItem(storageKey);
        if (savedDraft) {
          const draft = JSON.parse(savedDraft);
          if (typeof draft.titleAr === 'string') setTitleAr(draft.titleAr);
          if (typeof draft.descriptionAr === 'string') setDescriptionAr(draft.descriptionAr);
          if (typeof draft.startDate === 'string') setStartDate(draft.startDate);
          if (typeof draft.endDate === 'string') setEndDate(draft.endDate);
          setIsPublic(draft.isPublic === true);
          if (Array.isArray(draft.days)) {
            const draftDays = draft.days.map((day: any, index: number) => ({
              dayNumber: index + 1,
              date: normalizeDateInput(day.date),
              items: Array.isArray(day.items) ? day.items.map(normalizePlannerItem) : [],
            }));
            setDays(draftDays);
            setActiveDay(draftDays[0]?.dayNumber || 1);
          } else {
            setDays(createDaysForRange(draft.startDate, draft.endDate, []));
          }
        } else {
          setDays(createDaysForRange(startDate, endDate, []));
        }
      } catch {
        setError('تعذر استعادة المسودة المحفوظة في هذا المتصفح.');
        setDays(createDaysForRange(startDate, endDate, []));
      } finally {
        setLoading(false);
        setHydrated(true);
      }
      return () => { active = false; };
    }

    if (!user) {
      navigate('/login', { replace: true });
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    itinerariesService.getItinerary(itineraryId)
      .then((itinerary) => {
        if (!active) return;
        if (itinerary.userId !== String(user.id)) {
          setError('هذه الخطة ليست ضمن حسابك، لذلك لا يمكن تعديلها.');
          return;
        }
        setTitleAr(itinerary.titleAr || '');
        setDescriptionAr(itinerary.descriptionAr || '');
        setStartDate(normalizeDateInput(itinerary.startDate));
        setEndDate(normalizeDateInput(itinerary.endDate));
        setIsPublic(itinerary.isPublic);
        const savedDays = (itinerary.days || []).map((day, index) => ({
          dayNumber: index + 1,
          date: normalizeDateInput(day.date),
          items: (day.items || []).map(normalizePlannerItem),
        }));
        const loadedDays = savedDays.length
          ? savedDays
          : createDaysForRange(normalizeDateInput(itinerary.startDate), normalizeDateInput(itinerary.endDate), []);
        setDays(loadedDays);
        setActiveDay(loadedDays[0]?.dayNumber || 1);
      })
      .catch((requestError: any) => {
        if (active) setError(requestError.response?.data?.message || 'تعذر تحميل خطة الرحلة.');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setHydrated(true);
        }
      });

    return () => { active = false; };
  }, [itineraryId, navigate, storageKey, user]);

  useEffect(() => {
    if (!hydrated || itineraryId) return;
    localStorage.setItem(storageKey, JSON.stringify({
      titleAr,
      descriptionAr,
      startDate,
      endDate,
      isPublic,
      days,
    }));
  }, [days, descriptionAr, endDate, hydrated, isPublic, itineraryId, startDate, storageKey, titleAr]);

  useEffect(() => {
    if (days.length && !days.some((day) => day.dayNumber === activeDay)) {
      setActiveDay(days[0].dayNumber);
    }
  }, [activeDay, days]);

  const updateDateRange = (nextStartDate: string, nextEndDate: string) => {
    setStartDate(nextStartDate);
    setEndDate(nextEndDate);
    if (nextStartDate && nextEndDate && nextEndDate >= nextStartDate) {
      setDays((currentDays) => createDaysForRange(nextStartDate, nextEndDate, currentDays));
    }
  };

  const updateActiveItems = (update: (current: PlannerItem[]) => PlannerItem[]) => {
    const activeDayNumber = selectedDay?.dayNumber;
    if (!activeDayNumber) return;
    setDays((currentDays) => currentDays.map((day) =>
      day.dayNumber === activeDayNumber ? { ...day, items: update(day.items) } : day,
    ));
  };

  const addStop = () => {
    if (!places.length || !selectedDay) {
      setError('لا توجد أماكن متاحة لإضافتها إلى الخطة.');
      return;
    }
    const lastItem = selectedItems[selectedItems.length - 1];
    const startTime = lastItem ? lastItem.endTime : '09:00';
    const endTime = addMinutes(startTime, 60);
    if (endTime <= startTime) {
      setError('لا توجد مساحة زمنية كافية لإضافة محطة أخرى لهذا اليوم.');
      return;
    }
    const place = places[0];
    updateActiveItems((current) => [...current, {
      id: newItemId(),
      placeId: String(place.id || place._id),
      startTime,
      endTime,
      transportMode: 'walk',
      notes: '',
    }]);
    setError('');
  };

  const applyTemplate = (template: 'landmarks' | 'markets') => {
    const names = template === 'landmarks'
      ? ['الجامع الأموي', 'قصر العظم', 'سوق الحميدية']
      : ['سوق الحميدية', 'البيمارستان النوري', 'خان أسعد باشا'];
    const times = ['09:00', '11:00', '14:00'];
    const templateItems = names.map((name, index): PlannerItem | null => {
      const place = places.find((item) => item.nameAr.includes(name))
        || places.find((item) => item.nameEn.toLowerCase().includes(name.toLowerCase()));
      return place ? {
        id: newItemId(),
        placeId: String(place.id || place._id),
        startTime: times[index],
        endTime: addMinutes(times[index], 60),
        transportMode: 'walk',
        notes: '',
      } : null;
    }).filter((item): item is PlannerItem => item !== null);
    if (!templateItems.length) {
      setError('تعذر العثور على أماكن هذا النموذج ضمن القائمة الحالية.');
      return;
    }
    updateActiveItems(() => templateItems);
    setError('');
  };

  const saveItinerary = async () => {
    setError('');
    setNotice('');
    if (!user) {
      setError('سجّل الدخول لحفظ الخطة في حسابك.');
      return;
    }
    if (!titleAr.trim()) {
      setError('اكتب عنواناً لخطة الرحلة.');
      return;
    }
    if (!startDate || !endDate || endDate < startDate || !days.length) {
      setError('تحقق من تاريخي بداية الرحلة ونهايتها.');
      return;
    }
    if (days.some((day) => day.items.some((item) =>
      !item.placeId || !item.startTime || !item.endTime || item.endTime <= item.startTime,
    ))) {
      setError('تحقق من اختيار مكان ومن أن وقت النهاية يأتي بعد وقت البداية لكل محطة.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        titleAr: titleAr.trim(),
        descriptionAr,
        startDate,
        endDate,
        isPublic,
        days: days.map((day) => ({
          dayNumber: day.dayNumber,
          date: day.date,
          items: day.items.map((item, orderIndex) => ({
            placeId: item.placeId,
            startTime: item.startTime,
            endTime: item.endTime,
            transportMode: item.transportMode,
            notes: item.notes,
            orderIndex,
          })),
        })),
      };

      const itinerary = itineraryId
        ? await itinerariesService.updateItinerary(itineraryId, payload)
        : await itinerariesService.createItinerary(payload);
      setNotice('تم حفظ خطة الرحلة وجميع أوقاتها ومحطاتها.');
      if (!itineraryId) navigate(`/itineraries/edit/${itinerary.id}`, { replace: true });
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر حفظ الخطة. حاول مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  const getShareUrl = async () => {
    if (!itineraryId) {
      throw new Error('احفظ الخطة أولاً قبل مشاركتها.');
    }
    const shared = await itinerariesService.shareItinerary(itineraryId);
    setIsPublic(true);
    return shared.shareUrl || `${window.location.origin}/itineraries/shared/${itineraryId}`;
  };

  const copyShareLink = async () => {
    setSharing(true);
    setError('');
    setNotice('');
    try {
      const shareUrl = await getShareUrl();
      try {
        await navigator.clipboard.writeText(shareUrl);
        setNotice('تم تفعيل مشاركة الخطة ونسخ الرابط.');
      } catch {
        setError('تم تفعيل الرابط، لكن المتصفح لم يسمح بنسخه. تحقق من صلاحية الحافظة وحاول مجدداً.');
      }
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر إنشاء رابط مشاركة الخطة.');
    } finally {
      setSharing(false);
    }
  };

  const shareViaWhatsapp = async () => {
    if (!itineraryId) {
      setError('احفظ الخطة أولاً قبل مشاركتها.');
      return;
    }
    const whatsappWindow = window.open('about:blank', '_blank');
    if (whatsappWindow) whatsappWindow.opener = null;
    setSharing(true);
    setError('');
    setNotice('');
    try {
      const shareUrl = await getShareUrl();
      const message = `خطة رحلتي إلى دمشق: ${titleAr || 'رحلة إلى دمشق'}\n${shareUrl}`;
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      if (whatsappWindow) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        try {
          await navigator.clipboard.writeText(shareUrl);
          setNotice('المتصفح منع فتح واتساب، لذلك نسخت رابط الخطة لتتمكن من إرساله.');
        } catch {
          setError('المتصفح منع فتح واتساب ونسخ الرابط. استخدم زر نسخ الرابط بعد السماح للحافظة.');
        }
      }
    } catch (requestError: any) {
      whatsappWindow?.close();
      setError(requestError.response?.data?.message || 'تعذر إنشاء رابط مشاركة الخطة.');
    } finally {
      setSharing(false);
    }
  };

  if (loading) {
    return (
      <div className="itinerary-planner-page min-h-screen bg-background text-white">
        <Navbar />
        <p className="pt-40 text-center text-gray-400">جاري تحميل خطة الرحلة...</p>
      </div>
    );
  }

  return (
    <div className="itinerary-planner-page min-h-screen bg-background font-cairo text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 md:pt-32">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="section-kicker"><CalendarDays size={15} />مخطط الرحلات</div>
            <h1 className="page-header-title mb-3">{itineraryId ? 'تعديل خطة الرحلة' : 'خطط رحلتك إلى دمشق'}</h1>
            <p className="page-header-subtitle mt-0">حدد التواريخ، اختر الأماكن، واضبط وقت كل محطة ثم احفظ الخطة في حسابك.</p>
          </div>
          <Link to="/itineraries/saved" className="rounded-xl border border-glassBorder px-4 py-3 text-sm font-bold text-gray-200 hover:border-accent">
            خططي المحفوظة
          </Link>
        </header>

        {error && <div role="alert" className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</div>}
        {notice && <div role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-200"><Check size={17} />{notice}</div>}

        <section className="glass-panel mb-6 grid gap-5 p-6 md:grid-cols-2">
          <label className="text-sm font-bold text-gray-300">
            اسم الرحلة
            <input value={titleAr} onChange={(event) => setTitleAr(event.target.value)} maxLength={120} required className="mt-2 w-full rounded-xl border border-glassBorder bg-black/20 px-4 py-3 text-white outline-none focus:border-accent" placeholder="مثال: جولة دمشق القديمة" />
          </label>
          <label className="text-sm font-bold text-gray-300">
            وصف مختصر
            <input value={descriptionAr} onChange={(event) => setDescriptionAr(event.target.value)} maxLength={500} className="mt-2 w-full rounded-xl border border-glassBorder bg-black/20 px-4 py-3 text-white outline-none focus:border-accent" placeholder="أضف ملاحظات عن الرحلة" />
          </label>
          <label className="text-sm font-bold text-gray-300">
            من تاريخ
            <input type="date" value={startDate} onChange={(event) => {
              const nextStart = event.target.value;
              updateDateRange(nextStart, endDate < nextStart ? nextStart : endDate);
            }} className="mt-2 w-full rounded-xl border border-glassBorder bg-black/20 px-4 py-3 text-white outline-none focus:border-accent" />
          </label>
          <label className="text-sm font-bold text-gray-300">
            إلى تاريخ
            <input type="date" min={startDate} value={endDate} onChange={(event) => updateDateRange(startDate, event.target.value)} className="mt-2 w-full rounded-xl border border-glassBorder bg-black/20 px-4 py-3 text-white outline-none focus:border-accent" />
          </label>
          <label className="flex items-center gap-3 text-sm text-gray-300 md:col-span-2">
            <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} className="h-4 w-4 accent-yellow-500" />
            اجعل الخطة عامة بعد حفظها
          </label>
        </section>

        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="glass-panel h-fit p-5">
            <h2 className="mb-4 text-lg font-bold text-accent">أيام الرحلة</h2>
            <div className="space-y-2">
              {days.map((day) => (
                <button key={day.date} type="button" onClick={() => setActiveDay(day.dayNumber)} className={`w-full rounded-xl border p-3 text-right transition ${activeDay === day.dayNumber ? 'itinerary-day-active border-accent bg-accent/15 text-accent' : 'border-glassBorder text-gray-300 hover:border-accent/50'}`}>
                  <span className="block font-bold">اليوم {day.dayNumber}</span>
                  <span className="mt-1 block text-xs">{new Date(`${day.date}T12:00:00`).toLocaleDateString('ar-SY', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                  <span className="mt-1 block text-xs">{day.items.length} محطة</span>
                </button>
              ))}
              {!days.length && <p className="text-sm text-gray-500">اختر فترة صالحة للرحلة لعرض الأيام.</p>}
            </div>
            <div className="mt-6 border-t border-glassBorder pt-5">
              <h3 className="mb-3 text-sm font-bold text-gray-300">نماذج جاهزة</h3>
              <div className="grid gap-2">
                <button type="button" onClick={() => applyTemplate('landmarks')} disabled={loadingPlaces} className="rounded-lg border border-glassBorder bg-white/5 p-3 text-right text-xs text-gray-300 hover:border-accent disabled:opacity-50">معالم دمشق القديمة</button>
                <button type="button" onClick={() => applyTemplate('markets')} disabled={loadingPlaces} className="rounded-lg border border-glassBorder bg-white/5 p-3 text-right text-xs text-gray-300 hover:border-accent disabled:opacity-50">جولة الأسواق</button>
              </div>
            </div>
          </aside>

          <section className="glass-panel p-5 md:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">{selectedDay ? `اليوم ${selectedDay.dayNumber}` : 'جدول الرحلة'}</h2>
                {selectedDay && <p className="mt-1 text-sm text-gray-400">{new Date(`${selectedDay.date}T12:00:00`).toLocaleDateString('ar-SY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>}
              </div>
              <button type="button" onClick={addStop} disabled={loadingPlaces || !places.length || !selectedDay} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                <Plus size={17} />إضافة محطة
              </button>
            </div>

            {loadingPlaces && <p className="mb-4 text-sm text-gray-400">جاري تحميل الأماكن...</p>}
            {!loadingPlaces && places.length === 0 && <p className="mb-4 text-sm text-amber-200">لا توجد أماكن متاحة حالياً لإضافتها إلى الخطة.</p>}

            {selectedDay && selectedItems.length > 0 ? (
              <Reorder.Group axis="y" values={selectedItems} onReorder={(reordered) => updateActiveItems(() => reordered)} className="space-y-4">
                {selectedItems.map((item, index) => {
                  const selectedPlace = placesById.get(item.placeId);
                  return (
                    <Reorder.Item key={item.id} value={item} className="cursor-grab rounded-2xl border border-glassBorder bg-white/[0.035] p-4 active:cursor-grabbing md:p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <span className="text-sm font-bold text-accent">المحطة {index + 1}</span>
                        <button type="button" onClick={() => updateActiveItems((current) => current.filter((entry) => entry.id !== item.id))} className="rounded-lg p-2 text-red-300 hover:bg-red-500/10" aria-label="حذف المحطة"><Trash2 size={17} /></button>
                      </div>
                      <label className="block text-xs font-bold text-gray-400">
                        المكان
                        <select value={item.placeId} onChange={(event) => updateActiveItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, placeId: event.target.value } : entry))} className="mt-2 w-full rounded-lg border border-glassBorder bg-slate-900 px-3 py-3 text-white outline-none focus:border-accent">
                          {places.map((place) => <option key={place.id || place._id} value={place.id || place._id}>{place.nameAr} — {place.category}</option>)}
                        </select>
                      </label>
                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        <label className="text-xs font-bold text-gray-400">
                          وقت البداية
                          <span className="relative mt-2 block">
                            <Clock3 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent" />
                            <input type="time" value={item.startTime} onChange={(event) => updateActiveItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, startTime: event.target.value } : entry))} className="w-full rounded-lg border border-glassBorder bg-slate-900 py-3 pl-3 pr-9 text-white outline-none focus:border-accent" />
                          </span>
                        </label>
                        <label className="text-xs font-bold text-gray-400">
                          وقت النهاية
                          <span className="relative mt-2 block">
                            <Clock3 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent" />
                            <input type="time" value={item.endTime} onChange={(event) => updateActiveItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, endTime: event.target.value } : entry))} className="w-full rounded-lg border border-glassBorder bg-slate-900 py-3 pl-3 pr-9 text-white outline-none focus:border-accent" />
                          </span>
                        </label>
                        <label className="text-xs font-bold text-gray-400">
                          وسيلة التنقل
                          <select value={item.transportMode} onChange={(event) => updateActiveItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, transportMode: event.target.value } : entry))} className="mt-2 w-full rounded-lg border border-glassBorder bg-slate-900 px-3 py-3 text-white outline-none focus:border-accent">
                            <option value="walk">مشي</option>
                            <option value="car">سيارة</option>
                            <option value="taxi">تاكسي</option>
                            <option value="bus">حافلة</option>
                            <option value="metro">مترو</option>
                          </select>
                        </label>
                      </div>
                      {selectedPlace?.addressAr && <p className="mt-3 flex items-center gap-2 text-xs text-gray-500"><MapPin size={14} />{selectedPlace.addressAr}</p>}
                      <label className="mt-4 block text-xs font-bold text-gray-400">
                        ملاحظات
                        <textarea value={item.notes} onChange={(event) => updateActiveItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, notes: event.target.value } : entry))} rows={2} maxLength={500} className="mt-2 w-full resize-y rounded-lg border border-glassBorder bg-slate-900 px-3 py-3 text-white outline-none focus:border-accent" placeholder="مثال: احجز جولة إرشادية مسبقاً" />
                      </label>
                    </Reorder.Item>
                  );
                })}
              </Reorder.Group>
            ) : (
              <div className="rounded-2xl border border-dashed border-glassBorder p-10 text-center text-gray-500">
                <MapPin className="mx-auto mb-3 text-accent" size={28} />
                <p>لم تضف محطات لهذا اليوم بعد.</p>
                <p className="mt-1 text-sm">اختر مكاناً من زر «إضافة محطة» واضبط وقت زيارته.</p>
              </div>
            )}
          </section>
        </div>

        <footer className="mt-6 flex flex-wrap justify-end gap-3">
          {itineraryId && (
            <>
              <button type="button" onClick={shareViaWhatsapp} disabled={sharing} className="whatsapp-share-button rounded-xl border bg-[#128C7E] px-5 py-3 font-bold text-white hover:bg-[#0F766E] disabled:opacity-70">
                <MessageCircle className="ml-2 inline" size={17} />{sharing ? 'جاري التجهيز...' : 'مشاركة عبر واتساب'}
              </button>
              <button type="button" onClick={copyShareLink} disabled={sharing} className="itinerary-action-button rounded-xl border bg-white/5 px-5 py-3 font-bold text-gray-200 hover:border-accent disabled:opacity-70">
                <Link2 className="ml-2 inline" size={17} />{sharing ? 'جاري النسخ...' : 'نسخ رابط الخطة'}
              </button>
            </>
          )}
          <button type="button" onClick={() => window.print()} className="itinerary-action-button rounded-xl border bg-white/5 px-5 py-3 font-bold text-gray-200 hover:border-accent"><Printer className="ml-2 inline" size={17} />طباعة</button>
          <button type="button" onClick={saveItinerary} disabled={saving} className="btn-primary min-w-40 disabled:opacity-50"><Save size={17} />{saving ? 'جاري الحفظ...' : itineraryId ? 'حفظ التعديلات' : 'حفظ الخطة'}</button>
        </footer>
        <p className="mt-4 text-left text-xs text-gray-500"><Copy className="ml-1 inline" size={13} />المسودة الجديدة تحفظ تلقائياً في هذا المتصفح، والحفظ في الحساب يتطلب تسجيل الدخول.</p>
      </main>
    </div>
  );
}
