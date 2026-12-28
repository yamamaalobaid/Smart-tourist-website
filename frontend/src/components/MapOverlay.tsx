import { motion } from 'framer-motion';
import { X, MapPin } from 'lucide-react';
import Map from './Map';

interface MapOverlayProps {
  onClose: () => void;
  places: any[];
}

export default function MapOverlay({ onClose, places }: MapOverlayProps) {
  const mappedPlaces = places.filter(
    (place) => Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude)),
  );

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-background/90 backdrop-blur-xl flex items-center justify-center p-4 md:p-8"
    >
      <div className="relative w-full h-full max-w-7xl bg-surface border border-glassBorder rounded-3xl overflow-hidden flex flex-col shadow-2xl">
        
        {/* Header */}
        <div className="p-6 border-b border-glassBorder flex justify-between items-center bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-accent/10 border border-accent/20 rounded-xl">
              <MapPin size={24} className="text-accent" />
            </div>
            <div>
              <h2 className="text-2xl font-bold font-cairo">خريطة دمشق التفاعلية</h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">استكشف المعالم والخدمات على الخريطة</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 bg-white/5 border border-glassBorder rounded-full hover:bg-red-500/20 hover:text-red-500 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative bg-black/40">
           <div className="absolute inset-0">
             <Map
               markers={mappedPlaces.map((place, index) => ({
                 id: index,
                 lat: Number(place.latitude),
                 lng: Number(place.longitude),
                 title: place.nameAr,
               }))}
               height="100%"
               zoom={13}
             />
             {mappedPlaces.length === 0 && (
               <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                 <p className="max-w-md rounded-xl border border-glassBorder bg-surface/90 p-6 text-center text-gray-300">
                   لا توجد أماكن بإحداثيات موثقة لعرضها على الخريطة حالياً.
                 </p>
               </div>
             )}
           </div>

           {/* Places Side Scroller (Bottom) */}
           <div className="absolute bottom-6 left-6 right-6 z-20">
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide py-2">
                 {mappedPlaces.slice(0, 8).map((place, idx) => (
                    <motion.div 
                      key={place._id || place.id}
                      initial={{ opacity: 0, x: 50 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="min-w-[280px] p-4 glass-panel border-white/10"
                    >
                       <div className="flex gap-4">
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-white/5 shrink-0">
                             {place.featuredImage && <img src={place.featuredImage} alt="" className="w-full h-full object-cover" />}
                          </div>
                          <div>
                             <h4 className="font-bold text-sm mb-1">{place.nameAr}</h4>
                             <p className="text-[10px] text-gray-500 mb-2 truncate max-w-[150px]">{place.addressAr}</p>
                             <div className="flex items-center gap-1 text-[10px] text-accent">
                                <MapPin size={10} />
                                <span>إحداثيات المكان</span>
                             </div>
                          </div>
                       </div>
                    </motion.div>
                 ))}
              </div>
           </div>
        </div>

        {/* Footer Info */}
        <div className="p-4 bg-white/5 border-t border-glassBorder flex justify-between items-center px-8">
           <p className="text-[10px] text-gray-500">الخرائط والبيانات الجغرافية مقدمة من OpenStreetMap.</p>
        </div>
      </div>
    </motion.div>
  );
}
