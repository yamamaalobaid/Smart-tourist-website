import { Request, Response } from 'express';
import User from '../models/User.mongo';
import Place from '../models/Place.mongo';
import Booking from '../models/Booking.mongo';
import Review from '../models/Review.mongo';
import Favorite from '../models/Favorite.mongo';
import Notification from '../models/Notification.mongo';

interface AdminRequest extends Request {
  user?: { _id?: unknown; id?: unknown };
}

const isApprovedPlaceImageUrl = (value: unknown) => {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return ['upload.wikimedia.org', 'commons.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname);
  } catch {
    return false;
  }
};

// --- User Management ---

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await User.find().select('-password');
    res.json({ success: true, data: users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUser = async (req: AdminRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (req.body.isActive !== undefined && typeof req.body.isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isActive must be a boolean' });
    }
    if (req.body.isActive === false && String(req.user?._id || req.user?.id) === id) {
      return res.status(409).json({ success: false, message: 'لا يمكنك تعطيل حسابك الإداري الحالي' });
    }
    const user = await User.findByIdAndUpdate(id, req.body, { new: true, runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- Place Management ---

export const getAllPlaces = async (req: Request, res: Response) => {
  try {
    console.log('@@@ [admin] Fetching all places...');
    const places = await Place.find();
    console.log(`@@@ [admin] Found ${places.length} places`);
    res.json({ success: true, data: places });
  } catch (error: any) {
    console.error('@@@ [admin] Error fetching places:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPlaceForAdmin = async (req: Request, res: Response) => {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) return res.status(404).json({ success: false, message: 'المكان غير موجود' });
    res.json({ success: true, data: place });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createPlace = async (req: Request, res: Response) => {
  try {
    if (!isApprovedPlaceImageUrl(req.body.featuredImage)) {
      return res.status(400).json({
        success: false,
        message: 'يجب استخدام صورة من Wikimedia Commons فقط حتى يبقى مصدر المكان موثقاً',
      });
    }
    const place = await Place.create({
      ...req.body,
      isActive: req.body.isActive !== false,
      isAdminManaged: true,
      isProviderBusiness: false,
    });
    res.status(201).json({ success: true, data: place });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePlace = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!isApprovedPlaceImageUrl(req.body.featuredImage)) {
      return res.status(400).json({
        success: false,
        message: 'يجب استخدام صورة من Wikimedia Commons فقط حتى يبقى مصدر المكان موثقاً',
      });
    }
    const previousPlace = await Place.findById(id).select('entryFee nameAr nameEn').lean();
    const place = await Place.findByIdAndUpdate(
      id,
      { ...req.body, isAdminManaged: true },
      { new: true, runValidators: true },
    );
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    const oldPrice = Number(previousPlace?.entryFee || 0);
    const newPrice = Number(place.entryFee || 0);
    if (oldPrice > 0 && newPrice > 0 && newPrice < oldPrice) {
      const favorites = await Favorite.find({ placeId: place._id }).select('userId').lean();
      const userIds = [...new Set(favorites.map((favorite: any) => String(favorite.userId)))];
      await Notification.insertMany(userIds.map((userId) => ({
        userId,
        type: 'alert',
        titleAr: 'انخفض سعر المكان',
        titleEn: 'Price drop',
        messageAr: `انخفض سعر ${place.nameAr || place.nameEn} من ${oldPrice} إلى ${newPrice}.`,
        messageEn: `The price for ${place.nameEn || place.nameAr} dropped from ${oldPrice} to ${newPrice}.`,
        data: { placeId: place._id, type: 'price_alert', oldPrice, newPrice, actionUrl: `/places/${place._id}` },
        isRead: false,
      })));
    }
    res.json({ success: true, data: place });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deletePlace = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const place = await Place.findByIdAndDelete(id);
    if (!place) return res.status(404).json({ success: false, message: 'Place not found' });
    res.json({ success: true, message: 'Place deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- Review Management ---

export const getAllReviews = async (req: Request, res: Response) => {
  try {
    const reviews = await Review.find().populate('userId', 'firstName lastName email').populate('placeId', 'nameAr nameEn');
    res.json({ success: true, data: reviews });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteReview = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const review = await Review.findByIdAndDelete(id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    res.json({ success: true, message: 'Review deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- Booking Management ---

export const getAllBookings = async (req: Request, res: Response) => {
  try {
    const bookings = await Booking.find().populate('userId', 'firstName lastName email').populate('placeId', 'nameAr nameEn');
    res.json({ success: true, data: bookings });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateBookingStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (status === 'completed') {
      const existing = await Booking.findById(id).select('paymentStatus');
      if (!existing || existing.paymentStatus !== 'paid') {
        return res.status(409).json({ success: false, message: 'لا يمكن إكمال الحجز قبل التحقق من الدفع' });
      }
    }
    const booking = await Booking.findByIdAndUpdate(id, { status }, { new: true });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, data: booking });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
