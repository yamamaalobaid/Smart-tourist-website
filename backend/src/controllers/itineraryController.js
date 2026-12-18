"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addItemToDay = exports.addDayToItinerary = exports.likeItinerary = exports.shareItinerary = exports.copyItinerary = exports.deleteItinerary = exports.updateItinerary = exports.getItinerary = exports.getPublicItineraries = exports.getUserItineraries = exports.createItinerary = void 0;
const models_1 = require("../models");
// Minimal itinerary controller for MongoDB migration
const createItinerary = async (req, res) => {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const { titleAr, startDate, endDate } = req.body;
        if (!userId || !titleAr || !startDate || !endDate) {
            return res.status(400).json({ success: false, message: 'missing required fields' });
        }
        const itinerary = await models_1.Itinerary.create({
            userId,
            titleAr,
            titleEn: req.body.titleEn || null,
            descriptionAr: req.body.descriptionAr || null,
            descriptionEn: req.body.descriptionEn || null,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            isPublic: req.body.isPublic || false,
            likesCount: 0,
            viewsCount: 0,
        });
        res.status(201).json({ success: true, data: itinerary });
    }
    catch (error) {
        console.error('createItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.createItinerary = createItinerary;
const getUserItineraries = async (req, res) => {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        if (!userId)
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        const filter = { userId };
        if (req.query.isPublic !== undefined)
            filter.isPublic = String(req.query.isPublic) === 'true';
        const count = await models_1.Itinerary.countDocuments(filter);
        const itineraries = await models_1.Itinerary.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean();
        res.json({ success: true, count, data: itineraries, pagination: { page, limit, totalPages: Math.ceil(count / limit) } });
    }
    catch (error) {
        console.error('getUserItineraries:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.getUserItineraries = getUserItineraries;
const getPublicItineraries = async (req, res) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const search = req.query.search;
        const filter = { isPublic: true };
        if (search) {
            const regex = new RegExp(search, 'i');
            filter.$or = [
                { titleAr: regex },
                { titleEn: regex },
                { descriptionAr: regex },
                { descriptionEn: regex },
            ];
        }
        const count = await models_1.Itinerary.countDocuments(filter);
        const itineraries = await models_1.Itinerary.find(filter)
            .populate('userId', 'firstName lastName avatarUrl')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();
        res.json({ success: true, count, data: itineraries, pagination: { page, limit, totalPages: Math.ceil(count / limit) } });
    }
    catch (error) {
        console.error('getPublicItineraries:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.getPublicItineraries = getPublicItineraries;
const getItinerary = async (req, res) => {
    try {
        const { id } = req.params;
        const itinerary = await models_1.Itinerary.findById(id)
            .populate('userId', 'firstName lastName avatarUrl')
            .lean();
        if (!itinerary)
            return res.status(404).json({ success: false, message: 'Itinerary not found' });
        const days = await models_1.ItineraryDay.find({ itineraryId: id }).sort({ dayNumber: 1 }).lean();
        const dayIds = days.map((day) => day._id);
        const items = dayIds.length
            ? await models_1.ItineraryItem.find({ itineraryDayId: { $in: dayIds } })
                .populate('placeId', 'nameAr nameEn category featuredImage')
                .sort({ orderIndex: 1 })
                .lean()
            : [];
        const itemsByDay = {};
        items.forEach((item) => {
            const dayId = String(item.itineraryDayId);
            if (!itemsByDay[dayId])
                itemsByDay[dayId] = [];
            itemsByDay[dayId].push(item);
        });
        const daysWithItems = days.map((day) => ({
            ...day,
            items: itemsByDay[String(day._id)] || [],
        }));
        res.json({ success: true, data: { ...itinerary, days: daysWithItems } });
    }
    catch (error) {
        console.error('getItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.getItinerary = getItinerary;
const updateItinerary = async (req, res) => {
    var _a;
    try {
        const { id } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const updates = req.body;
        const itinerary = await models_1.Itinerary.findOneAndUpdate({ _id: id, userId }, updates, { new: true }).lean();
        if (!itinerary)
            return res.status(404).json({ success: false, message: 'Itinerary not found' });
        res.json({ success: true, data: itinerary });
    }
    catch (error) {
        console.error('updateItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.updateItinerary = updateItinerary;
const deleteItinerary = async (req, res) => {
    var _a;
    try {
        const { id } = req.params;
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.id;
        const itinerary = await models_1.Itinerary.findOneAndDelete({ _id: id, userId });
        if (!itinerary)
            return res.status(404).json({ success: false, message: 'Itinerary not found' });
        // Delete associated days and items
        await models_1.ItineraryDay.deleteMany({ itineraryId: id });
        await models_1.ItineraryItem.deleteMany({ itineraryId: id });
        res.json({ success: true, message: 'Itinerary deleted' });
    }
    catch (error) {
        console.error('deleteItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.deleteItinerary = deleteItinerary;
const copyItinerary = async (req, res) => {
    var _a;
    try {
        const { id } = req.params;
        const src = await models_1.Itinerary.findById(id);
        if (!src)
            return res.status(404).json({ success: false, message: 'Not found' });
        const copy = await models_1.Itinerary.create({ ...src, userId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.id, likesCount: 0, viewsCount: 0, _id: undefined });
        res.status(201).json({ success: true, data: copy });
    }
    catch (error) {
        console.error('copyItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.copyItinerary = copyItinerary;
const shareItinerary = async (req, res) => {
    try {
        const { id } = req.params;
        const itinerary = await models_1.Itinerary.findByIdAndUpdate(id, { isPublic: true }, { new: true }).lean();
        if (!itinerary)
            return res.status(404).json({ success: false, message: 'Itinerary not found' });
        res.json({ success: true, data: itinerary });
    }
    catch (error) {
        console.error('shareItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.shareItinerary = shareItinerary;
const likeItinerary = async (req, res) => {
    try {
        const { id } = req.params;
        const itinerary = await models_1.Itinerary.findByIdAndUpdate(id, { $inc: { likesCount: 1 } }, { new: true }).lean();
        if (!itinerary)
            return res.status(404).json({ success: false, message: 'Itinerary not found' });
        res.json({ success: true, data: itinerary });
    }
    catch (error) {
        console.error('likeItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.likeItinerary = likeItinerary;
const addDayToItinerary = async (req, res) => {
    try {
        const { id: itineraryId } = req.params;
        const { dayNumber, date } = req.body;
        const day = await models_1.ItineraryDay.create({
            itineraryId,
            dayNumber,
            date: new Date(date),
        });
        res.status(201).json({ success: true, data: day });
    }
    catch (error) {
        console.error('addDayToItinerary:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.addDayToItinerary = addDayToItinerary;
const addItemToDay = async (req, res) => {
    try {
        const { dayId } = req.params;
        const { placeId, startTime, endTime, transportMode, notes, orderIndex } = req.body;
        const day = await models_1.ItineraryDay.findById(dayId);
        if (!day)
            return res.status(404).json({ success: false, message: 'Itinerary day not found' });
        const item = await models_1.ItineraryItem.create({
            itineraryDayId: day._id,
            placeId,
            startTime,
            endTime,
            transportMode,
            notes,
            orderIndex,
        });
        res.status(201).json({ success: true, data: item });
    }
    catch (error) {
        console.error('addItemToDay:', error);
        res.status(500).json({ success: false, message: 'Server error', error: error.message });
    }
};
exports.addItemToDay = addItemToDay;
