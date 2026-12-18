import { Request, Response } from 'express';
import { AnalyticsEvent, Booking, Business, MedicationSchedule, Place, Review, ServiceRequest } from '../models';
import ReferenceData from '../models/ReferenceData.mongo';

const hasVerifiedSource = (data: unknown): data is Record<string, any> =>
  Boolean(data && typeof data === 'object' && 'sourceUrl' in data && 'verifiedAt' in data);

const getVerifiedProviderPlaceFilter = async () => {
  const businesses = await Business.find({ status: 'approved', isVerified: true }).select('_id').lean();
  return {
    $or: [
      { isProviderBusiness: { $ne: true } },
      { providerBusinessId: { $in: businesses.map((business) => business._id) } },
    ],
  };
};

export const getEmergencyInfo = async (req: Request, res: Response) => {
  const country = (req.query.country as string || 'default').toLowerCase();
  const stored = await ReferenceData.findOne({ type: 'emergency', key: country, isActive: true }).lean();
  if (!stored || !hasVerifiedSource(stored.data)) {
    return res.status(503).json({ success: false, message: 'لا تتوفر حالياً معلومات طوارئ موثقة لهذا البلد. يرجى التواصل مع الجهات المحلية مباشرة.' });
  }

  return res.json({ success: true, data: stored.data });
};

export const getEmergencyCallLink = async (req: Request, res: Response) => {
  const type = (req.query.type as string || 'ambulance').toLowerCase();
  const country = (req.query.country as string || 'default').toLowerCase();
  const stored = await ReferenceData.findOne({ type: 'emergency', key: country, isActive: true }).lean();
  if (!stored || !hasVerifiedSource(stored.data)) {
    return res.status(503).json({ success: false, message: 'لا يتوفر رقم اتصال موثق. يرجى التواصل مع الجهات المحلية مباشرة.' });
  }

  const number = stored.data[type];
  if (typeof number !== 'string' || !/^[+0-9 ()-]+$/.test(number)) {
    return res.status(404).json({ success: false, message: 'رقم الاتصال المطلوب غير متوفر' });
  }
  return res.json({ success: true, data: { type, number, telLink: `tel:${number}` } });
};

export const searchShopping = async (req: Request, res: Response) => {
  const product = (req.query.product as string || '').toLowerCase();
  const stored = await ReferenceData.find({ type: 'shopping', isActive: true }).sort({ key: 1 }).lean();
  const items = stored.filter((item) => hasVerifiedSource(item.data)).map((item) => item.data);

  const found = product ? items.filter((item: any) => String(item.name).toLowerCase().includes(product)) : items;
  return res.json({ success: true, data: found });
};

export const airportPickupOrder = async (req: Request, res: Response) => {
  const { products, pickupAirport, hotel, providerId, shopName, customizations } = req.body;

  if (!products || !Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ success: false, message: 'يرجى إدخال المنتجات المطلوبة' });
  }
  if (providerId) {
    const providerPlace = await Place.findOne({
      _id: providerId,
      category: 'shop',
      isProviderBusiness: true,
      isActive: true,
    }).lean();
    if (!providerPlace) {
      return res.status(409).json({ success: false, message: 'المتجر غير معتمد أو غير متاح حالياً' });
    }
  }

  const request = await ServiceRequest.create({
    requestType: 'shopping',
    userId: (req as any).user.id,
    status: 'pending',
    details: {
      products,
      pickupAirport,
      hotel,
      providerId: providerId || null,
      shopName: shopName || null,
      customizations: customizations && typeof customizations === 'object' ? customizations : {},
    },
  });
  return res.status(201).json({
    success: true,
    message: 'تم استلام طلب التسوق للمطار',
    data: { orderId: request._id.toString(), products, pickupAirport, hotel, status: request.status },
  });
};

export const getTransportOptions = async (req: Request, res: Response) => {
  const stored = await ReferenceData.find({ type: 'transport', isActive: true }).sort({ key: 1 }).lean();
  const options = stored.filter((item) => hasVerifiedSource(item.data)).map((item) => item.data);
  return res.json({ success: true, data: options });
};

