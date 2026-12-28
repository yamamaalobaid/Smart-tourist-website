import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AnalyticsEvent, Booking, Business, MedicationSchedule, Notification, Place, Review, ServiceRequest } from '../models';
import ReferenceData from '../models/ReferenceData.mongo';

const hasVerifiedSource = (data: unknown): data is Record<string, any> =>
  Boolean(data && typeof data === 'object' && 'sourceUrl' in data && 'verifiedAt' in data);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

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

export const createShoppingOrder = async (req: Request, res: Response) => {
  const { providerId, items, deliveryLocation, deliveryInstructions } = req.body;

  if (typeof providerId !== 'string' || !mongoose.isValidObjectId(providerId)) {
    return res.status(400).json({ success: false, message: 'اختر متجراً مشاركاً لاستلام الطلب' });
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    return res.status(400).json({ success: false, message: 'أضف منتجات صالحة إلى الطلب' });
  }
  if (typeof deliveryLocation !== 'string' || !deliveryLocation.trim()) {
    return res.status(400).json({ success: false, message: 'اختر نقطة التوصيل التي حددها المتجر' });
  }
  if (deliveryInstructions !== undefined && (
    typeof deliveryInstructions !== 'string' || deliveryInstructions.trim().length > 500
  )) {
    return res.status(400).json({ success: false, message: 'ملاحظات التوصيل يجب ألا تتجاوز 500 حرف' });
  }

  const providerPlace = await Place.findOne({
    _id: providerId,
    category: 'shop',
    isProviderBusiness: true,
    isActive: true,
    ...(process.env.NODE_ENV === 'production' ? { isDemoData: { $ne: true } } : {}),
  }).lean();
  if (!providerPlace?.providerBusinessId) {
    return res.status(409).json({ success: false, message: 'المتجر لا يستقبل الطلبات الإلكترونية حالياً' });
  }
  const business = await Business.findOne({
    _id: providerPlace.providerBusinessId,
    status: 'approved',
    isVerified: true,
  }).select('_id').lean();
  if (!business) {
    return res.status(409).json({ success: false, message: 'المتجر لا يستقبل الطلبات الإلكترونية حالياً' });
  }

  const serviceDetails = isRecord(providerPlace.serviceDetails) ? providerPlace.serviceDetails : {};
  const deliveryLocations = Array.isArray(serviceDetails.deliveryLocations)
    ? serviceDetails.deliveryLocations.filter((location): location is string => typeof location === 'string')
    : [];
  const selectedLocation = deliveryLocations.find((location) => location === deliveryLocation.trim());
  if (!selectedLocation) {
    return res.status(409).json({ success: false, message: 'نقطة التوصيل المختارة غير متاحة لدى هذا المتجر' });
  }

  const catalog = Array.isArray(serviceDetails.catalog)
    ? serviceDetails.catalog.filter(isRecord)
    : [];
  const orderItems: Array<Record<string, unknown>> = [];
  for (const rawItem of items) {
    if (!isRecord(rawItem) || typeof rawItem.productId !== 'string') {
      return res.status(400).json({ success: false, message: 'أحد المنتجات في الطلب غير صالح' });
    }
    const quantity = Number(rawItem.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return res.status(400).json({ success: false, message: 'كمية المنتج يجب أن تكون بين 1 و50' });
    }

    const product = catalog.find((entry) => String(entry.id || '') === rawItem.productId);
    if (!product || product.available === false) {
      return res.status(409).json({ success: false, message: 'أحد المنتجات لم يعد متاحاً لدى المتجر' });
    }
    const productName = product.nameAr || product.nameEn;
    if (typeof productName !== 'string' || !productName.trim()) {
      return res.status(409).json({ success: false, message: 'بيانات أحد المنتجات غير مكتملة لدى المتجر' });
    }

    const productOptions = isRecord(product.options) ? product.options : {};
    const submittedOptions = isRecord(rawItem.customizations) ? rawItem.customizations : {};
    const customizations: Record<string, string> = {};
    const finish = typeof submittedOptions.finish === 'string' ? submittedOptions.finish.trim() : '';
    const size = typeof submittedOptions.size === 'string' ? submittedOptions.size.trim() : '';
    const engraving = typeof submittedOptions.engraving === 'string' ? submittedOptions.engraving.trim() : '';
    const availableColors = Array.isArray(productOptions.colors) ? productOptions.colors : [];
    const availableSizes = Array.isArray(productOptions.sizes) ? productOptions.sizes : [];

    if (finish && !availableColors.includes(finish)) {
      return res.status(400).json({ success: false, message: `خيار التشطيب غير متاح للمنتج: ${productName}` });
    }
    if (size && !availableSizes.includes(size)) {
      return res.status(400).json({ success: false, message: `خيار المقاس غير متاح للمنتج: ${productName}` });
    }
    if (engraving && (productOptions.customization !== true || engraving.length > 100)) {
      return res.status(400).json({ success: false, message: `خيار النقش غير متاح للمنتج: ${productName}` });
    }
    if (finish) customizations.finish = finish;
    if (size) customizations.size = size;
    if (engraving) customizations.engraving = engraving;

    orderItems.push({
      productId: rawItem.productId,
      productName: productName.trim(),
      quantity,
      customizations,
    });
  }

  const instructions = typeof deliveryInstructions === 'string' ? deliveryInstructions.trim() : '';
  const request = await ServiceRequest.create({
    requestType: 'shopping',
    userId: (req as any).user.id,
    status: 'pending',
    details: {
      providerId: providerPlace._id.toString(),
      shopName: providerPlace.nameAr,
      items: orderItems,
      deliveryLocation: selectedLocation,
      deliveryInstructions: instructions,
    },
  });
  return res.status(201).json({
    success: true,
    message: 'تم إرسال الطلب إلى المتجر، وسيؤكد السعر والتوفر قبل إتمامه',
    data: {
      orderId: request._id.toString(),
      shopName: providerPlace.nameAr,
      items: orderItems,
      deliveryLocation: selectedLocation,
      status: request.status,
    },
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

const validateMedicationInput = (body: any): {
  medicationName: string;
  dosage: string;
  schedule: Record<string, unknown>;
  timezone: string;
} | { error: string } => {
  const medicationName = typeof body?.medicationName === 'string' ? body.medicationName.trim() : '';
  const dosage = typeof body?.dosage === 'string' ? body.dosage.trim() : '';
  const timezone = typeof body?.timezone === 'string' && body.timezone.trim() ? body.timezone.trim() : 'UTC';
  const schedule = body?.schedule;

  if (!medicationName || !dosage || !isRecord(schedule)) {
    return { error: 'بيانات الدواء غير مكتملة' };
  }
  if (medicationName.length > 100) return { error: 'اسم الدواء طويل جداً' };
  if (dosage.length > 100) return { error: 'الجرعة طويلة جداً' };
  if (timezone.length > 100) return { error: 'المنطقة الزمنية غير صالحة' };

  const time = typeof schedule.time === 'string' ? schedule.time.trim() : '';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return { error: 'وقت الدواء يجب أن يكون بصيغة HH:MM' };
  }
  const repeat = typeof schedule.repeat === 'string' ? schedule.repeat : 'daily';
  if (!['daily', 'weekly'].includes(repeat)) {
    return { error: 'تكرار الدواء غير صالح' };
  }
  return { medicationName, dosage, schedule: { time, repeat }, timezone };
};

export const addMedicationSchedule = async (req: Request, res: Response) => {
  const validation = validateMedicationInput(req.body);
  if ('error' in validation) {
    return res.status(400).json({ success: false, message: validation.error });
  }
  const { medicationName, dosage, schedule, timezone } = validation;

  const record = await MedicationSchedule.create({
    userId: (req as any).user.id,
    medicationName,
    dosage,
    schedule,
    timezone,
  });

  return res.status(201).json({ success: true, message: 'تم إضافة جدول الدواء', data: record });
};

export const getMedicationSchedules = async (req: Request, res: Response) => {
  const data = await MedicationSchedule.find({ userId: (req as any).user.id }).sort({ createdAt: -1 }).lean();
  return res.json({
    success: true,
    data: data.map((record: any) => ({
      ...record,
      id: record._id?.toString(),
    })),
  });
};

export const updateMedicationSchedule = async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ success: false, message: 'جدول الدواء غير موجود' });
  }
  const validation = validateMedicationInput(req.body);
  if ('error' in validation) {
    return res.status(400).json({ success: false, message: validation.error });
  }
  const { medicationName, dosage, schedule, timezone } = validation;

  const record = await MedicationSchedule.findOneAndUpdate(
    { _id: req.params.id, userId: (req as any).user.id },
    { medicationName, dosage, schedule, timezone: timezone || 'UTC' },
    { new: true, runValidators: true },
  ).lean();

  if (!record) {
    return res.status(404).json({ success: false, message: 'جدول الدواء غير موجود أو لا تملك صلاحية تعديله' });
  }
  return res.json({ success: true, message: 'تم تعديل جدول الدواء', data: { ...record, id: (record as any)._id?.toString() } });
};

