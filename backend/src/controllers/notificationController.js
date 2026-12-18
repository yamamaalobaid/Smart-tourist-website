"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendTestNotification = exports.deleteReadNotifications = exports.deleteNotification = exports.getUnreadCount = exports.markAllAsRead = exports.markAsRead = exports.getUserNotifications = void 0;
const notificationService_1 = __importDefault(require("../services/notificationService"));
// الحصول على إشعارات المستخدم
const getUserNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const { page = 1, limit = 20, unreadOnly } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        const result = await notificationService_1.default.getUserNotifications(userId, parseInt(limit), offset);
        // تصفية الإشعارات غير المقروءة فقط إذا طُلب ذلك
        let filteredNotifications = result.notifications;
        if (unreadOnly === 'true') {
            filteredNotifications = result.notifications.filter((n) => !n.isRead);
        }
        res.json({
            success: true,
            data: {
                notifications: filteredNotifications,
                total: result.total,
                unreadCount: result.unreadCount,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(result.total / parseInt(limit)),
                },
            },
        });
    }
    catch (error) {
        console.error('Get user notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب الإشعارات',
        });
    }
};
exports.getUserNotifications = getUserNotifications;
// تحديث الإشعار كمقروء
const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const notification = await notificationService_1.default.markAsRead(parseInt(id), userId);
        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'الإشعار غير موجود',
            });
        }
        res.json({
            success: true,
            message: 'تم تحديث حالة الإشعار',
            data: notification,
        });
    }
    catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تحديث الإشعار',
        });
    }
};
exports.markAsRead = markAsRead;
// تحديث جميع الإشعارات كمقروءة
const markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.id;
        await notificationService_1.default.markAllAsRead(userId);
        res.json({
            success: true,
            message: 'تم تحديث جميع الإشعارات كمقروءة',
        });
    }
    catch (error) {
        console.error('Mark all as read error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تحديث الإشعارات',
        });
    }
};
exports.markAllAsRead = markAllAsRead;
// الحصول على عدد الإشعارات غير المقروءة
const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;
        const count = await notificationService_1.default.getUnreadCount(userId);
        res.json({
            success: true,
            data: { count },
        });
    }
    catch (error) {
        console.error('Get unread count error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب عدد الإشعارات',
        });
    }
};
exports.getUnreadCount = getUnreadCount;
// حذف إشعار
const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const result = await notificationService_1.default.deleteNotification(parseInt(id), userId);
        if (!result.success) {
            return res.status(404).json({
                success: false,
                message: 'الإشعار غير موجود',
            });
        }
        res.json({
            success: true,
            message: 'تم حذف الإشعار',
        });
    }
    catch (error) {
        console.error('Delete notification error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء حذف الإشعار',
        });
    }
};
exports.deleteNotification = deleteNotification;
// حذف جميع الإشعارات المقروءة
const deleteReadNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await notificationService_1.default.deleteReadNotifications(userId);
        res.json({
            success: true,
            message: `تم حذف ${result.deletedCount} إشعار`,
            data: result,
        });
    }
    catch (error) {
        console.error('Delete read notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء حذف الإشعارات',
        });
    }
};
exports.deleteReadNotifications = deleteReadNotifications;
// إرسال إشعار تجريبي (للتطوير فقط)
const sendTestNotification = async (req, res) => {
    try {
        if (process.env.NODE_ENV !== 'development') {
            return res.status(403).json({
                success: false,
                message: 'هذه الميزة متاحة فقط في بيئة التطوير',
            });
        }
        const userId = req.user.id;
        const { type, titleAr, messageAr } = req.body;
        const notification = await notificationService_1.default.createAndSendNotification(userId, type || 'system', titleAr || 'إشعار تجريبي', 'Test Notification', messageAr || 'هذا إشعار تجريبي لاختبار النظام', 'This is a test notification', {
            test: true,
            timestamp: new Date().toISOString(),
            actionUrl: '/notifications',
        }, true);
        res.json({
            success: true,
            message: 'تم إرسال الإشعار التجريبي',
            data: notification,
        });
    }
    catch (error) {
        console.error('Send test notification error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء إرسال الإشعار التجريبي',
        });
    }
};
exports.sendTestNotification = sendTestNotification;