export const bookTransport = async (req: Request, res: Response) => {
  const { provider, pickupAddress, destination } = req.body;
  if (!provider || !pickupAddress || !destination) {
    return res.status(400).json({ success: false, message: 'بيانات الحجز ناقصة' });
  }

  const request = await ServiceRequest.create({
    requestType: 'transport',
    userId: (req as any).user.id,
    status: 'pending',
    details: { provider, pickupAddress, destination },
  });
  return res.status(201).json({
    success: true,
    message: 'تم حجز وسيلة النقل بنجاح',
    data: {
      bookingId: request._id.toString(),
      provider,
      status: request.status,
      pickupAddress,
      destination,
    },
  });
};

export const getNearbyHealthFacilities = async (req: Request, res: Response) => {
  const stored = await ReferenceData.find({ type: 'health_facility', isActive: true }).sort({ key: 1 }).lean();
  const places = stored.filter((item) => hasVerifiedSource(item.data)).map((item) => item.data);
  return res.json({ success: true, data: places });
};

export const addMedicationSchedule = async (req: Request, res: Response) => {
  const { medicationName, dosage, schedule } = req.body;

  if (!medicationName || !dosage || !schedule) {
    return res.status(400).json({ success: false, message: 'بيانات الدواء غير مكتملة' });
  }

  const record = await MedicationSchedule.create({
    userId: (req as any).user.id,
    medicationName,
    dosage,
    schedule,
    timezone: req.body.timezone || 'UTC',
  });

  return res.status(201).json({ success: true, message: 'تم إضافة جدول الدواء', data: record });
};

export const getMedicationSchedules = async (req: Request, res: Response) => {
  const data = await MedicationSchedule.find({ userId: (req as any).user.id }).sort({ createdAt: -1 }).lean();
  return res.json({ success: true, data });
};

export const getRequiredVaccinations = async (req: Request, res: Response) => {
  const dest = (req.query.dest as string || 'unknown').toLowerCase();
  const stored = await ReferenceData.findOne({ type: 'vaccination', key: dest, isActive: true }).lean();
  const storedItems = stored?.data && typeof stored.data === 'object' && 'items' in stored.data
    ? (stored.data as { items?: unknown }).items
    : undefined;
  const result = stored && hasVerifiedSource(stored.data) && Array.isArray(storedItems) ? storedItems : [];
  return res.json({ success: true, data: result });
};

export const requestLuggageDelivery = async (req: Request, res: Response) => {
  const { from, to } = req.body;

  if (!from || !to) {
    return res.status(400).json({ success: false, message: 'يرجى تقديم معلومات موقع الاستلام والتسليم' });
  }

  const record = await ServiceRequest.create({
    requestType: 'luggage',
    userId: (req as any).user.id,
    status: 'pending',
    details: { from, to },
  });
  return res.status(201).json({ success: true, data: { id: record._id.toString(), userId: record.userId, from, to, status: record.status, createdAt: record.createdAt }, message: 'تم طلب خدمة نقل الأمتعة' });
};

export const trackLuggage = async (req: Request, res: Response) => {
  const { id } = req.params;
  const record = await ServiceRequest.findOne({ _id: id, requestType: 'luggage', userId: (req as any).user.id });

  if (!record) {
    return res.status(404).json({ success: false, message: 'طلب الأمتعة غير موجود' });
  }

  return res.json({ success: true, data: { id: record._id.toString(), userId: record.userId, from: record.details.from, to: record.details.to, status: record.status, createdAt: record.createdAt } });
};

export const getLuggageRequests = async (req: Request, res: Response) => {
  const records = await ServiceRequest.find({ userId: (req as any).user.id, requestType: 'luggage' }).sort({ createdAt: -1 }).lean();
  return res.json({
    success: true,
    data: records.map((record) => ({
      id: record._id.toString(),
      userId: record.userId,
      from: record.details.from,
      to: record.details.to,
      status: record.status,
      createdAt: record.createdAt,
    })),
  });
};

export const getUserServiceRequests = async (req: Request, res: Response) => {
  const records = await ServiceRequest.find({ userId: (req as any).user.id })
    .sort({ createdAt: -1 })
    .lean();
  return res.json({
    success: true,
    data: records.map((record) => ({
      id: record._id.toString(),
      requestType: record.requestType,
      status: record.status,
      details: record.details,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    })),
  });
};

export const cancelServiceRequest = async (req: Request, res: Response) => {
  const request = await ServiceRequest.findOneAndUpdate(
    { _id: req.params.id, userId: (req as any).user.id, status: 'pending' },
    { status: 'cancelled' },
    { new: true },
  );
  if (!request) {
    return res.status(404).json({ success: false, message: 'الطلب غير موجود أو لم يعد قابلاً للإلغاء' });
  }
  return res.json({
    success: true,
    message: 'تم إلغاء الطلب بنجاح',
    data: {
      id: request._id.toString(),
      requestType: request.requestType,
      status: request.status,
      details: request.details,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt,
    },
  });
};

