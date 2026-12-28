"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllBookings = exports.completeBooking = exports.confirmBooking = exports.cancelBooking = exports.updateBooking = exports.getBookingById = exports.getUserBookings = exports.createBooking = void 0;
const models_1 = require("../models");
const emailService_1 = __importDefault(require("../services/emailService"));
const BOOKABLE_CATEGORIES = new Set([
    'hotel', 'restaurant', 'taxi', 'tourist_transport', 'luggage_delivery',
    'tour_guide', 'car_rental', 'spa', 'activity', 'experience',
]);
const serializeBooking = (booking, place) => {
    var _a, _b, _c, _d;
    return ({
        id: ((_b = (_a = booking._id) === null || _a === void 0 ? void 0 : _a.toString) === null || _b === void 0 ? void 0 : _b.call(_a)) || booking.id,
        bookingNumber: booking.bookingNumber,
        placeId: ((_d = (_c = booking.placeId) === null || _c === void 0 ? void 0 : _c.toString) === null || _d === void 0 ? void 0 : _d.call(_c)) || booking.placeId,
        placeName: (place === null || place === void 0 ? void 0 : place.nameAr) || (place === null || place === void 0 ? void 0 : place.nameEn) || 'مكان سياحي',
        startDate: booking.startDate || booking.bookingDate,
        endDate: booking.endDate || booking.startDate || booking.bookingDate,
        bookingDate: booking.bookingDate,
        guests: booking.numberOfGuests,
        numberOfGuests: booking.numberOfGuests,
        totalPrice: booking.totalAmount,
        totalAmount: booking.totalAmount,
        currency: booking.currency,
        status: booking.status,
        serviceStatus: booking.serviceStatus || (booking.status === 'confirmed' ? 'accepted' : booking.status === 'completed' ? 'completed' : booking.status === 'cancelled' ? 'cancelled' : 'requested'),
        paymentStatus: booking.paymentStatus,
        paymentMethod: booking.paymentMethod,
        transactionId: booking.transactionId,
        notes: booking.specialRequests || '',
        specialRequests: booking.specialRequests,
        serviceDetails: booking.serviceDetails || {},
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        place: place ? {
            id: place._id,
            nameAr: place.nameAr,
            nameEn: place.nameEn,
            category: place.category,
            addressAr: place.addressAr,
            addressEn: place.addressEn,
            featuredImage: place.featuredImage,
            mainImage: null,
        } : undefined,
    });
};
// إنشاء حجز جديد
const createBooking = async (req, res) => {
    var _a, _b;
    try {
        const userId = req.user.id;
        const { placeId, serviceType = 'tour', bookingDate, startDate, endDate, numberOfGuests, guests, specialRequests, notes, serviceDetails, } = req.body;
        const normalizedStartDate = startDate || bookingDate;
        const normalizedEndDate = endDate || normalizedStartDate;
        const normalizedGuests = Number((_a = numberOfGuests !== null && numberOfGuests !== void 0 ? numberOfGuests : guests) !== null && _a !== void 0 ? _a : 1);
        const normalizedNotes = (_b = specialRequests !== null && specialRequests !== void 0 ? specialRequests : notes) !== null && _b !== void 0 ? _b : null;
        const normalizedServiceDetails = serviceDetails && typeof serviceDetails === 'object' && !Array.isArray(serviceDetails)
            ? serviceDetails
            : {};
        // التحقق من الحقول المطلوبة
        if (!placeId || !serviceType || !normalizedStartDate) {
            return res.status(400).json({
                success: false,
                message: 'المكان ونوع الخدمة وتاريخ الحجز مطلوبون',
            });
        }
        // التحقق من وجود المكان
        const place = await models_1.Place.findById(placeId);
        if (!place) {
            return res.status(404).json({
                success: false,
                message: 'المكان غير موجود',
            });
        }
        const canBook = place.bookingEnabled !== false && BOOKABLE_CATEGORIES.has(place.category.toLowerCase());
        if (!canBook) {
            return res.status(400).json({
                success: false,
                message: 'هذا المكان للزيارة المباشرة ولا يحتاج إلى حجز',
            });
        }
        // التحقق من تاريخ الحجز
        const bookingDateObj = new Date(normalizedStartDate);
        const endDateObj = new Date(normalizedEndDate);
        if (Number.isNaN(bookingDateObj.getTime()) || Number.isNaN(endDateObj.getTime())) {
            return res.status(400).json({
                success: false,
                message: 'تواريخ الحجز غير صالحة',
            });
        }
        if (endDateObj < bookingDateObj) {
            return res.status(400).json({
                success: false,
                message: 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية',
            });
        }
        if (bookingDateObj < new Date()) {
            return res.status(400).json({
                success: false,
                message: 'لا يمكن الحجز في تاريخ ماضي',
            });
        }
        if (!Number.isFinite(normalizedGuests) || normalizedGuests < 1) {
            return res.status(400).json({
                success: false,
                message: 'عدد الضيوف يجب أن يكون 1 على الأقل',
            });
        }
        // إنشاء رقم حجز فريد
        const bookingNumber = `DAM-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        // حساب السعر
        const nights = Math.max(1, Math.ceil((endDateObj.getTime() - bookingDateObj.getTime()) / (1000 * 60 * 60 * 24)));
        const baseAmount = place.entryFee || 0;
        const totalAmount = baseAmount * normalizedGuests * nights;
        // إنشاء الحجز
        const bookingData = {
            bookingNumber,
            userId,
            placeId,
            serviceType,
            startDate: bookingDateObj,
            endDate: endDateObj,
            bookingDate: bookingDateObj,
            numberOfGuests: normalizedGuests,
            totalAmount,
            currency: 'SYP',
            status: 'pending',
            serviceStatus: 'requested',
            paymentStatus: 'pending',
            specialRequests: normalizedNotes,
            serviceDetails: normalizedServiceDetails,
        };
        const booking = await models_1.Booking.create(bookingData);
        await models_1.Notification.create({
            userId,
            type: 'booking',
            titleAr: 'تم استلام طلب الحجز',
            titleEn: 'Booking request received',
            messageAr: `تم استلام طلبك رقم ${booking.bookingNumber} وسيتم مراجعته قريبًا.`,
            messageEn: `Your booking ${booking.bookingNumber} is awaiting review.`,
            data: { bookingId: booking._id },
        });
        // إرسال بريد التأكيد
        try {
            // استخدم as any للوصول إلى الدالة
            const emailSvc = emailService_1.default;
            if (emailSvc.sendBookingConfirmationEmail) {
                await emailSvc.sendBookingConfirmationEmail(req.user.email, {
                    bookingNumber: booking.bookingNumber,
                    placeName: place.nameAr,
                    bookingDate: booking.bookingDate,
                    totalAmount: booking.totalAmount,
                    currency: booking.currency,
                    serviceType: booking.serviceType,
                });
            }
            else {
                // استخدم البديل
                await emailService_1.default.sendNotificationEmail(req.user.email, 'تم تأكيد حجزك! ✅', `شكراً لحجزك في ${place.nameAr}. رقم حجزك هو ${booking.bookingNumber}.`, `/bookings/${booking.id}`);
            }
        }
        catch (emailError) {
            console.error('Failed to send booking confirmation email:', emailError);
        }
        res.status(201).json({
            success: true,
            message: 'تم إنشاء الحجز بنجاح',
            data: serializeBooking(booking.toObject(), place),
        });
    }
    catch (error) {
        console.error('Create booking error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء إنشاء الحجز',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.createBooking = createBooking;
// الحصول على حجوزات المستخدم
const getUserBookings = async (req, res) => {
    try {
        const userId = req.user.id;
        const { status, page = 1, limit = 10 } = req.query;
        const where = { userId };
        if (status) {
            where.status = status;
        }
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const offset = (pageNum - 1) * limitNum;
        const count = await models_1.Booking.countDocuments(where);
        const bookings = await models_1.Booking.find(where)
            .sort({ createdAt: -1 })
            .skip(offset)
            .limit(limitNum)
            .lean();
        const placeIds = bookings.map((booking) => booking.placeId);
        const places = await models_1.Place.find({ _id: { $in: placeIds } }).lean();
        const placeMap = new Map(places.map((p) => [p._id.toString(), p]));
        // تنسيق البيانات المرتجعة
        const formattedBookings = bookings.map((booking) => {
            const place = placeMap.get(booking.placeId.toString());
            return serializeBooking(booking, place);
        });
        res.json({
            success: true,
            count,
            pagination: {
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(count / limitNum),
                hasNextPage: pageNum < Math.ceil(count / limitNum),
                hasPrevPage: pageNum > 1,
            },
            data: formattedBookings,
        });
    }
    catch (error) {
        console.error('Get user bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب الحجوزات',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.getUserBookings = getUserBookings;
// الحصول على حجز محدد
const getBookingById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const booking = await models_1.Booking.findOne({ _id: id, userId }).lean();
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'الحجز غير موجود',
            });
        }
        res.json({
            success: true,
            data: serializeBooking(booking),
        });
    }
    catch (error) {
        console.error('Get booking by id error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب تفاصيل الحجز',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.getBookingById = getBookingById;
// تحديث الحجز (للمستخدم)
const updateBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { numberOfGuests, specialRequests } = req.body;
        const booking = await models_1.Booking.findOne({ _id: id, userId, status: 'pending' });
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'الحجز غير موجود أو غير قابل للتعديل',
            });
        }
        // التحقق من وقت التعديل (قبل 48 ساعة على الأقل)
        const bookingDate = new Date(booking.startDate || booking.bookingDate);
        const now = new Date();
        const hoursUntilBooking = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);
        if (hoursUntilBooking < 48) {
            return res.status(400).json({
                success: false,
                message: 'لا يمكن تعديل الحجز قبل أقل من 48 ساعة من الموعد',
            });
        }
        // تحديث البيانات
        const updateData = {};
        if (numberOfGuests !== undefined) {
            updateData.numberOfGuests = numberOfGuests;
            // إعادة حساب السعر إذا تغير عدد الضيوف
            if (booking.serviceType === 'hotel') {
                const place = await models_1.Place.findById(booking.placeId);
                if (place) {
                    updateData.totalAmount = (place.entryFee || 10000) * numberOfGuests;
                }
            }
        }
        if (specialRequests !== undefined) {
            updateData.specialRequests = specialRequests || null;
        }
        booking.set(updateData);
        await booking.save();
        res.json({
            success: true,
            message: 'تم تحديث الحجز بنجاح',
            data: serializeBooking(booking.toObject()),
        });
    }
    catch (error) {
        console.error('Update booking error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تحديث الحجز',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.updateBooking = updateBooking;
// إلغاء الحجز
const cancelBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { cancellationReason } = req.body;
        const booking = await models_1.Booking.findOne({
            _id: id,
            userId,
            status: { $in: ['pending', 'confirmed'] }
        });
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'الحجز غير موجود أو غير قابل للإلغاء',
            });
        }
        // التحقق من وقت الإلغاء (قبل 24 ساعة على الأقل)
        const bookingDate = new Date(booking.startDate || booking.bookingDate);
        const now = new Date();
        const hoursUntilBooking = (bookingDate.getTime() - now.getTime()) / (1000 * 60 * 60);
        if (hoursUntilBooking < 24) {
            return res.status(400).json({
                success: false,
                message: 'لا يمكن إلغاء الحجز قبل أقل من 24 ساعة من الموعد',
            });
        }
        // إلغاء الحجز
        const updateData = {
            status: 'cancelled',
            cancellationReason: cancellationReason || null,
            cancelledAt: new Date(),
        };
        Object.assign(booking, updateData);
        await booking.save();
        // إرسال بريد إلغاء الحجز
        try {
            const place = await models_1.Place.findById(booking.placeId);
            await emailService_1.default.sendNotificationEmail(req.user.email, 'تم إلغاء حجزك 🚫', `تم إلغاء حجزك رقم ${booking.bookingNumber} في ${(place === null || place === void 0 ? void 0 : place.nameAr) || 'المكان'}.`, `/bookings/${booking.id}`);
        }
        catch (emailError) {
            console.error('Failed to send cancellation email:', emailError);
        }
        res.json({
            success: true,
            message: 'تم إلغاء الحجز بنجاح',
            data: serializeBooking(booking.toObject()),
        });
    }
    catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء إلغاء الحجز',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.cancelBooking = cancelBooking;
// تأكيد الحجز (للمسؤولين أو عند الدفع)
const confirmBooking = async (req, res) => {
    var _a;
    try {
        const { id } = req.params;
        const { paymentMethod, transactionId } = req.body;
        const booking = await models_1.Booking.findById(id);
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'الحجز غير موجود',
            });
        }
        if (booking.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'الحجز غير قابل للتأكيد',
            });
        }
        // تأكيد الحجز
        const updateData = {
            status: 'confirmed',
            paymentStatus: 'paid',
            paymentMethod: paymentMethod || 'cash',
            transactionId: transactionId || null,
            confirmedAt: new Date(),
        };
        booking.set(updateData);
        await booking.save();
        // إرسال بريد التأكيد
        try {
            const place = await models_1.Place.findById(booking.placeId);
            // استخدم as any للوصول إلى user
            const bookingWithUser = booking;
            if (place && ((_a = bookingWithUser.user) === null || _a === void 0 ? void 0 : _a.email)) {
                await emailService_1.default.sendNotificationEmail(bookingWithUser.user.email, 'تم تأكيد حجزك! ✅', `تم تأكيد حجزك رقم ${booking.bookingNumber} في ${place.nameAr}.`, `/bookings/${booking.id}`);
            }
        }
        catch (emailError) {
            console.error('Failed to send confirmation email:', emailError);
        }
        res.json({
            success: true,
            message: 'تم تأكيد الحجز بنجاح',
            data: serializeBooking(booking.toObject()),
        });
    }
    catch (error) {
        console.error('Confirm booking error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تأكيد الحجز',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.confirmBooking = confirmBooking;
// إتمام الحجز (بعد الزيارة)
const completeBooking = async (req, res) => {
    try {
        const { id } = req.params;
        const booking = await models_1.Booking.findById(id);
        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'الحجز غير موجود',
            });
        }
        if (booking.status !== 'confirmed') {
            return res.status(400).json({
                success: false,
                message: 'الحجز غير قابل للإتمام',
            });
        }
        // التحقق من أن تاريخ الحجز قد مضى
        const bookingDate = new Date(booking.startDate || booking.bookingDate);
        const now = new Date();
        if (bookingDate > now) {
            return res.status(400).json({
                success: false,
                message: 'لا يمكن إتمام الحجز قبل تاريخه',
            });
        }
        // إتمام الحجز - استخدم as any لتجاوز مشكلة TypeScript
        const updateData = {
            status: 'completed',
            completedAt: new Date(),
        };
        booking.set(updateData);
        await booking.save();
        res.json({
            success: true,
            message: 'تم إتمام الحجز بنجاح',
            data: serializeBooking(booking.toObject()),
        });
    }
    catch (error) {
        console.error('Complete booking error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء إتمام الحجز',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.completeBooking = completeBooking;
// الحصول على جميع الحجوزات (للمسؤولين)
const getAllBookings = async (req, res) => {
    var _a, _b;
    try {
        const { status, page = 1, limit = 20, startDate, endDate, userId, placeId } = req.query;
        const where = {};
        if (status) {
            where.status = status;
        }
        if (userId) {
            where.userId = userId;
        }
        if (placeId) {
            where.placeId = placeId;
        }
        // فلترة حسب التاريخ
        if (startDate || endDate) {
            where.bookingDate = {};
            if (startDate) {
                where.bookingDate.$gte = new Date(startDate);
            }
            if (endDate) {
                where.bookingDate.$lte = new Date(endDate);
            }
        }
        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 20;
        const offset = (pageNum - 1) * limitNum;
        const count = await models_1.Booking.countDocuments(where);
        const bookings = await models_1.Booking.find(where)
            .sort({ createdAt: -1 })
            .skip(offset)
            .limit(limitNum)
            .lean();
        const userIds = bookings.map((b) => b.userId);
        const placeIds = bookings.map((b) => b.placeId);
        const users = await models_1.User.find({ _id: { $in: userIds } }).lean();
        const places = await models_1.Place.find({ _id: { $in: placeIds } }).lean();
        const userMap = new Map(users.map((u) => [u._id.toString(), u]));
        const placeMap = new Map(places.map((p) => [p._id.toString(), p]));
        const stats = {
            total: await models_1.Booking.countDocuments(),
            pending: await models_1.Booking.countDocuments({ status: 'pending' }),
            confirmed: await models_1.Booking.countDocuments({ status: 'confirmed' }),
            completed: await models_1.Booking.countDocuments({ status: 'completed' }),
            cancelled: await models_1.Booking.countDocuments({ status: 'cancelled' }),
            totalRevenue: ((_b = (_a = (await models_1.Booking.aggregate([
                { $match: { status: 'confirmed', paymentStatus: 'paid' } },
                { $group: { _id: null, sum: { $sum: '$totalAmount' } } }
            ]))) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.sum) || 0,
        };
        const formattedBookings = bookings.map((booking) => {
            var _a, _b;
            return ({
                ...booking,
                user: userMap.get((_a = booking.userId) === null || _a === void 0 ? void 0 : _a.toString()),
                place: placeMap.get((_b = booking.placeId) === null || _b === void 0 ? void 0 : _b.toString()),
            });
        });
        res.json({
            success: true,
            count,
            stats,
            pagination: {
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(count / limitNum),
            },
            data: formattedBookings,
        });
    }
    catch (error) {
        console.error('Get all bookings error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب الحجوزات',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.getAllBookings = getAllBookings;
