import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ExternalLink, MapPin, Minus, Phone, Plus, Search, ShoppingCart, Store, Tag } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import { placeService, Place } from '../services/places';
import { ShoppingOrderItem, travelAssistantService } from '../services/travelAssistant';
import { useAuthStore } from '../store/authStore';
import { useI18n } from '../services/i18n';

interface CatalogOptions {
  colors?: string[];
  sizes?: string[];
  customization?: boolean;
  engravingLabel?: string;
}

interface CatalogProduct {
  id: string | number;
  nameAr?: string;
  nameEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  available?: boolean;
  price?: number;
  imageUrl?: string;
  imageIsActual?: boolean;
  imageType?: 'photo' | 'illustration';
  imageSourceUrl?: string;
  imageAttribution?: string;
  imageLicense?: string;
  imageLicenseUrl?: string;
  options?: CatalogOptions;
}

interface CartLine extends ShoppingOrderItem {
  cartKey: string;
  productName: string;
}

interface ProductOptions {
  finish?: string;
  size?: string;
  engraving?: string;
}

const getCatalog = (shop: Place): CatalogProduct[] => {
  const catalog = shop.serviceDetails?.catalog;
  if (!Array.isArray(catalog)) return [];
  return catalog.filter((product): product is CatalogProduct => (
    product !== null
    && typeof product === 'object'
    && (typeof product.id === 'string' || typeof product.id === 'number')
    && Boolean(product.nameAr || product.nameEn)
  ));
};

const getDeliveryLocations = (shop: Place): string[] => {
  const locations = shop.serviceDetails?.deliveryLocations;
  return Array.isArray(locations)
    ? locations.filter((location): location is string => typeof location === 'string' && Boolean(location.trim()))
    : [];
};

