"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateBusinessStatus = exports.listBusinesses = exports.updateOwnBooking = exports.getOwnBookings = exports.updateOwnBusiness = exports.registerBusiness = exports.getOwnBusiness = void 0;
const models_1 = require("../models");
const businessPayload = (body) => ({
    nameAr: body.nameAr, nameEn: body.nameEn, descriptionAr: body.descriptionAr, descriptionEn: body.descriptionEn,
    category: body.category, addressAr: body.addressAr, addressEn: body.addressEn, phone: body.phone,
    email: body.email, website: body.website, latitude: body.latitude ? Number(body.latitude) : undefined,
    longitude: body.longitude ? Number(body.longitude) : undefined, serviceDetails: body.serviceDetails || {},
});
const getOwnBusiness = async (req, res) => {
    const business = await models_1.Business.findOne({ ownerId: req.user.id }).populate('placeId');
    res.json({ success: true, data: business });
};
exports.getOwnBusiness = getOwnBusiness;
const registerBusiness = async (req, res) => {
    try {
        const data = businessPayload(req.body);
        if (!data.nameAr || !data.nameEn || !data.category)
            return res.status(400).json({ success: false, message: 'Business names and category are required' });
        const existing = await models_1.Business.findOne({ ownerId: req.user.id });
        if (existing) {
            if (existing.status === 'approved')
                return res.status(409).json({ success: false, message: 'Approved business cannot be replaced' });
            Object.assign(existing, data, { status: 'pending', rejectionReason: undefined });
            await existing.save();
            return res.json({ success: true, data: existing });
        }
        const business = await models_1.Business.create({ ...data, ownerId: req.user.id });
        res.status(201).json({ success: true, data: business });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.registerBusiness = registerBusiness;
const updateOwnBusiness = async (req, res) => {
    try {
        const data = businessPayload(req.body);
        if (!data.nameAr || !data.nameEn || !data.category) {
            return res.status(400).json({ success: false, message: 'Business names and category are required' });
        }
        const business = await models_1.Business.findOneAndUpdate({ ownerId: req.user.id }, data, { new: true, runValidators: true });
        if (!business)
            return res.status(404).json({ success: false, message: 'Business profile not found' });
        if (business.placeId) {
            await models_1.Place.updateOne({ _id: business.placeId }, {
                nameAr: business.nameAr, nameEn: business.nameEn,
                descriptionAr: business.descriptionAr, descriptionEn: business.descriptionEn,
                category: business.category, addressAr: business.addressAr, addressEn: business.addressEn,
                contactPhone: business.phone, contactEmail: business.email, website: business.website,
                latitude: business.latitude, longitude: business.longitude,
                serviceDetails: business.serviceDetails,
            });
        }
        res.json({ success: true, data: business });
    }
    catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
exports.updateOwnBusiness = updateOwnBusiness;
const getOwnBookings = async (req, res) => {
    const businesses = await models_1.Business.find({ ownerId: req.user.id }).select('placeId');
    const placeIds = businesses.map((b) => b.placeId).filter(Boolean);
    const bookings = await models_1.Booking.find({ placeId: { $in: placeIds } })
        .sort({ createdAt: -1 }).populate('userId', 'firstName lastName email phone').populate('placeId', 'nameAr nameEn category');
    res.json({ success: true, data: bookings });
};
exports.getOwnBookings = getOwnBookings;
const updateOwnBooking = async (req, res) => {
    const allowedStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ success: false, message: 'Invalid booking status' });
    }
    const businesses = await models_1.Business.find({ ownerId: req.user.id }).select('placeId');
    const placeIds = businesses.map((b) => b.placeId).filter(Boolean);
    const serviceStatuses = ['requested', 'accepted', 'driver_assigned', 'picked_up', 'in_transit', 'delivered', 'approved', 'active', 'returned', 'completed', 'cancelled'];
    if (req.body.serviceStatus && !serviceStatuses.includes(req.body.serviceStatus)) {
        return res.status(400).json({ success: false, message: 'Invalid service status' });
    }
    const booking = await models_1.Booking.findOneAndUpdate({ _id: req.params.id, placeId: { $in: placeIds } }, {
        status: req.body.status,
        ...(req.body.serviceStatus ? { serviceStatus: req.body.serviceStatus } : {}),
        ...(req.body.status === 'confirmed' ? { confirmedAt: new Date() } : {}),
        ...(req.body.status === 'completed' ? { completedAt: new Date() } : {}),
        ...(req.body.status === 'cancelled' ? { cancelledAt: new Date() } : {}),
    }, { new: true });
    if (!booking)
        return res.status(404).json({ success: false, message: 'Booking not found' });
    await models_1.Notification.create({
        userId: booking.userId,
        type: 'booking',
        titleAr: req.body.status === 'confirmed' ? 'تم تأكيد حجزك' : req.body.status === 'cancelled' ? 'تم إلغاء الحجز' : 'تم تحديث حالة الحجز',
        titleEn: req.body.status === 'confirmed' ? 'Booking confirmed' : req.body.status === 'cancelled' ? 'Booking cancelled' : 'Booking updated',
        messageAr: `تم تحديث حالة الحجز ${booking.bookingNumber}.`,
        messageEn: `The status of booking ${booking.bookingNumber} was updated.`,
        data: { bookingId: booking._id, status: booking.status, serviceStatus: booking.serviceStatus },
    });
    res.json({ success: true, data: booking });
};
exports.updateOwnBooking = updateOwnBooking;
const listBusinesses = async (_req, res) => {
    const businesses = await models_1.Business.find().populate('ownerId', 'firstName lastName email phone').sort({ createdAt: -1 });
    res.json({ success: true, data: businesses });
};
exports.listBusinesses = listBusinesses;
const updateBusinessStatus = async (req, res) => {
    const { status, rejectionReason } = req.body;
    if (!['pending', 'approved', 'rejected', 'suspended'].includes(status))
        return res.status(400).json({ success: false, message: 'Invalid status' });
    const business = await models_1.Business.findByIdAndUpdate(req.params.id, { status, rejectionReason: status === 'rejected' ? rejectionReason : undefined }, { new: true });
    if (!business)
        return res.status(404).json({ success: false, message: 'Business not found' });
    if (status === 'approved') {
        let place = business.placeId ? await models_1.Place.findById(business.placeId) : null;
        if (!place) {
            place = await models_1.Place.create({
                nameAr: business.nameAr, nameEn: business.nameEn, descriptionAr: business.descriptionAr,
                descriptionEn: business.descriptionEn, category: business.category, addressAr: business.addressAr,
                addressEn: business.addressEn, contactPhone: business.phone, contactEmail: business.email,
                website: business.website, latitude: business.latitude, longitude: business.longitude,
                providerBusinessId: business._id, isProviderBusiness: true, isActive: true,
                serviceDetails: business.serviceDetails,
            });
            business.placeId = place._id;
            await business.save();
        }
        else {
            await models_1.Place.updateOne({ _id: place._id }, {
                nameAr: business.nameAr, nameEn: business.nameEn,
                descriptionAr: business.descriptionAr, descriptionEn: business.descriptionEn,
                category: business.category, addressAr: business.addressAr, addressEn: business.addressEn,
                contactPhone: business.phone, contactEmail: business.email, website: business.website,
                latitude: business.latitude, longitude: business.longitude,
                serviceDetails: business.serviceDetails, isProviderBusiness: true, isActive: true,
            });
        }
    }
    else if (business.placeId)
        await models_1.Place.updateOne({ _id: business.placeId }, { isActive: false });
    res.json({ success: true, data: business });
};
exports.updateBusinessStatus = updateBusinessStatus;
