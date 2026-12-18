"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAnalyticsSummary = exports.recordEvent = void 0;
const AnalyticsEvent_mongo_1 = __importDefault(require("../models/AnalyticsEvent.mongo"));
const allowedEvents = new Set(['page_view', 'place_view', 'search', 'booking_started', 'booking_created', 'favorite_added', 'favorite_removed']);
const recordEvent = async (req, res) => {
    var _a;
    const { eventName, path, sessionId, metadata } = req.body || {};
    if (!eventName || !allowedEvents.has(eventName)) {
        return res.status(400).json({ success: false, message: 'نوع التحليلات غير صالح' });
    }
    if (metadata !== undefined && (typeof metadata !== 'object' || Array.isArray(metadata))) {
        return res.status(400).json({ success: false, message: 'بيانات التحليلات غير صالحة' });
    }
    await AnalyticsEvent_mongo_1.default.create({
        eventName,
        path: typeof path === 'string' ? path.slice(0, 300) : undefined,
        sessionId: typeof sessionId === 'string' ? sessionId.slice(0, 120) : undefined,
        userId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.id,
        metadata: metadata || {},
    });
    return res.status(202).json({ success: true });
};
exports.recordEvent = recordEvent;
const getAnalyticsSummary = async (_req, res) => {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const [events, uniqueUsers, topPaths, topEvents] = await Promise.all([
        AnalyticsEvent_mongo_1.default.countDocuments({ createdAt: { $gte: since } }),
        AnalyticsEvent_mongo_1.default.distinct('userId', { createdAt: { $gte: since }, userId: { $exists: true } }),
        AnalyticsEvent_mongo_1.default.aggregate([
            { $match: { createdAt: { $gte: since }, eventName: 'page_view', path: { $exists: true } } },
            { $group: { _id: '$path', count: { $sum: 1 } } },
            { $sort: { count: -1 } }, { $limit: 10 },
        ]),
        AnalyticsEvent_mongo_1.default.aggregate([
            { $match: { createdAt: { $gte: since } } },
            { $group: { _id: '$eventName', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]),
    ]);
    res.json({ success: true, data: { periodDays: 30, events, uniqueUsers: uniqueUsers.length, topPaths, topEvents } });
};
exports.getAnalyticsSummary = getAnalyticsSummary;
