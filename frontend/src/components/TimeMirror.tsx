import { useEffect, useMemo, useRef, useState } from 'react';
import { History, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import Navbar from './Navbar';
import { placeService, Place } from '../services/places';
import { travelAssistantService, TimeMirrorData } from '../services/travelAssistant';
import { useI18n } from '../services/i18n';

export default function TimeMirror() {
  const { t } = useI18n();
  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState('');
  const [year, setYear] = useState(1898);
  const [data, setData] = useState<TimeMirrorData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    placeService.getPlaces({ limit: 100 }).then((items) => {
      setPlaces(items.filter((place) =>
        ['Umayyad Mosque', 'Damascus Citadel', 'Marjeh Square'].includes(place.nameEn),
      ));
    }).catch(() => setPlaces([]));
  }, []);

  const availableYears = useMemo(() => {
    const selected = places.find((place) => place.id === selectedPlace);
    if (selected?.nameEn === 'Damascus Citadel') return [1881];
    if (selected?.nameEn === 'Marjeh Square') return [1890];
    return [1898];
  }, [places, selectedPlace]);

  useEffect(() => {
    if (!selectedPlace) return;
    const requestedYear = availableYears[0];
    setYear(requestedYear);
    setLoading(true);
    setError('');
    setSliderPosition(50);
    travelAssistantService.getTimeMirror(selectedPlace, requestedYear)
      .then(setData)
      .catch((err: any) => {
        setData(null);
        setError(err.response?.data?.message || 'لا تتوفر صور أرشيفية موثقة لهذا المكان');
      })
      .finally(() => setLoading(false));
  }, [selectedPlace]);

  const updateSliderPosition = (clientX: number) => {
    const element = sliderRef.current;
    if (!element) return;
    const bounds = element.getBoundingClientRect();
    const position = ((clientX - bounds.left) / bounds.width) * 100;
    setSliderPosition(Math.max(0, Math.min(100, position)));
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) updateSliderPosition(event.clientX);
  };

  return (
    <div className="min-h-screen bg-background font-cairo text-white">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pt-32 pb-20">
        <header className="mb-10 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-accent">
            <History size={18} />
            <span className="text-sm font-bold">{t('time_mirror_title')}</span>
          </div>
          <h1 className="mb-4 text-4xl font-bold">{t('time_mirror_heading')}</h1>
          <p className="mx-auto max-w-xl text-gray-400">صور حديثة وأرشيفية موثقة من Wikimedia Commons، مع عرض مصدر كل صورة.</p>
        </header>

        <div className="mb-8 flex flex-wrap justify-center gap-3">
          {places.map((place) => (
            <button
              key={place.id}
              onClick={() => setSelectedPlace(place.id || place._id)}
              className={`rounded-xl border px-5 py-3 font-bold transition ${selectedPlace === (place.id || place._id) ? 'border-accent bg-accent text-secondary' : 'border-white/10 bg-white/5 text-gray-300 hover:border-accent/40'}`}
            >
              {place.nameAr}
            </button>
          ))}
        </div>

        {loading && <p className="py-16 text-center text-gray-400">جاري تحميل الصور الموثقة...</p>}
        {error && <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 text-center text-amber-200">{error}</div>}
        {!selectedPlace && !loading && (
          <div className="rounded-2xl border border-dashed border-white/15 py-20 text-center text-gray-500">اختر معلماً لعرض المقارنة.</div>
        )}
        {data && (
          <section className="space-y-6">
            <div
              ref={sliderRef}
              className="glass-panel relative aspect-[16/10] overflow-hidden rounded-3xl border border-accent/20 bg-black/40 cursor-ew-resize select-none touch-none"
              onPointerDown={(event) => {
                setIsDragging(true);
                event.currentTarget.setPointerCapture(event.pointerId);
                updateSliderPosition(event.clientX);
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setIsDragging(false)}
              onPointerCancel={() => setIsDragging(false)}
              onPointerLeave={() => setIsDragging(false)}
            >
              <img
                src={data.currentImage}
                alt="الصورة الحالية"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute right-5 top-5 rounded-full border border-white/15 bg-black/65 px-4 py-2 text-xs font-bold backdrop-blur-md">
                الحالية
              </div>

              <div
                className="absolute inset-0"
                style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
              >
                <img
                  src={data.historicalImage}
                  alt={`الصورة الأرشيفية عام ${year}`}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute left-5 top-5 rounded-full border border-accent/30 bg-accent/90 px-4 py-2 text-xs font-bold text-secondary backdrop-blur-md">
                  الأرشيف — {year}
                </div>
              </div>

              <div
                className="absolute inset-y-0 z-20 w-1 bg-white shadow-[0_0_18px_rgba(255,255,255,0.7)]"
                style={{ left: `${sliderPosition}%` }}
              >
                <div className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-accent bg-white shadow-2xl">
                  <ChevronRight className="h-4 w-4 -mr-1 text-secondary" />
                  <ChevronLeft className="h-4 w-4 -ml-1 text-secondary" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-green-500/20 bg-green-500/5 p-5">
              <div className="flex items-start gap-3">
                <Info className="mt-1 shrink-0 text-green-300" size={20} />
                <div>
                  <p className="leading-7 text-gray-300">{data.description}</p>
                  {data.sourceUrl && (
                    <a href={data.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-bold text-green-300 underline">
                      عرض مصدر الصور والتراخيص
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