export default function Shopping() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { language } = useI18n();
  const [shops, setShops] = useState<Place[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedShopId, setSelectedShopId] = useState(
    () => new URLSearchParams(window.location.search).get('shop') || '',
  );
  const [cart, setCart] = useState<CartLine[]>([]);
  const [productOptions, setProductOptions] = useState<Record<string, ProductOptions>>({});
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    placeService.getPlaces({ category: 'shop', limit: 50 })
      .then(setShops)
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'تعذر تحميل المتاجر');
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleShops = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase();
    if (!query) return shops;
    return shops.filter((shop) => [
      shop.nameAr,
      shop.nameEn,
      shop.descriptionAr,
      shop.descriptionEn,
      shop.addressAr,
      shop.addressEn,
    ].some((value) => value?.toLocaleLowerCase().includes(query)));
  }, [searchTerm, shops]);

  const selectedShop = shops.find((shop) => shop._id === selectedShopId) || null;
  const products = selectedShop ? getCatalog(selectedShop) : [];
  const deliveryLocations = selectedShop ? getDeliveryLocations(selectedShop) : [];
  const canOrder = Boolean(
    selectedShop?.isProviderBusiness
    && products.length
    && deliveryLocations.length,
  );
  const getPhones = (shop: Place) => [
    shop.contactPhone,
    ...(Array.isArray(shop.serviceDetails?.otherPhones)
      ? shop.serviceDetails.otherPhones.filter((phone: unknown): phone is string => typeof phone === 'string')
      : []),
  ].filter((phone): phone is string => Boolean(phone));
  const phones = selectedShop ? getPhones(selectedShop) : [];

  const selectShop = (shop: Place) => {
    setSelectedShopId(shop._id);
    setCart([]);
    setProductOptions({});
    setDeliveryLocation('');
    setDeliveryInstructions('');
    setError('');
    setMessage('');
  };

  const updateProductOptions = (productId: string, patch: ProductOptions) => {
    setProductOptions((current) => ({
      ...current,
      [productId]: { ...current[productId], ...patch },
    }));
  };

  const addToCart = (product: CatalogProduct) => {
    const productId = String(product.id);
    const selectedOptions = productOptions[productId] || {};
    const customizations = {
      ...(selectedOptions.finish ? { finish: selectedOptions.finish } : {}),
      ...(selectedOptions.size ? { size: selectedOptions.size } : {}),
      ...(selectedOptions.engraving ? { engraving: selectedOptions.engraving } : {}),
    };
    const cartKey = `${productId}:${JSON.stringify(customizations)}`;

    setCart((current) => {
      const currentLine = current.find((line) => line.cartKey === cartKey);
      if (currentLine) {
        return current.map((line) => line.cartKey === cartKey
          ? { ...line, quantity: Math.min(line.quantity + 1, 50) }
          : line);
      }
      return [...current, {
        productId,
        cartKey,
        productName: language === 'en'
          ? product.nameEn || product.nameAr || ''
          : product.nameAr || product.nameEn || '',
        quantity: 1,
        customizations,
      }];
    });
  };

  const updateQuantity = (cartKey: string, change: number) => {
    setCart((current) => current
      .map((line) => line.cartKey === cartKey
        ? { ...line, quantity: Math.min(50, line.quantity + change) }
        : line)
      .filter((line) => line.quantity > 0));
  };

  const submitOrder = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!user) {
      navigate('/login');
      return;
    }
    if (!selectedShop || !canOrder || !deliveryLocation || cart.length === 0) {
      setError('اختر المنتجات ونقطة توصيل متاحة قبل إرسال الطلب.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await travelAssistantService.createShoppingOrder({
        providerId: selectedShop._id,
        items: cart.map(({ productId, quantity, customizations }) => ({
          productId,
          quantity,
          customizations,
        })),
        deliveryLocation,
        deliveryInstructions,
      });
      setMessage(response.message || 'تم إرسال الطلب إلى المتجر.');
      setCart([]);
      setDeliveryInstructions('');
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر إرسال الطلب إلى المتجر.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background font-cairo text-white">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-32">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-accent">
            <Store size={18} />
            <span className="text-sm font-bold">متاجر دمشق</span>
          </div>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">تسوّق من المتجر مباشرة</h1>
          <p className="mx-auto max-w-2xl text-gray-400">
            اختر منتجات متجر مشارك ونقطة توصيل يحددها المزود. يراجع المتجر الطلب ويؤكد السعر والتوفر قبل إتمامه.
          </p>
        </motion.header>

        {(error || message) && (
          <p
            role={error ? 'alert' : 'status'}
            className={`mb-6 rounded-xl border p-4 ${error
              ? 'border-red-500/30 bg-red-500/10 text-red-200'
              : 'border-green-500/30 bg-green-500/10 text-green-200'}`}
          >
            {error || message}
          </p>
        )}

        <div className="mb-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <Search size={20} className="text-gray-500" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="ابحث باسم المتجر أو موقعه أو نشاطه"
            aria-label="ابحث في المتاجر"
            className="w-full bg-transparent py-2 text-white outline-none placeholder:text-gray-500"
          />
        </div>

        {loading ? (
          <p className="py-16 text-center text-gray-400">جارٍ تحميل المتاجر...</p>
        ) : visibleShops.length ? (
          <section aria-label="متاجر دمشق" className="grid gap-4 md:grid-cols-2">
            {visibleShops.map((shop, index) => {
              const isSelected = selectedShopId === shop._id;
              const shopPhones = getPhones(shop);
              const orderAvailable = Boolean(shop.isProviderBusiness
                && getCatalog(shop).length
                && getDeliveryLocations(shop).length);
              return (
                <motion.article
                  key={shop._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className={`rounded-2xl border p-5 transition ${isSelected
                    ? 'border-accent/50 bg-accent/10'
                    : 'border-white/10 bg-white/[0.035]'}`}
                >
                  <button type="button" onClick={() => selectShop(shop)} className="w-full text-right">
                    <span className="flex items-start gap-4">
                      <span className="rounded-xl border border-accent/20 bg-accent/10 p-3 text-accent">
                        <Store size={22} />
                      </span>
                      <span>
                        <span className="block text-lg font-bold">{language === 'en' ? shop.nameEn || shop.nameAr : shop.nameAr || shop.nameEn}</span>
                        <span className="mt-1 block text-sm text-gray-400">{language === 'en' ? shop.descriptionEn || shop.descriptionAr || shop.nameEn : shop.descriptionAr || shop.descriptionEn || shop.nameAr}</span>
                      </span>
                    </span>
                  </button>

                  {shop.addressAr && (
                    <p className="mt-4 flex items-start gap-2 text-sm text-gray-400">
                      <MapPin size={16} className="mt-0.5 shrink-0 text-accent" />
                      {language === 'en' ? shop.addressEn || shop.addressAr : shop.addressAr || shop.addressEn}
                    </p>
                  )}
                  {shopPhones.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {shopPhones.map((phone) => (
                        <a
                          key={phone}
                          href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                          dir="ltr"
                          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-200 hover:border-accent/40 hover:text-accent"
                        >
                          <Phone size={14} />
                          {phone}
                        </a>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-4 border-t border-white/10 pt-4 text-sm">
                    <Link to={`/places/${shop._id}`} className="inline-flex items-center gap-2 text-accent hover:text-white">
                      <Store size={14} />
                      صفحة المتجر
                    </Link>
                    {shop.website && (
                      <a href={shop.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-accent hover:text-white">
                        <ExternalLink size={14} />
                        موقع المتجر
                      </a>
                    )}
                    {orderAvailable && <span className="text-green-300">استقبال الطلبات والتوصيل متاح</span>}
                  </div>
                </motion.article>
              );
            })}
          </section>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-gray-400">
            {shops.length ? 'لا توجد متاجر تطابق البحث.' : 'لا توجد متاجر مدرجة حالياً.'}
          </p>
        )}

        {selectedShop && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
              <h2 className="mb-5 text-2xl font-bold">
                {language === 'en'
                  ? `Products from ${selectedShop.nameEn || selectedShop.nameAr}`
                  : `منتجات ${selectedShop.nameAr || selectedShop.nameEn}`}
              </h2>
              {!selectedShop.isProviderBusiness ? (
                <p className="rounded-xl border border-white/10 p-5 text-gray-400">
                  الطلب الإلكتروني غير مفعّل لهذا المتجر. استخدم رقم التواصل الظاهر للتنسيق معه مباشرة.
                </p>
              ) : products.length === 0 ? (
                <p className="rounded-xl border border-white/10 p-5 text-gray-400">
                  لم يضف المتجر منتجاته للطلب الإلكتروني بعد.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {products.map((product) => {
                    const productId = String(product.id);
                    const options = product.options || {};
                    const currentOptions = productOptions[productId] || {};
                    const quantity = cart.reduce(
                      (total, line) => line.productId === productId ? total + line.quantity : total,
                      0,
                    );
                    const hasImageAttribution = Boolean(
                      product.imageSourceUrl
                      && product.imageAttribution
                      && product.imageLicense
                      && product.imageLicenseUrl,
                    );
                    const imageUrl = product.imageIsActual === true
                      || product.imageType === 'illustration'
                      || (product.imageType === 'photo' && hasImageAttribution)
                      ? product.imageUrl
                      : undefined;
                    return (
                      <article key={productId} className="shopping-product-card rounded-xl border border-white/10 bg-black/10 p-4 transition">
                        {imageUrl ? (
                          <>
                            <img
                              src={imageUrl}
                              alt={language === 'en' ? product.nameEn || product.nameAr || '' : product.nameAr || product.nameEn || ''}
                              loading="lazy"
                              decoding="async"
                              className="mb-1 h-56 w-full rounded-lg object-cover"
                            />
                            {product.imageType === 'illustration' && (
                              <p className="mb-4 text-xs text-gray-500">رسم توضيحي للمنتج</p>
                            )}
                          </>
                        ) : (
                          <div className="mb-4 flex h-40 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03]">
                            <Tag size={30} className="text-accent/60" />
                          </div>
                        )}
                        <h3 className="text-lg font-bold">{language === 'en' ? product.nameEn || product.nameAr : product.nameAr || product.nameEn}</h3>
                        {(product.descriptionAr || product.descriptionEn) && (
                          <p className="mt-2 text-sm leading-6 text-gray-400">{language === 'en' ? product.descriptionEn || product.descriptionAr : product.descriptionAr || product.descriptionEn}</p>
                        )}
                        {Number.isFinite(Number(product.price)) && Number(product.price) > 0 && (
                          <p className="mt-3 text-sm font-bold text-accent">{Number(product.price).toLocaleString('ar-SY')} ل.س</p>
                        )}
                        {options.colors?.length ? (
                          <label className="mt-3 block text-xs text-gray-400">
                            اللون أو التشطيب
                            <select
                              value={currentOptions.finish || ''}
                              onChange={(event) => updateProductOptions(productId, { finish: event.target.value })}
                              className="mt-1 w-full rounded-lg border border-white/10 bg-[#111c25] p-2 text-white"
                            >
                              <option value="">بدون اختيار</option>
                              {options.colors.map((color) => <option key={color} value={color}>{color}</option>)}
                            </select>
                          </label>
                        ) : null}
                        {options.sizes?.length ? (
                          <label className="mt-3 block text-xs text-gray-400">
                            المقاس
                            <select
                              value={currentOptions.size || ''}
                              onChange={(event) => updateProductOptions(productId, { size: event.target.value })}
                              className="mt-1 w-full rounded-lg border border-white/10 bg-[#111c25] p-2 text-white"
                            >
                              <option value="">بدون اختيار</option>
                              {options.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                            </select>
                          </label>
                        ) : null}
                        {options.customization && (
                          <label className="mt-3 block text-xs text-gray-400">
                            {options.engravingLabel || 'النقش'}
                            <input
                              maxLength={100}
                              value={currentOptions.engraving || ''}
                              onChange={(event) => updateProductOptions(productId, { engraving: event.target.value })}
                              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 p-2 text-white"
                            />
                          </label>
                        )}
                        <button
                          type="button"
                          disabled={product.available === false || !deliveryLocations.length}
                          onClick={() => addToCart(product)}
                          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-accent/10 px-4 py-3 text-sm font-bold text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ShoppingCart size={16} />
                          {product.available === false ? 'غير متاح حالياً' : quantity ? `إضافة كمية (في السلة ${quantity})` : 'أضف إلى الطلب'}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <form onSubmit={submitOrder} className="h-fit rounded-2xl border border-accent/20 bg-accent/5 p-5">
              <h2 className="mb-5 text-xl font-bold">طلب التوصيل</h2>
              {!selectedShop.isProviderBusiness ? (
                <p className="text-sm leading-6 text-gray-400">هذا المتجر يعرض معلومات التواصل فقط.</p>
              ) : deliveryLocations.length === 0 ? (
                <p className="text-sm leading-6 text-gray-400">لم يحدد المتجر نقاط التوصيل بعد.</p>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.length ? cart.map((line) => (
                      <div key={line.cartKey} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/10 p-3">
                        <div>
                          <p className="font-bold">{line.productName}</p>
                          <p className="text-xs text-gray-400">الكمية: {line.quantity}</p>
                          {Object.entries(line.customizations || {}).filter(([, value]) => Boolean(value)).map(([key, value]) => (
                            <p key={`${line.cartKey}-${key}`} className="mt-1 text-xs text-accent">
                              {key === 'finish' ? 'التشطيب' : key === 'size' ? 'المقاس' : 'النقش'}: {value}
                            </p>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => updateQuantity(line.cartKey, -1)} aria-label={`تقليل كمية ${line.productName}`} className="rounded-lg border border-white/10 p-2 hover:border-accent/40">
                            <Minus size={14} />
                          </button>
                          <span>{line.quantity}</span>
                          <button type="button" onClick={() => updateQuantity(line.cartKey, 1)} aria-label={`زيادة كمية ${line.productName}`} className="rounded-lg border border-white/10 p-2 hover:border-accent/40">
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    )) : (
                      <p className="rounded-xl border border-white/10 p-4 text-sm text-gray-500">أضف المنتجات التي تريد طلبها.</p>
                    )}
                  </div>

                  <label className="mt-5 block text-sm font-bold">
                    نقطة التوصيل
                    <select
                      required
                      value={deliveryLocation}
                      onChange={(event) => setDeliveryLocation(event.target.value)}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-[#111c25] p-3 font-normal text-white"
                    >
                      <option value="">اختر نقطة من قائمة المتجر</option>
                      {deliveryLocations.map((location) => <option key={location} value={location}>{location}</option>)}
                    </select>
                  </label>

                  <label className="mt-4 block text-sm font-bold">
                    تعليمات إضافية للتوصيل
                    <textarea
                      maxLength={500}
                      value={deliveryInstructions}
                      onChange={(event) => setDeliveryInstructions(event.target.value)}
                      placeholder="تفاصيل تساعد المزود في التسليم، دون تغيير نقطة التوصيل"
                      className="mt-2 min-h-24 w-full rounded-xl border border-white/10 bg-black/20 p-3 font-normal"
                    />
                  </label>

                  <p className="mt-4 text-xs leading-5 text-gray-400">
                    لا يتم الدفع عبر الموقع حالياً. يرسل المتجر السعر والتوفر أولاً، وتوافق عليه قبل بدء التوصيل.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || cart.length === 0 || !deliveryLocation}
                    className="mt-5 w-full rounded-xl bg-gradient-gold px-4 py-3 font-bold text-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? 'جارٍ إرسال الطلب...' : 'إرسال الطلب إلى المتجر'}
                  </button>
                </>
              )}
            </form>
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-accent/20 bg-accent/5 p-6 text-center">
          <p className="mb-4 text-gray-300">أصحاب المتاجر الراغبون بإضافة منتجاتهم ونقاط التوصيل يمكنهم تقديم طلب مزود.</p>
          <Link to="/register" className="inline-flex rounded-xl bg-accent px-5 py-3 font-bold text-secondary transition hover:brightness-110">
            التسجيل كمزود
          </Link>
        </div>
      </main>
    </div>
  );
}
