"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTimeMirror = exports.evaluateItinerary = exports.generateItinerary = exports.convertCurrency = exports.searchHotels = exports.getPersonalRecommendations = exports.getAnalyticsReport = exports.cancelServiceRequest = exports.getUserServiceRequests = exports.getLuggageRequests = exports.trackLuggage = exports.requestLuggageDelivery = exports.getRequiredVaccinations = exports.getMedicationSchedules = exports.addMedicationSchedule = exports.getNearbyHealthFacilities = exports.bookTransport = exports.getTransportOptions = exports.airportPickupOrder = exports.searchShopping = exports.getEmergencyCallLink = exports.getEmergencyInfo = void 0;
const models_1 = require("../models");
const ReferenceData_mongo_1 = __importDefault(require("../models/ReferenceData.mongo"));
const emergencyData = {
    default: {
        police: '112',
        ambulance: '123',
        fire: '180',
        embassy: '00961 1 XXXXXX',
        medicalTips: 'احمل دائمًا نسخة من وصفة الدواء في حالة الطوارئ.',
        languages: ['Arabic', 'English'],
    },
    "syria": {
        police: '112',
        ambulance: '113',
        fire: '115',
        embassy: '00963 11 222 333',
        medicalTips: 'استخدم مياه معقمة وابقى معك أدوية الحساسية.',
        languages: ['Arabic'],
    },
};
const getEmergencyInfo = async (req, res) => {
    const country = (req.query.country || 'default').toLowerCase();
    const stored = await ReferenceData_mongo_1.default.findOne({ type: 'emergency', key: country, isActive: true }).lean();
    const data = (stored === null || stored === void 0 ? void 0 : stored.data) || emergencyData[country] || emergencyData.default;
    if (!stored)
        await ReferenceData_mongo_1.default.findOneAndUpdate({ type: 'emergency', key: country }, { data, isActive: true }, { upsert: true, setDefaultsOnInsert: true });
    return res.json({ success: true, data });
};
exports.getEmergencyInfo = getEmergencyInfo;
const getEmergencyCallLink = async (req, res) => {
    const type = (req.query.type || 'ambulance').toLowerCase();
    const country = (req.query.country || 'default').toLowerCase();
    const stored = await ReferenceData_mongo_1.default.findOne({ type: 'emergency', key: country, isActive: true }).lean();
    const data = (stored === null || stored === void 0 ? void 0 : stored.data) || emergencyData[country] || emergencyData.default;
    if (!stored)
        await ReferenceData_mongo_1.default.findOneAndUpdate({ type: 'emergency', key: country }, { data, isActive: true }, { upsert: true, setDefaultsOnInsert: true });
    const number = data[type] || data.ambulance;
    return res.json({ success: true, data: { type, number, telLink: `tel:${number}` } });
};
exports.getEmergencyCallLink = getEmergencyCallLink;
const searchShopping = async (req, res) => {
    const product = (req.query.product || '').toLowerCase();
    const defaults = [
        { id: 1, name: 'مطرقة خشبية', type: 'gift', available: true, shop: 'Souk Damascus' },
        { id: 2, name: 'عطر زيت الورد', type: 'perfume', available: true, shop: 'Old Bazaar' },
        { id: 3, name: 'مسبحة عقيق', type: 'jewelry', available: false, shop: 'Khan Asaad' },
    ];
    const stored = await ReferenceData_mongo_1.default.find({ type: 'shopping', isActive: true }).sort({ key: 1 }).lean();
    const items = stored.length ? stored.map((item) => item.data) : defaults;
    if (!stored.length)
        await ReferenceData_mongo_1.default.insertMany(defaults.map((data) => ({ type: 'shopping', key: String(data.id), data, isActive: true })));
    const found = product ? items.filter((item) => String(item.name).toLowerCase().includes(product)) : items;
    return res.json({ success: true, data: found });
};
exports.searchShopping = searchShopping;
const airportPickupOrder = async (req, res) => {
    const { products, pickupAirport, hotel } = req.body;
    if (!products || !Array.isArray(products) || products.length === 0) {
        return res.status(400).json({ success: false, message: 'يرجى إدخال المنتجات المطلوبة' });
    }
    const request = await models_1.ServiceRequest.create({
        requestType: 'shopping',
        userId: req.user.id,
        status: 'pending',
        details: { products, pickupAirport, hotel },
    });
    return res.status(201).json({
        success: true,
        message: 'تم استلام طلب التسوق للمطار',
        data: { orderId: request._id.toString(), products, pickupAirport, hotel, status: request.status },
    });
};
exports.airportPickupOrder = airportPickupOrder;
const getTransportOptions = async (req, res) => {
    const stored = await ReferenceData_mongo_1.default.find({ type: 'transport', isActive: true }).sort({ key: 1 }).lean();
    const options = stored.length ? stored.map((item) => item.data) : [
        { provider: 'Uber', eta: '3 min', cost: '40-50 SAR', type: 'ride-share' },
        { provider: 'Careem', eta: '4 min', cost: '35-45 SAR', type: 'ride-share' },
        { provider: 'Local Taxi', eta: '2 min', cost: '45-55 SAR', type: 'taxi' },
        { provider: 'City Bus', eta: '10 min', cost: '5 SAR', type: 'bus' },
    ];
    if (!stored.length)
        await ReferenceData_mongo_1.default.insertMany(options.map((data, index) => ({ type: 'transport', key: `default-${index + 1}`, data, isActive: true })));
    return res.json({ success: true, data: options });
};
exports.getTransportOptions = getTransportOptions;
const bookTransport = async (req, res) => {
    const { provider, pickupAddress, destination } = req.body;
    if (!provider || !pickupAddress || !destination) {
        return res.status(400).json({ success: false, message: 'بيانات الحجز ناقصة' });
    }
    const request = await models_1.ServiceRequest.create({
        requestType: 'transport',
        userId: req.user.id,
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
            eta: '5 min',
        },
    });
};
exports.bookTransport = bookTransport;
const getNearbyHealthFacilities = async (req, res) => {
    const stored = await ReferenceData_mongo_1.default.find({ type: 'health_facility', isActive: true }).sort({ key: 1 }).lean();
    const places = stored.length ? stored.map((item) => item.data) : [
        { name: 'مستشفى المدينة', type: 'hospital', insuranceAccepted: true, distance: '1.2km' },
        { name: 'صيدلية العام', type: 'pharmacy', insuranceAccepted: true, distance: '0.8km' },
        { name: 'عيادة السياح', type: 'clinic', insuranceAccepted: false, distance: '2km' },
    ];
    if (!stored.length)
        await ReferenceData_mongo_1.default.insertMany(places.map((data, index) => ({ type: 'health_facility', key: `default-${index + 1}`, data, isActive: true })));
    return res.json({ success: true, data: places });
};
exports.getNearbyHealthFacilities = getNearbyHealthFacilities;
const addMedicationSchedule = async (req, res) => {
    const { medicationName, dosage, schedule } = req.body;
    if (!medicationName || !dosage || !schedule) {
        return res.status(400).json({ success: false, message: 'بيانات الدواء غير مكتملة' });
    }
    const record = await models_1.MedicationSchedule.create({
        userId: req.user.id,
        medicationName,
        dosage,
        schedule,
        timezone: req.body.timezone || 'UTC',
    });
    return res.status(201).json({ success: true, message: 'تم إضافة جدول الدواء', data: record });
};
exports.addMedicationSchedule = addMedicationSchedule;
const getMedicationSchedules = async (req, res) => {
    const data = await models_1.MedicationSchedule.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data });
};
exports.getMedicationSchedules = getMedicationSchedules;
const getRequiredVaccinations = async (req, res) => {
    const dest = (req.query.dest || 'unknown').toLowerCase();
    const data = {
        syria: [{ name: 'الحصبة', recommended: true }, { name: 'التهاب الكبد أ', recommended: true }],
        egypt: [{ name: 'شلل الأطفال', recommended: true }, { name: 'حمى التيفوئيد', recommended: true }],
        default: [{ name: 'إنفلونزا', recommended: false }],
    };
    const stored = await ReferenceData_mongo_1.default.findOne({ type: 'vaccination', key: dest, isActive: true }).lean();
    const storedItems = (stored === null || stored === void 0 ? void 0 : stored.data) && typeof stored.data === 'object' && 'items' in stored.data
        ? stored.data.items
        : undefined;
    const result = Array.isArray(storedItems) ? storedItems : data[dest] || data.default;
    if (!stored)
        await ReferenceData_mongo_1.default.findOneAndUpdate({ type: 'vaccination', key: dest }, { data: { items: result }, isActive: true }, { upsert: true, setDefaultsOnInsert: true });
    return res.json({ success: true, data: result });
};
exports.getRequiredVaccinations = getRequiredVaccinations;
const requestLuggageDelivery = async (req, res) => {
    const { from, to } = req.body;
    if (!from || !to) {
        return res.status(400).json({ success: false, message: 'يرجى تقديم معلومات موقع الاستلام والتسليم' });
    }
    const record = await models_1.ServiceRequest.create({
        requestType: 'luggage',
        userId: req.user.id,
        status: 'pending',
        details: { from, to },
    });
    return res.status(201).json({ success: true, data: { id: record._id.toString(), userId: record.userId, from, to, status: record.status, createdAt: record.createdAt }, message: 'تم طلب خدمة نقل الأمتعة' });
};
exports.requestLuggageDelivery = requestLuggageDelivery;
const trackLuggage = async (req, res) => {
    const { id } = req.params;
    const record = await models_1.ServiceRequest.findOne({ _id: id, requestType: 'luggage', userId: req.user.id });
    if (!record) {
        return res.status(404).json({ success: false, message: 'طلب الأمتعة غير موجود' });
    }
    return res.json({ success: true, data: { id: record._id.toString(), userId: record.userId, from: record.details.from, to: record.details.to, status: record.status, createdAt: record.createdAt } });
};
exports.trackLuggage = trackLuggage;
const getLuggageRequests = async (req, res) => {
    const records = await models_1.ServiceRequest.find({ userId: req.user.id, requestType: 'luggage' }).sort({ createdAt: -1 }).lean();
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
exports.getLuggageRequests = getLuggageRequests;
const getUserServiceRequests = async (req, res) => {
    const records = await models_1.ServiceRequest.find({ userId: req.user.id })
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
exports.getUserServiceRequests = getUserServiceRequests;
const cancelServiceRequest = async (req, res) => {
    const request = await models_1.ServiceRequest.findOneAndUpdate({ _id: req.params.id, userId: req.user.id, status: 'pending' }, { status: 'cancelled' }, { new: true });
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
exports.cancelServiceRequest = cancelServiceRequest;
const getAnalyticsReport = async (req, res) => {
    const range = (req.query.range || 'monthly').toLowerCase();
    const since = new Date();
    since.setDate(since.getDate() - (range === 'yearly' ? 365 : 30));
    const userId = req.user.id;
    const [bookings, reviewsWritten, events] = await Promise.all([
        models_1.Booking.find({ userId, createdAt: { $gte: since } }).select('totalAmount placeId').lean(),
        models_1.Review.countDocuments({ userId, createdAt: { $gte: since } }),
        models_1.AnalyticsEvent.countDocuments({ userId, createdAt: { $gte: since } }),
    ]);
    const report = {
        range,
        expenses: bookings.reduce((sum, booking) => sum + (booking.totalAmount || 0), 0),
        placesVisited: new Set(bookings.map((booking) => booking.placeId.toString())).size,
        reviewsWritten,
        events,
    };
    return res.json({ success: true, data: report });
};
exports.getAnalyticsReport = getAnalyticsReport;
const getPersonalRecommendations = async (req, res) => {
    const visited = await models_1.Booking.find({ userId: req.user.id }).distinct('placeId');
    const data = await models_1.Place.find({ _id: { $nin: visited }, isActive: true }).sort({ averageRating: -1 }).limit(5).select('nameAr category averageRating').lean();
    return res.json({
        success: true,
        data: data.map((place) => ({ id: place._id.toString(), name: place.nameAr, category: place.category, reason: 'مقترح بناءً على تقييم المكان ونشاطك السابق' })),
    });
};
exports.getPersonalRecommendations = getPersonalRecommendations;
const searchHotels = async (req, res) => {
    try {
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        const minRating = Number(req.query.minRating || 0);
        const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
        const filter = {
            category: { $in: ['hotel', 'hotels'] },
            isActive: { $ne: false },
            averageRating: { $gte: Number.isFinite(minRating) ? minRating : 0 },
        };
        if (maxPrice !== undefined && Number.isFinite(maxPrice))
            filter.entryFee = { $lte: maxPrice };
        if (search) {
            const query = new RegExp(search, 'i');
            filter.$or = [{ nameAr: query }, { nameEn: query }, { addressAr: query }, { addressEn: query }];
        }
        const hotels = await models_1.Place.find(filter)
            .sort({ averageRating: -1, totalReviews: -1 })
            .limit(Math.min(Number(req.query.limit) || 20, 50))
            .lean();
        return res.json({ success: true, data: hotels });
    }
    catch (error) {
        console.error('Hotel search error:', error);
        return res.status(500).json({ success: false, message: 'تعذر البحث عن الفنادق' });
    }
};
exports.searchHotels = searchHotels;
const currencyRates = {
    USD: 1,
    EUR: 0.92,
    SYP: 13000,
    SAR: 3.75,
    AED: 3.67,
    TRY: 34,
};
const convertCurrency = async (req, res) => {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const amount = Number((_b = (_a = req.body) === null || _a === void 0 ? void 0 : _a.amount) !== null && _b !== void 0 ? _b : req.query.amount);
    const from = String((_e = (_d = (_c = req.body) === null || _c === void 0 ? void 0 : _c.from) !== null && _d !== void 0 ? _d : req.query.from) !== null && _e !== void 0 ? _e : '').toUpperCase();
    const to = String((_h = (_g = (_f = req.body) === null || _f === void 0 ? void 0 : _f.to) !== null && _g !== void 0 ? _g : req.query.to) !== null && _h !== void 0 ? _h : '').toUpperCase();
    if (!Number.isFinite(amount) || amount < 0 || !currencyRates[from] || !currencyRates[to]) {
        return res.status(400).json({ success: false, message: 'المبلغ أو رمز العملة غير صالح' });
    }
    const result = (amount / currencyRates[from]) * currencyRates[to];
    return res.json({
        success: true,
        data: { amount, from, to, result: Number(result.toFixed(2)), rate: currencyRates[to] / currencyRates[from], supportedCurrencies: Object.keys(currencyRates) },
    });
};
exports.convertCurrency = convertCurrency;
const generateItinerary = async (req, res) => {
    var _a, _b, _c;
    try {
        const days = Math.min(Math.max(Number((_a = req.body) === null || _a === void 0 ? void 0 : _a.days) || 1, 1), 14);
        const interests = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.interests) ? req.body.interests.filter(Boolean) : [];
        const budget = ((_c = req.body) === null || _c === void 0 ? void 0 : _c.budget) !== undefined ? Number(req.body.budget) : undefined;
        const filter = { isActive: { $ne: false } };
        if (interests.length)
            filter.category = { $in: interests };
        if (budget !== undefined && Number.isFinite(budget))
            filter.entryFee = { $lte: budget };
        const places = await models_1.Place.find(filter).sort({ averageRating: -1, totalReviews: -1 }).limit(days * 4).lean();
        const selected = places.length ? places : await models_1.Place.find({ isActive: { $ne: false } }).sort({ averageRating: -1 }).limit(days * 4).lean();
        const plan = Array.from({ length: days }, (_, index) => ({
            dayNumber: index + 1,
            places: selected.slice(index * 4, (index + 1) * 4),
        })).filter((day) => day.places.length > 0);
        return res.json({ success: true, data: { days: plan, objectiveScore: Math.round((plan.length / days) * 100), criteria: { interests, budget } } });
    }
    catch (error) {
        console.error('Itinerary generation error:', error);
        return res.status(500).json({ success: false, message: 'تعذر إنشاء خطة الرحلة' });
    }
};
exports.generateItinerary = generateItinerary;
const evaluateItinerary = async (req, res) => {
    var _a, _b;
    const goals = ((_a = req.body) === null || _a === void 0 ? void 0 : _a.goals) || {};
    const itinerary = Array.isArray((_b = req.body) === null || _b === void 0 ? void 0 : _b.days) ? req.body.days : [];
    const places = itinerary.flatMap((day) => Array.isArray(day === null || day === void 0 ? void 0 : day.places) ? day.places : []);
    const categoryGoal = Array.isArray(goals.interests) ? goals.interests : [];
    const matching = categoryGoal.length ? places.filter((place) => categoryGoal.includes(place.category)).length : places.length;
    const budget = Number(goals.budget);
    const totalCost = places.reduce((sum, place) => sum + (Number(place.entryFee) || 0), 0);
    const budgetMet = !Number.isFinite(budget) || totalCost <= budget;
    const score = places.length ? Math.round(((matching / places.length) * 70) + (budgetMet ? 30 : 0)) : 0;
    return res.json({ success: true, data: { score, totalPlaces: places.length, matchingPlaces: matching, totalCost, budgetMet, goals } });
};
exports.evaluateItinerary = evaluateItinerary;
const getTimeMirror = async (req, res) => {
    const placeId = req.params.placeId;
    const year = Number(req.query.year || 1970);
    const archives = {
        '1': {
            name: 'قلعة دمشق',
            current: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Damascus_Citadel_10.jpg',
            historical: 'https://upload.wikimedia.org/wikipedia/commons/b/b7/Citadel_of_Damascus_1881.jpg',
        },
        '2': {
            name: 'سوق الحميدية',
            current: 'https://upload.wikimedia.org/wikipedia/commons/4/45/Al-Hamidiyah_Souq_02.jpg',
            historical: 'https://upload.wikimedia.org/wikipedia/commons/4/45/Al-Hamidiyah_Souq_02.jpg',
        },
        '3': {
            name: 'الجامع الأموي',
            current: 'https://upload.wikimedia.org/wikipedia/commons/6/68/Syria%2C_Damascus%2C_The_Umayyad_Mosque.jpg',
            historical: 'https://upload.wikimedia.org/wikipedia/commons/1/1a/Damascus%2C_Umayyad_Mosque_%286368698875%29.jpg',
        },
        '4': {
            name: 'ساحة المرجة',
            current: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Marjeh_square_2009.jpg',
            historical: 'https://upload.wikimedia.org/wikipedia/commons/4/4f/Marjeh%2C_het_plein_der_martelaren%2C_Bestanddeelnr_255-5841.jpg',
        },
    };
    const archive = archives[placeId] || archives['1'];
    return res.json({
        success: true,
        data: {
            placeId,
            year,
            currentImage: archive.current,
            historicalImage: archive.historical,
            description: `مقارنة صور واقعية لـ ${archive.name} بين الحاضر وأرشيف عام ${year}.`,
        },
    });
};
exports.getTimeMirror = getTimeMirror;
