import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Copy, MapPin } from 'lucide-react';
import Navbar from '../components/Navbar';
import { itinerariesService } from '../services/itineraries';
import { useAuthStore } from '../store/authStore';

export default function SharedItinerary() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [itinerary, setItinerary] = useState<any>(null);
  const [error, setError] = useState('');
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (!id) return;
    itinerariesService.getItinerary(id)
      .then(setItinerary)
      .catch((requestError: any) => setError(requestError.response?.data?.message || 'تعذر تحميل المسار المشترك'));
  }, [id]);

  const copyItinerary = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!id) return;
    setCopying(true);
    try {
      await itinerariesService.copyItinerary(id);
      navigate('/itineraries/saved');
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر نسخ المسار');
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="min-h-screen bg-background font-cairo text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-32">
        {error && <div role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-red-200">{error}</div>}
        {!itinerary && !error && <p className="py-20 text-center text-gray-400">جاري تحميل مسار الرحلة...</p>}
        {itinerary && (
          <>
            <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
              <div>
                <span className="section-kicker"><CalendarDays size={15} />مسار مشترك</span>
                <h1 className="text-4xl font-black">{itinerary.titleAr || itinerary.titleEn}</h1>
                {itinerary.descriptionAr && <p className="mt-3 max-w-2xl text-gray-400">{itinerary.descriptionAr}</p>}
              </div>
              <button type="button" onClick={copyItinerary} disabled={copying} className="btn-primary">
                <Copy size={17} /> {copying ? 'جاري النسخ...' : 'نسخ المسار وتعديله'}
              </button>
            </header>
            <div className="grid gap-5 md:grid-cols-2">
              {(itinerary.days || []).map((day: any) => (
                <section key={day._id || day.id || day.dayNumber} className="glass-panel p-6">
                  <h2 className="mb-5 text-xl font-bold text-accent">اليوم {day.dayNumber}</h2>
                  <div className="space-y-3">
                    {(day.items || []).map((item: any, index: number) => (
                      <div key={item._id || item.id || index} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4">
                        <MapPin size={16} className="mt-1 shrink-0 text-accent" />
                        <div>
                          <p className="font-bold">{item.place?.nameAr || item.place?.nameEn || 'مكان سياحي'}</p>
                          {(item.startTime || item.endTime || item.place?.addressAr || item.notes) && (
                            <p className="mt-1 text-sm text-gray-500">
                              {[item.startTime && item.endTime ? `${item.startTime}–${item.endTime}` : item.startTime || item.endTime, item.place?.addressAr, item.notes]
                                .filter(Boolean)
                                .join(' — ')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    {(!day.items || day.items.length === 0) && <p className="text-sm text-gray-500">لا توجد محطات مضافة لهذا اليوم.</p>}
                  </div>
                </section>
              ))}
              {(!itinerary.days || itinerary.days.length === 0) && <p className="text-gray-500">لا توجد تفاصيل أيام ضمن هذا المسار.</p>}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