export const deleteMedicationSchedule = async (req: Request, res: Response) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ success: false, message: 'جدول الدواء غير موجود' });
  }

  const record = await MedicationSchedule.findOneAndDelete({
    _id: req.params.id,
    userId: (req as any).user.id,
  }).lean();

  if (!record) {
    return res.status(404).json({ success: false, message: 'جدول الدواء غير موجود أو لا تملك صلاحية حذفه' });
  }
  return res.json({ success: true, message: 'تم حذف جدول الدواء' });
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
    { _id: req.params.id, userId: (req as any).user.id, status: { $in: ['pending', 'quoted'] } },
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

export const respondToShoppingQuote = async (req: Request, res: Response) => {
  if (typeof req.body.accepted !== 'boolean') {
    return res.status(400).json({ success: false, message: 'اختر الموافقة على السعر أو رفضه' });
  }
  const request = await ServiceRequest.findOne({
    _id: req.params.id,
    userId: (req as any).user.id,
    requestType: 'shopping',
    status: 'quoted',
  });
  if (!request) {
    return res.status(409).json({ success: false, message: 'عرض السعر غير موجود أو تمت معالجته' });
  }

  request.status = req.body.accepted ? 'confirmed' : 'cancelled';
  request.details = {
    ...request.details,
    customerRespondedAt: new Date().toISOString(),
  };
  await request.save();

  const providerId = typeof request.details.providerId === 'string' ? request.details.providerId : '';
  const place = providerId ? await Place.findById(providerId).select('providerBusinessId').lean() : null;
  const business = place?.providerBusinessId
    ? await Business.findById(place.providerBusinessId).select('ownerId').lean()
    : null;
  if (business?.ownerId) {
    await Notification.create({
      userId: business.ownerId,
      type: 'booking',
      titleAr: req.body.accepted ? 'وافق العميل على عرض المتجر' : 'رفض العميل عرض المتجر',
      titleEn: req.body.accepted ? 'Customer accepted the shop quote' : 'Customer declined the shop quote',
      messageAr: req.body.accepted ? 'يمكنك متابعة تجهيز الطلب وتوصيله.' : 'ألغى العميل الطلب بعد مراجعة السعر.',
      messageEn: req.body.accepted ? 'You can prepare and deliver the order.' : 'The customer cancelled the request after reviewing the quote.',
      data: { serviceRequestId: request._id, status: request.status, type: 'shopping_request_update' },
    });
  }

  return res.json({
    success: true,
    message: req.body.accepted ? 'تمت الموافقة على السعر وإرسال التأكيد إلى المتجر' : 'تم رفض العرض وإلغاء الطلب',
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
const fixedUsdToSypRate = 140;

export const convertCurrency = async (req: Request, res: Response) => {
  const amount = Number(req.body?.amount ?? req.query.amount);
  const from = String(req.body?.from ?? req.query.from ?? '').toUpperCase();
  const to = String(req.body?.to ?? req.query.to ?? '').toUpperCase();
  if (!Number.isFinite(amount) || amount < 0 || !supportedCurrencies.has(from) || !supportedCurrencies.has(to)) {
    return res.status(400).json({ success: false, message: 'المبلغ أو رمز العملة غير صالح' });
  }

  try {
    let cached = exchangeRateCache.get('USD');
    if (!cached || Date.now() - cached.cachedAt >= exchangeRateCacheTtlMs) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal });
        if (!response.ok) throw new Error(`Exchange-rate provider returned HTTP ${response.status}`);
        const payload = await response.json() as { result?: string; time_last_update_utc?: string; rates?: Record<string, number> };
        if (payload.result !== 'success' || !payload.rates) throw new Error('Exchange-rate provider returned invalid data');
        cached = {
          rates: { ...payload.rates, USD: 1, SYP: fixedUsdToSypRate },
          updatedAt: payload.time_last_update_utc || '',
          cachedAt: Date.now(),
        };
        exchangeRateCache.set('USD', cached);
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
        source: from === 'SYP' || to === 'SYP'
          ? 'مرجع ثابت: 1 USD = 140 SYP + open.er-api.com للعملات الأخرى'
          : 'open.er-api.com',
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
