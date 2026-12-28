import { Request, Response } from 'express';
import { Booking, Business, Notification, Place, ServiceRequest } from '../models';

const businessPayload = (body: any) => ({
  nameAr: body.nameAr, nameEn: body.nameEn, descriptionAr: body.descriptionAr, descriptionEn: body.descriptionEn,
  category: body.category, addressAr: body.addressAr, addressEn: body.addressEn, phone: body.phone,
  email: body.email, website: body.website, latitude: body.latitude ? Number(body.latitude) : undefined,
  longitude: body.longitude ? Number(body.longitude) : undefined, serviceDetails: body.serviceDetails || {},
  paymentQrImage: body.paymentQrImage || '',
});

const isValidPaymentQrImage = (image: unknown) =>
  image === '' || (typeof image === 'string'
    && image.length <= 2_500_000
    && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image));

export const getOwnBusiness = async (req: any, res: Response) => {
  const business = await Business.findOne({ ownerId: req.user.id }).populate('placeId');
  res.json({ success: true, data: business });
};

export const registerBusiness = async (req: any, res: Response) => {
  try {
    const data = businessPayload(req.body);
    if (!isValidPaymentQrImage(data.paymentQrImage)) return res.status(400).json({ success: false, message: 'يجب رفع صورة QR بصيغة PNG أو JPEG أو WebP وبحجم مناسب' });
    if (!data.nameAr || !data.nameEn || !data.category) return res.status(400).json({ success: false, message: 'Business names and category are required' });
    const existing = await Business.findOne({ ownerId: req.user.id });
    if (existing) {
      if (existing.status === 'approved') return res.status(409).json({ success: false, message: 'Approved business cannot be replaced' });
      Object.assign(existing, data, { status: 'pending', isVerified: false, rejectionReason: undefined });
      await existing.save();
      return res.json({ success: true, data: existing });
    }
    const business = await Business.create({ ...data, ownerId: req.user.id });
    res.status(201).json({ success: true, data: business });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOwnBusiness = async (req: any, res: Response) => {
  try {
    const data = businessPayload(req.body);
    if (!isValidPaymentQrImage(data.paymentQrImage)) return res.status(400).json({ success: false, message: 'يجب رفع صورة QR بصيغة PNG أو JPEG أو WebP وبحجم مناسب' });
    if (!data.nameAr || !data.nameEn || !data.category) {
      return res.status(400).json({ success: false, message: 'Business names and category are required' });
    }
    const rawDeliveryLocations = data.serviceDetails?.deliveryLocations;
    if (rawDeliveryLocations !== undefined) {
      if (!Array.isArray(rawDeliveryLocations) || rawDeliveryLocations.length > 30) {
        return res.status(400).json({ success: false, message: 'أضف حتى 30 نقطة توصيل كحد أقصى' });
      }
      const deliveryLocations: string[] = [];
      for (const rawLocation of rawDeliveryLocations) {
        if (typeof rawLocation !== 'string') {
          return res.status(400).json({ success: false, message: 'كل نقطة توصيل يجب أن تكون نصاً' });
        }
        const location = rawLocation.trim();
        if (location.length > 150) {
          return res.status(400).json({ success: false, message: 'اسم نقطة التوصيل يجب ألا يتجاوز 150 حرفاً' });
        }
        if (location && !deliveryLocations.some((existing) => existing.toLowerCase() === location.toLowerCase())) {
          deliveryLocations.push(location);
        }
      }
      data.serviceDetails = { ...data.serviceDetails, deliveryLocations };
    }

    const business = await Business.findOneAndUpdate(
      { ownerId: req.user.id },
      data,
      { new: true, runValidators: true },
    );
    if (!business) return res.status(404).json({ success: false, message: 'Business profile not found' });
    if (business.placeId) {
      await Place.updateOne({ _id: business.placeId }, {
        nameAr: business.nameAr, nameEn: business.nameEn,
        descriptionAr: business.descriptionAr, descriptionEn: business.descriptionEn,
        category: business.category, addressAr: business.addressAr, addressEn: business.addressEn,
        contactPhone: business.phone, contactEmail: business.email, website: business.website,
        latitude: business.latitude, longitude: business.longitude,
        serviceDetails: business.serviceDetails, paymentQrImage: business.paymentQrImage,
      });
    }
    res.json({ success: true, data: business });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getOwnBookings = async (req: any, res: Response) => {
  const businesses = await Business.find({ ownerId: req.user.id }).select('placeId');
  const placeIds = businesses.map((b) => b.placeId).filter(Boolean);
  const bookings = await Booking.find({ placeId: { $in: placeIds } })
    .sort({ createdAt: -1 }).populate('userId', 'firstName lastName email phone').populate('placeId', 'nameAr nameEn category');
  res.json({ success: true, data: bookings });
};

export const getOwnShoppingRequests = async (req: any, res: Response) => {
  const businesses = await Business.find({
    ownerId: req.user.id,
    category: 'shop',
    status: 'approved',
    isVerified: true,
  }).select('placeId');
  const placeIds = businesses.map((business) => business.placeId).filter(Boolean);
  const requests = await ServiceRequest.find({
    requestType: 'shopping',
    'details.providerId': { $in: placeIds.map((id) => String(id)) },
  })
    .populate('userId', 'firstName lastName email phone')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: requests });
};

export const updateOwnShoppingRequest = async (req: any, res: Response) => {
  const status = req.body.status;
  const quotedTotal = status === 'quoted' ? Number(req.body.quotedTotal) : undefined;
  const providerMessage = typeof req.body.providerMessage === 'string'
    ? req.body.providerMessage.trim().slice(0, 1000)
    : '';
  if (!['quoted', 'cancelled', 'completed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'حالة الطلب غير صالحة' });
  }
  if (status === 'cancelled' && !providerMessage) {
    return res.status(400).json({ success: false, message: 'اكتب سبب الرفض لمستخدم المتجر' });
  }
  if (status === 'quoted' && (!Number.isFinite(quotedTotal) || Number(quotedTotal) <= 0)) {
    return res.status(400).json({ success: false, message: 'أدخل السعر الإجمالي بالليرة السورية قبل إرسال العرض' });
  }
  const businesses = await Business.find({
    ownerId: req.user.id,
    category: 'shop',
    status: 'approved',
    isVerified: true,
  }).select('placeId');
  const placeIds = businesses.map((business) => business.placeId).filter(Boolean).map((id) => String(id));
  const request = await ServiceRequest.findOne({
    _id: req.params.id,
    requestType: 'shopping',
    'details.providerId': { $in: placeIds },
  });
  if (!request) return res.status(404).json({ success: false, message: 'طلب المتجر غير موجود' });
  if (status === 'quoted' && request.status !== 'pending') {
    return res.status(409).json({ success: false, message: 'تمت معالجة هذا الطلب مسبقاً' });
  }
  if (status === 'completed' && request.status !== 'confirmed') {
    return res.status(409).json({ success: false, message: 'لا يمكن إكمال طلب لم يوافق العميل على سعره' });
  }
  if (status === 'cancelled' && !['pending', 'quoted', 'confirmed'].includes(request.status)) {
    return res.status(409).json({ success: false, message: 'تمت معالجة هذا الطلب مسبقاً' });
  }
  request.status = status;
  request.details = {
    ...request.details,
    providerMessage,
    ...(quotedTotal !== undefined ? { quotedTotal } : {}),
  };
  await request.save();
  await request.populate('userId', 'firstName lastName email phone');
  await Notification.create({
    userId: request.userId,
    type: 'booking',
    titleAr: status === 'cancelled' ? 'تم إلغاء طلب التسوق' : status === 'completed' ? 'تم توصيل طلب التسوق' : 'عرض سعر من المتجر',
    titleEn: status === 'cancelled' ? 'Shopping request cancelled' : status === 'completed' ? 'Shopping order delivered' : 'Price quote from the shop',
    messageAr: providerMessage || (quotedTotal
      ? `أرسل المتجر السعر الإجمالي ${quotedTotal.toLocaleString('ar-SY')} ل.س. راجع العرض قبل الموافقة.`
      : status === 'completed' ? 'تم تسجيل طلبك على أنه تم توصيله.' : 'تم تحديث حالة طلب التسوق.'),
    messageEn: providerMessage || (quotedTotal
      ? `The shop quoted a total of ${quotedTotal.toLocaleString('en-US')} SYP. Review the quote before accepting.`
      : status === 'completed' ? 'Your shopping order was marked as delivered.' : 'Your shopping request was updated.'),
    data: { serviceRequestId: request._id, status, type: 'shopping_request_update' },
  });
  res.json({ success: true, data: request });
};

export const updateOwnBooking = async (req: any, res: Response) => {
  const allowedStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!allowedStatuses.includes(req.body.status)) {
    return res.status(400).json({ success: false, message: 'Invalid booking status' });
  }
  const providerMessage = typeof req.body.providerMessage === 'string'
    ? req.body.providerMessage.trim().slice(0, 1000)
    : '';
  const businesses = await Business.find({ ownerId: req.user.id, status: 'approved', isVerified: true }).select('placeId');
  const placeIds = businesses.map((b) => b.placeId).filter(Boolean);
  const serviceStatuses = ['requested', 'accepted', 'driver_assigned', 'picked_up', 'in_transit', 'delivered', 'approved', 'active', 'returned', 'completed', 'cancelled'];
  if (req.body.serviceStatus && !serviceStatuses.includes(req.body.serviceStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid service status' });
  }
  const booking = await Booking.findOne({ _id: req.params.id, placeId: { $in: placeIds } });
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
  if (req.body.status === 'confirmed') {
    const quotedAmount = req.body.totalAmount === undefined ? booking.totalAmount : Number(req.body.totalAmount);
    if (!Number.isFinite(quotedAmount) || quotedAmount <= 0) {
      return res.status(400).json({ success: false, message: 'أدخل السعر النهائي بالليرة السورية قبل تأكيد الطلب' });
    }
    booking.totalAmount = quotedAmount;
    booking.confirmedAt = new Date();
  }
  if (providerMessage) booking.providerMessage = providerMessage;
  if (req.body.status === 'cancelled') {
    booking.cancellationReason = providerMessage || req.body.cancellationReason || 'تم إلغاء الحجز من قبل مقدم الخدمة';
  }
  if (req.body.status === 'completed' && booking.paymentStatus !== 'paid') {
    return res.status(409).json({ success: false, message: 'لا يمكن إكمال الحجز قبل التحقق من الدفع' });
  }
  booking.status = req.body.status;
  if (req.body.serviceStatus) booking.serviceStatus = req.body.serviceStatus;
  if (req.body.status === 'completed') booking.completedAt = new Date();
  if (req.body.status === 'cancelled') booking.cancelledAt = new Date();
  await booking.save();
  await Notification.create({
    userId: booking.userId,
    type: 'booking',
    titleAr: req.body.status === 'confirmed' ? 'تم تأكيد حجزك' : req.body.status === 'cancelled' ? 'تم إلغاء الحجز' : 'تم تحديث حالة الحجز',
    titleEn: req.body.status === 'confirmed' ? 'Booking confirmed' : req.body.status === 'cancelled' ? 'Booking cancelled' : 'Booking updated',
    messageAr: providerMessage
      ? `رسالة مقدم الخدمة لحجزك ${booking.bookingNumber}: ${providerMessage}`
      : `تم تحديث حالة الحجز ${booking.bookingNumber}.`,
    messageEn: providerMessage
      ? `Provider message for booking ${booking.bookingNumber}: ${providerMessage}`
      : `The status of booking ${booking.bookingNumber} was updated.`,
    data: { bookingId: booking._id, status: booking.status, serviceStatus: booking.serviceStatus },
  });
  res.json({ success: true, data: booking });
};

export const verifyOwnBookingPayment = async (req: any, res: Response) => {
  const businesses = await Business.find({
    ownerId: req.user.id,
    status: 'approved',
    isVerified: true,
  }).select('placeId');
  const placeIds = businesses.map((business) => business.placeId).filter(Boolean);
  const booking = await Booking.findOneAndUpdate(
    {
      _id: req.params.id,
      placeId: { $in: placeIds },
      status: 'confirmed',
      paymentMethod: 'sham_cash',
      paymentStatus: 'submitted',
    },
    {
      paymentStatus: 'paid',
      status: 'completed',
      serviceStatus: 'completed',
      completedAt: new Date(),
    },
    { new: true },
  );
  if (!booking) return res.status(409).json({ success: false, message: 'الحوالة غير موجودة أو تم التحقق منها مسبقاً' });
  await Notification.create({
    userId: booking.userId,
    type: 'booking',
    titleAr: 'اكتمل الحجز وتحقق الدفع',
    titleEn: 'Booking completed and payment verified',
    messageAr: `تم التحقق من حوالة الحجز ${booking.bookingNumber} وأصبح الحجز مكتملًا.`,
    messageEn: `The transfer for booking ${booking.bookingNumber} was verified and the booking is completed.`,
    data: { bookingId: booking._id, paymentStatus: booking.paymentStatus, status: 'completed', type: 'booking_completed' },
  });
  return res.json({ success: true, data: booking });
};

export const listBusinesses = async (_req: Request, res: Response) => {
  const businesses = await Business.find().populate('ownerId', 'firstName lastName email phone').sort({ createdAt: -1 });
  res.json({ success: true, data: businesses });
};

export const updateBusinessStatus = async (req: Request, res: Response) => {
  const { status, rejectionReason } = req.body;
  if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });
  const business = await Business.findByIdAndUpdate(req.params.id, {
    status,
    isVerified: status === 'approved',
    rejectionReason: status === 'rejected' ? rejectionReason : undefined,
  }, { new: true });
  if (!business) return res.status(404).json({ success: false, message: 'Business not found' });
  if (status === 'approved') {
    let place = business.placeId ? await Place.findById(business.placeId) : null;
    if (!place) {
      place = await Place.create({
        nameAr: business.nameAr, nameEn: business.nameEn, descriptionAr: business.descriptionAr,
        descriptionEn: business.descriptionEn, category: business.category, addressAr: business.addressAr,
        addressEn: business.addressEn, contactPhone: business.phone, contactEmail: business.email,
        website: business.website, latitude: business.latitude, longitude: business.longitude,
        providerBusinessId: business._id, isProviderBusiness: true, isActive: true,
        serviceDetails: business.serviceDetails, paymentQrImage: business.paymentQrImage,
      });
      business.placeId = place._id;
      await business.save();
    } else {
      await Place.updateOne({ _id: place._id }, {
        nameAr: business.nameAr, nameEn: business.nameEn,
        descriptionAr: business.descriptionAr, descriptionEn: business.descriptionEn,
        category: business.category, addressAr: business.addressAr, addressEn: business.addressEn,
        contactPhone: business.phone, contactEmail: business.email, website: business.website,
        latitude: business.latitude, longitude: business.longitude,
        serviceDetails: business.serviceDetails, paymentQrImage: business.paymentQrImage,
        isProviderBusiness: true, isActive: true,
      });
    }
  } else if (business.placeId) await Place.updateOne({ _id: business.placeId }, { isActive: false });
  res.json({ success: true, data: business });
};