export const getAnalyticsReport = async (req: Request, res: Response) => {
  const range = (req.query.range as string || 'monthly').toLowerCase();
  const since = new Date();
  since.setDate(since.getDate() - (range === 'yearly' ? 365 : 30));
  const userId = (req as any).user.id;
  const [bookings, reviewsWritten, events] = await Promise.all([
    Booking.find({ userId, createdAt: { $gte: since } }).select('totalAmount placeId status').lean(),
    Review.countDocuments({ userId, createdAt: { $gte: since } }),
    AnalyticsEvent.countDocuments({ userId, createdAt: { $gte: since } }),
  ]);
  const report = {
    range,
    expenses: bookings.reduce((sum, booking) => sum + (booking.totalAmount || 0), 0),
    placesVisited: new Set(bookings.filter((booking) => booking.status === 'completed').map((booking) => booking.placeId.toString())).size,
    totalBookings: bookings.length,
    reviewsWritten,
    events,
  };

  return res.json({ success: true, data: report });
};

export const getPersonalRecommendations = async (req: Request, res: Response) => {
  const visited = await Booking.find({ userId: (req as any).user.id }).distinct('placeId');
  const verifiedPlaceFilter = await getVerifiedProviderPlaceFilter();
  const data = await Place.find({
    _id: { $nin: visited },
    isActive: { $ne: false },
    $and: [verifiedPlaceFilter],
  }).sort({ averageRating: -1 }).limit(5).select('nameAr category averageRating').lean();
  return res.json({
    success: true,
    data: data.map((place) => ({ id: place._id.toString(), name: place.nameAr, category: place.category, reason: 'مقترح بناءً على تقييم المكان ونشاطك السابق' })),
  });
};

export const searchHotels = async (req: Request, res: Response) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const minRating = Number(req.query.minRating || 0);
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const filter: Record<string, any> = {
      category: { $in: ['hotel', 'hotels'] },
      isActive: { $ne: false },
      averageRating: { $gte: Number.isFinite(minRating) ? minRating : 0 },
      $and: [await getVerifiedProviderPlaceFilter()],
    };
    if (maxPrice !== undefined && Number.isFinite(maxPrice)) filter.entryFee = { $lte: maxPrice };
    if (search) {
      const query = new RegExp(search, 'i');
      filter.$or = [{ nameAr: query }, { nameEn: query }, { addressAr: query }, { addressEn: query }];
    }
    const hotels = await Place.find(filter)
      .sort({ averageRating: -1, totalReviews: -1 })
      .limit(Math.min(Number(req.query.limit) || 20, 50))
      .lean();
    return res.json({ success: true, data: hotels });
  } catch (error) {
    console.error('Hotel search error:', error);
    return res.status(500).json({ success: false, message: 'تعذر البحث عن الفنادق' });
  }
};

const supportedCurrencies = new Set(['USD', 'EUR', 'SYP', 'SAR', 'AED', 'TRY']);
const exchangeRateCache = new Map<string, { rates: Record<string, number>; updatedAt: string; cachedAt: number }>();
const exchangeRateCacheTtlMs = 6 * 60 * 60 * 1000;

