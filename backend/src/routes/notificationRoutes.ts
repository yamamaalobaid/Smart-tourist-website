import express from 'express';
import { protect } from '../middleware/auth';
import { Notification } from '../models';

const router = express.Router();
router.use(protect);

router.get('/', async (req: any, res) => {
  const notifications = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
  const unreadCount = await Notification.countDocuments({ userId: req.user.id, isRead: false });
  res.json({ success: true, data: { notifications, unreadCount } });
});

router.patch('/read-all', async (req: any, res) => {
  await Notification.updateMany({ userId: req.user.id, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
  res.json({ success: true });
});

router.patch('/:id/read', async (req: any, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true },
  );
  if (!notification) return res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
  res.json({ success: true, data: notification });
});

router.delete('/:id', async (req: any, res) => {
  const result = await Notification.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!result.deletedCount) return res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
  res.json({ success: true });
});

export default router;
