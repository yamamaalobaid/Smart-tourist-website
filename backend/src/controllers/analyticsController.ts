import { Request, Response } from 'express';
import AnalyticsEvent from '../models/AnalyticsEvent.mongo';

const allowedEvents = new Set(['page_view', 'place_view', 'search', 'booking_started', 'booking_created', 'favorite_added', 'favorite_removed']);

export const recordEvent = async (req: any, res: Response) => {
  const { eventName, path, sessionId, metadata } = req.body || {};
  if (!eventName || !allowedEvents.has(eventName)) {
    return res.status(400).json({ success: false, message: 'نوع التحليلات غير صالح' });
  }
  if (metadata !== undefined && (typeof metadata !== 'object' || Array.isArray(metadata))) {
    return res.status(400).json({ success: false, message: 'بيانات التحليلات غير صالحة' });
  }
  await AnalyticsEvent.create({
    eventName,
    path: typeof path === 'string' ? path.slice(0, 300) : undefined,
    sessionId: typeof sessionId === 'string' ? sessionId.slice(0, 120) : undefined,
    userId: req.user?.id,
    metadata: metadata || {},
  });
  return res.status(202).json({ success: true });
};

export const getAnalyticsSummary = async (_req: Request, res: Response) => {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const [events, uniqueUsers, topPaths, topEvents] = await Promise.all([
    AnalyticsEvent.countDocuments({ createdAt: { $gte: since } }),
    AnalyticsEvent.distinct('userId', { createdAt: { $gte: since }, userId: { $exists: true } }),
    AnalyticsEvent.aggregate([
      { $match: { createdAt: { $gte: since }, eventName: 'page_view', path: { $exists: true } } },
      { $group: { _id: '$path', count: { $sum: 1 } } },
      { $sort: { count: -1 } }, { $limit: 10 },
    ]),
    AnalyticsEvent.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: '$eventName', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);
  res.json({ success: true, data: { periodDays: 30, events, uniqueUsers: uniqueUsers.length, topPaths, topEvents } });
};
