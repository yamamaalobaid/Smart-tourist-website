import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Search, PlaneTakeoff, Info, Store, Tag, CheckCircle2, ShoppingCart } from 'lucide-react';
import { travelAssistantService, ShoppingItem } from '../services/travelAssistant';
import Navbar from './Navbar';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import { placeService, Place } from '../services/places';

export default function Shopping() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [shops, setShops] = useState<Place[]>([]);
  const [selectedShop, setSelectedShop] = useState<Place | null>(null);
  const [catalogItems, setCatalogItems] = useState<ShoppingItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<ShoppingItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [failedImages, setFailedImages] = useState<Set<string | number>>(new Set());
  const [orderData, setOrderData] = useState({
    products: [] as string[],
    pickupAirport: 'مطار دمشق الدولي',
    hotel: '',
    providerId: '',
    shopName: '',
    finish: '',
    size: '',
    engraving: '',
  });

  useEffect(() => {
    placeService.getPlaces({ category: 'shop', limit: 50 })
      .then((data) => {
        const providers = data.filter((shop) => shop.isProviderBusiness);
        setShops(providers);
        const catalog = providers.flatMap((shop) => {
          const products = Array.isArray(shop.serviceDetails?.catalog) ? shop.serviceDetails.catalog : [];
          return products.map((product: any) => ({
            id: product.id,
            name: product.nameAr || product.nameEn || 'منتج',
            type: shop.category === 'shop' ? 'هدية وحرف' : shop.category,
            available: product.available !== false,
            shop: shop.nameAr,
            providerId: shop._id,
            description: product.descriptionAr || product.descriptionEn || '',
            price: Number(product.price) || undefined,
            imageUrl: product.imageIsActual === true ? product.imageUrl : undefined,
            options: product.options || {},
          })) as ShoppingItem[];
        });
        setCatalogItems(catalog);
        setItems(catalog);
        if (providers.length) {
          const first = providers[0];
          setSelectedShop(first);
          setOrderData((current) => ({
            ...current,
            providerId: first._id,
            shopName: first.nameAr,
          }));
        }
      })
      .catch((error: unknown) => {
        setShops([]);
        setMessage(error instanceof Error ? error.message : 'تعذر تحميل المتاجر');
      });
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    setMessage('');
    const query = searchTerm.trim().toLowerCase();
    setItems(query
      ? catalogItems.filter((item) => `${item.name} ${item.description || ''} ${item.type} ${item.shop}`.toLowerCase().includes(query))
      : catalogItems,
    );
    setLoading(false);
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await travelAssistantService.airportPickupOrder({
        products: orderData.products,
        pickupAirport: orderData.pickupAirport,
        hotel: orderData.hotel,
        providerId: orderData.providerId,
        shopName: orderData.shopName,
        customizations: selectedItem ? {
          productId: selectedItem.id,
          productName: selectedItem.name,
          finish: orderData.finish,
          size: orderData.size,
          engraving: orderData.engraving,
        } : undefined,
      });
      setOrderData({ products: [], pickupAirport: 'مطار دمشق الدولي', hotel: '', providerId: '', shopName: '', finish: '', size: '', engraving: '' });
      setSelectedItem(null);
      setMessage('تم تسجيل طلب الاهتمام. لا يعتبر الطلب شراءً أو تأكيداً للتوصيل؛ يحتاج إلى قبول متجر مشارك.');
    } catch (error: any) {
      setMessage(error.response?.data?.message || 'تعذر تسجيل طلب التسوق');
    }
  };

  return (
    <div className="min-h-screen bg-background font-cairo text-white">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 pt-32 pb-20">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent/10 border border-accent/20 rounded-full text-accent mb-4">
            <ShoppingBag size={18} />
            <span className="text-sm font-bold uppercase tracking-wider">دليل التسوق والمقتنيات المحلية</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 font-cairo">متاجر ومنتجات دمشق</h1>
          <p className="text-gray-400 max-w-xl mx-auto">اختر متجرًا تجريبيًا، تصفح كتالوجه، ثم أرسل طلب اهتمام للمراجعة. الأسعار والتوفر يثبتهما المتجر قبل أي شراء.</p>
        </motion.div>

        {message && <div role="status" className="mb-8 rounded-xl border border-accent/30 bg-accent/10 p-4 text-accent">{message}</div>}

        <div className="mb-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-accent">حسابات عرض تجريبية</p>
              <h2 className="mt-1 text-2xl font-black">اختر متجرًا لعرض منتجاته</h2>
            </div>
            {selectedShop && (
              <button
                type="button"
                onClick={() => {
                  setSelectedShop(null);
                  setSelectedItem(null);
                  setOrderData((current) => ({ ...current, products: [], providerId: '', shopName: '', finish: '', size: '', engraving: '' }));
                }}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300 hover:border-accent/40"
              >
                عرض كل المتاجر
              </button>
            )}
          </div>
          {shops.length ? (
            <div className="grid gap-4 md:grid-cols-3">
              {shops.map((shop) => (
                <button
                  type="button"
                  key={shop._id}
                  onClick={() => {
                    setSelectedShop(shop);
                    setOrderData((current) => ({
                      ...current,
                      providerId: shop._id,
                      shopName: shop.nameAr,
                      products: [],
                      finish: '',
                      size: '',
                      engraving: '',
                    }));
                    setSelectedItem(null);
                  }}
                  className={`rounded-2xl border p-5 text-right transition ${selectedShop?._id === shop._id ? 'border-accent bg-accent/10' : 'border-white/10 bg-white/[0.035] hover:border-accent/40'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{shop.nameAr}</p>
                      <p className="mt-2 text-xs text-gray-500">{shop.addressAr}</p>
                    </div>
                    <span className="rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-1 text-[10px] font-bold text-amber-200">حساب تجريبي</span>
                  </div>
                  {shop.serviceDetails?.primary && <p className="mt-4 text-sm text-gray-400">{shop.serviceDetails.primary}</p>}
                  {shop.contactPhone && <p className="mt-3 text-xs text-accent">{shop.contactPhone}</p>}
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-gray-500">لا يوجد مزودو متاجر معتمدون حاليًا.</p>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Main Content: Search & Items */}
          <div className="lg:col-span-2 space-y-8">
            {/* Search Bar */}
            <div className="glass-panel p-6 flex items-center gap-4 border-accent/20">
              <div className="relative flex-1">
                <Search size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ابحث عن هدايا، عطور، أو تحف..."
                  className="w-full bg-white/5 border border-glassBorder rounded-xl pr-12 pl-4 py-3 focus:outline-none focus:border-accent"
                />
              </div>
              <button 
                onClick={handleSearch}
                className="px-8 py-3 bg-accent text-secondary font-bold rounded-xl hover:scale-105 transition-transform"
              >
                بحث
              </button>
            </div>

            {/* Shopping Items Grid */}
            {loading ? (
              <div className="py-20 flex flex-col items-center">
                <div className="animate-spin w-10 h-10 border-4 border-accent border-t-transparent rounded-full mb-4"></div>
                <p className="text-gray-500">جاري تصفح المتاجر...</p>
              </div>
            ) : !selectedShop ? (
              <p className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-gray-500">
                اختر متجرًا من الأعلى لعرض منتجاته.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                <AnimatePresence>
                  {items
                    .filter((item) => !selectedShop || item.shop === selectedShop.nameAr)
                    .map((item, index) => (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className="glass-panel p-6 group hover:border-accent/40 transition-all"
                    >
                      {item.imageUrl && !failedImages.has(item.id) ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          onError={() => setFailedImages((current) => new Set(current).add(item.id))}
                          className="mb-5 h-44 w-full rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="mb-5 flex h-44 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-center text-sm text-gray-500">
                          صورة المنتج الفعلية غير مضافة من المتجر
                        </div>
                      )}
                      <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-white/5 rounded-xl border border-glassBorder group-hover:bg-accent/10 group-hover:border-accent/20 transition-all">
                          <Tag size={24} className="text-accent" />
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                          item.available ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-500'
                        }`}>
                          {item.available ? 'متوفر' : 'نفذت الكمية'}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold mb-2">{item.name}</h3>
                      {item.description && <p className="mb-4 min-h-12 text-sm leading-6 text-gray-400">{item.description}</p>}
                      <div className="flex flex-col gap-2 mb-6">
                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                          <Store size={14} />
                          <span>{item.shop}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600 text-xs translate-y-2">
                           <span className="px-2 py-0.5 bg-white/5 rounded italic">{item.type}</span>
                        </div>
                        {item.price && <p className="pt-3 text-sm font-bold text-accent">{item.price.toLocaleString('ar-SY')} ل.س</p>}
                      </div>
                      <button 
                        onClick={() => {
                          if (item.available) {
                             setSelectedItem(item);
                             setOrderData((previous) => ({
                               ...previous,
                               products: [item.name],
                               providerId: item.providerId || '',
                               shopName: item.shop,
                               finish: '',
                               size: '',
                               engraving: '',
                             }));
                          }
                        }}
                        disabled={!item.available}
                        className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${
                          item.available 
                          ? 'bg-white/5 border border-glassBorder hover:border-accent hover:text-accent' 
                          : 'opacity-50 cursor-not-allowed bg-white/5 border border-glassBorder'
                        }`}
                      >
                        <ShoppingCart size={16} />
                        إضافة للطلب
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {items.length === 0 && <p className="col-span-full rounded-xl border border-glassBorder p-8 text-center text-gray-400">لا توجد منتجات مطابقة في هذا المتجر.</p>}
              </div>
            )}
          </div>

          {/* Right Panel: Airport Pickup Order */}
          <div className="space-y-6">
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-panel p-8 border-accent/30"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="p-3 bg-accent text-secondary rounded-xl">
                  <PlaneTakeoff size={24} />
                </div>
                <h2 className="text-2xl font-bold font-cairo">طلب اهتمام من متجر</h2>
              </div>
              
              <p className="text-sm text-gray-400 mb-8 italic leading-relaxed">
                "يمكنك تسجيل طلب اهتمام بمنتجات متجر مشارك. لا يتم الشراء أو ترتيب التوصيل إلا بعد قبول المتجر وتأكيد التفاصيل."
              </p>

              <form onSubmit={handleOrder} className="space-y-6">
                {selectedItem?.options && (
                  <div className="space-y-4 rounded-xl border border-accent/20 bg-accent/5 p-4">
                    <p className="text-sm font-bold text-accent">تخصيصات المنتج: {selectedItem.name}</p>
                    {selectedItem.options.colors?.length ? (
                      <label className="block text-xs text-gray-400">
                        اللون / التشطيب
                        <select value={orderData.finish} onChange={(e) => setOrderData({ ...orderData, finish: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-[#111c25] p-3 text-white">
                          <option value="">اختر اللون أو التشطيب</option>
                          {selectedItem.options.colors.map((color) => <option key={color} value={color}>{color}</option>)}
                        </select>
                      </label>
                    ) : null}
                    {selectedItem.options.sizes?.length ? (
                      <label className="block text-xs text-gray-400">
                        المقاس
                        <select value={orderData.size} onChange={(e) => setOrderData({ ...orderData, size: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-[#111c25] p-3 text-white">
                          <option value="">اختر المقاس</option>
                          {selectedItem.options.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </label>
                    ) : null}
                    {selectedItem.options.customization && (
                      <label className="block text-xs text-gray-400">
                        {selectedItem.options.engravingLabel || 'الاسم أو العبارة المطلوب إضافتها'}
                        <input value={orderData.engraving} onChange={(e) => setOrderData({ ...orderData, engraving: e.target.value })} placeholder="اكتب التفاصيل..." className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-white" />
                      </label>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">المنتج المختار</label>
                  <div className="min-h-[100px] p-4 bg-white/5 border border-glassBorder rounded-xl text-sm font-bold flex flex-wrap gap-2">
                    {orderData.products.length === 0 ? (
                      <span className="text-gray-600 italic font-normal">اختر منتجات من القائمة...</span>
                    ) : (
                      orderData.products.map((p, i) => (
                        <span key={i} className="px-3 py-1 bg-accent/20 text-accent rounded-lg flex items-center gap-2">
                          {p}
                          <button 
                            type="button" 
                            onClick={() => setOrderData(prev => ({...prev, products: prev.products.filter((_, idx) => idx !== i)}))}
                            className="hover:text-white"
                          >×</button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-gray-500 font-bold px-1">موقع الاستلام المقترح</label>
                  <input 
                    type="text" 
                    value={orderData.pickupAirport}
                    onChange={(e) => setOrderData({...orderData, pickupAirport: e.target.value})}
                    className="w-full bg-white/5 border border-glassBorder rounded-xl px-4 py-4 focus:outline-none focus:border-accent text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-gray-500 font-bold px-1">مكان الإقامة للتواصل</label>
                  <input 
                    type="text" 
                    placeholder="اسم الفندق لتأكيد الهوية"
                    required
                    value={orderData.hotel}
                    onChange={(e) => setOrderData({...orderData, hotel: e.target.value})}
                    className="w-full bg-white/5 border border-glassBorder rounded-xl px-4 py-4 focus:outline-none focus:border-accent text-sm"
                  />
                </div>

                <button 
                  type="submit" 
                  disabled={orderData.products.length === 0}
                  className="w-full py-4 bg-gradient-gold text-secondary font-bold rounded-2xl hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 size={20} />
                  إرسال طلب الاهتمام
                </button>
              </form>
            </motion.div>

            <div className="p-6 bg-white/5 border border-glassBorder rounded-2xl flex gap-4">
              <Info size={24} className="text-accent shrink-0" />
              <p className="text-[10px] text-gray-500 leading-relaxed font-bold">
                الطلبات تمر عبر المتجر المختار المعتمد تجريبيًا. لا يعد الطلب شراءً نهائيًا حتى يوافق المزود ويؤكد التوفر والسعر.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
