"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const models_1 = require("../models");
const router = express_1.default.Router();
router.use(auth_1.protect);
router.get('/', async (req, res) => {
    const notifications = await models_1.Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
    const unreadCount = await models_1.Notification.countDocuments({ userId: req.user.id, isRead: false });
    res.json({ success: true, data: { notifications, unreadCount } });
});
router.patch('/read-all', async (req, res) => {
    await models_1.Notification.updateMany({ userId: req.user.id, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
    res.json({ success: true });
});
router.patch('/:id/read', async (req, res) => {
    const notification = await models_1.Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { $set: { isRead: true, readAt: new Date() } }, { new: true });
    if (!notification)
        return res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
    res.json({ success: true, data: notification });
});
router.delete('/:id', async (req, res) => {
    const result = await models_1.Notification.deleteOne({ _id: req.params.id, userId: req.user.id });
    if (!result.deletedCount)
        return res.status(404).json({ success: false, message: 'الإشعار غير موجود' });
    res.json({ success: true });
});
exports.default = router;