export const convertCurrency = async (req: Request, res: Response) => {
  const amount = Number(req.body?.amount ?? req.query.amount);
  const from = String(req.body?.from ?? req.query.from ?? '').toUpperCase();
  const to = String(req.body?.to ?? req.query.to ?? '').toUpperCase();
  if (!Number.isFinite(amount) || amount < 0 || !supportedCurrencies.has(from) || !supportedCurrencies.has(to)) {
    return res.status(400).json({ success: false, message: 'المبلغ أو رمز العملة غير صالح' });
  }

  try {
    let cached = exchangeRateCache.get(from);
    if (!cached || Date.now() - cached.cachedAt >= exchangeRateCacheTtlMs) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(`https://open.er-api.com/v6/latest/${from}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Exchange-rate provider returned HTTP ${response.status}`);
        const payload = await response.json() as { result?: string; time_last_update_utc?: string; rates?: Record<string, number> };
        if (payload.result !== 'success' || !payload.rates) throw new Error('Exchange-rate provider returned invalid data');
        cached = { rates: payload.rates, updatedAt: payload.time_last_update_utc || '', cachedAt: Date.now() };
        exchangeRateCache.set(from, cached);
      } finally {
        clearTimeout(timeout);
      }
    }

    const fromRate = cached.rates[from];
    const toRate = cached.rates[to];
    if (!Number.isFinite(fromRate) || !Number.isFinite(toRate)) {
      return res.status(503).json({ success: false, message: 'سعر إحدى العملتين غير متوفر حالياً من مزود البيانات' });
    }
    const rate = toRate / fromRate;
    return res.json({
      success: true,
      data: {
        amount,
        from,
        to,
        result: Number((amount * rate).toFixed(2)),
        rate,
        supportedCurrencies: Array.from(supportedCurrencies),
        source: 'open.er-api.com',
        updatedAt: cached.updatedAt,
      },
    });
  } catch (error) {
    console.error('Live currency conversion failed:', error);
    return res.status(503).json({ success: false, message: 'تعذر جلب أسعار الصرف المباشرة حالياً. يرجى المحاولة لاحقاً.' });
  }
};

export const generateItinerary = async (req: Request, res: Response) => {
  try {
    const days = Math.min(Math.max(Number(req.body?.days) || 1, 1), 14);
    const interests = Array.isArray(req.body?.interests) ? req.body.interests.filter(Boolean) : [];
    const budget = req.body?.budget !== undefined ? Number(req.body.budget) : undefined;
    const visibilityFilter = await getVerifiedProviderPlaceFilter();
    const filter: Record<string, any> = { isActive: { $ne: false }, $and: [visibilityFilter] };
    if (interests.length) filter.category = { $in: interests };
    if (budget !== undefined && Number.isFinite(budget)) filter.entryFee = { $lte: budget };
    const places = await Place.find(filter).sort({ averageRating: -1, totalReviews: -1 }).limit(days * 4).lean();
    const selected = places.length ? places : await Place.find({ isActive: { $ne: false }, $and: [visibilityFilter] }).sort({ averageRating: -1 }).limit(days * 4).lean();
    const plan = Array.from({ length: days }, (_, index) => ({
      dayNumber: index + 1,
      places: selected.slice(index * 4, (index + 1) * 4),
    })).filter((day) => day.places.length > 0);
    return res.json({ success: true, data: { days: plan, objectiveScore: Math.round((plan.length / days) * 100), criteria: { interests, budget } } });
  } catch (error) {
    console.error('Itinerary generation error:', error);
    return res.status(500).json({ success: false, message: 'تعذر إنشاء خطة الرحلة' });
  }
};

export const evaluateItinerary = async (req: Request, res: Response) => {
  const goals = req.body?.goals || {};
  const itinerary = Array.isArray(req.body?.days) ? req.body.days : [];
  const places = itinerary.flatMap((day: any) => Array.isArray(day?.places) ? day.places : []);
  const categoryGoal = Array.isArray(goals.interests) ? goals.interests : [];
  const matching = categoryGoal.length ? places.filter((place: any) => categoryGoal.includes(place.category)).length : places.length;
  const budget = Number(goals.budget);
  const totalCost = places.reduce((sum: number, place: any) => sum + (Number(place.entryFee) || 0), 0);
  const budgetMet = !Number.isFinite(budget) || totalCost <= budget;
  const score = places.length ? Math.round(((matching / places.length) * 70) + (budgetMet ? 30 : 0)) : 0;
  return res.json({ success: true, data: { score, totalPlaces: places.length, matchingPlaces: matching, totalCost, budgetMet, goals } });
};

export const getTimeMirror = async (req: Request, res: Response) => {
  const placeId = req.params.placeId;
  const year = Number(req.query.year);
  if (!Number.isInteger(year) || year < 1800 || year > new Date().getFullYear()) {
    return res.status(400).json({ success: false, message: 'السنة المطلوبة غير صالحة' });
  }
  const archive = await ReferenceData.findOne({
    type: 'time_mirror',
    key: `${placeId}:${year}`,
    isActive: true,
  }).lean();
  if (!archive || !hasVerifiedSource(archive.data)) {
    return res.status(404).json({ success: false, message: 'لا تتوفر صور أرشيفية موثقة لهذا المكان والسنة بعد' });
  }
  return res.json({ success: true, data: archive.data });
};
