"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAvatar = exports.logout = exports.changePassword = exports.updateProfile = exports.getMe = exports.resetPassword = exports.forgotPassword = exports.resendVerification = exports.verifyEmail = exports.login = exports.register = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const models_1 = require("../models");
const emailService_1 = __importDefault(require("../services/emailService"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const jwt_1 = require("../utils/jwt");
const ERROR_LOG = path.resolve(__dirname, '../../logs/errors.log');
function logErrorToFile(tag, err) {
    try {
        const msg = `[${new Date().toISOString()}] ${tag} - ${err && err.stack ? err.stack : String(err)}\n`;
        fs.mkdirSync(path.dirname(ERROR_LOG), { recursive: true });
        fs.appendFileSync(ERROR_LOG, msg);
    }
    catch (e) {
        console.error('Failed to write error log', e);
    }
}
// توليد JWT Token
const generateToken = (id) => {
    const expiresIn = process.env.JWT_EXPIRE || '7d';
    // استخدم as any لتجاوز مشكلة النوع في jwt.sign
    return jsonwebtoken_1.default.sign({ id }, (0, jwt_1.getJwtSecret)(), { expiresIn });
};
// تسجيل مستخدم جديد
const register = async (req, res) => {
    var _a, _b, _c, _d, _e;
    try {
        const { email, password, firstName, lastName, phone, accountType, business } = req.body;
        const isBusinessOwner = accountType === 'business_owner';
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;
        const normalizedPhone = typeof phone === 'string' ? phone.trim() : phone;
        // التحقق من الحقول المطلوبة
        if (!normalizedEmail || !password) {
            return res.status(400).json({
                success: false,
                message: 'يرجى إدخال البريد الإلكتروني وكلمة المرور',
            });
        }
        // التحقق من صحة البريد الإلكتروني
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'صيغة البريد الإلكتروني غير صحيحة',
            });
        }
        // التحقق من قوة كلمة المرور
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
            });
        }
        if (isBusinessOwner && (!(business === null || business === void 0 ? void 0 : business.nameAr) || !(business === null || business === void 0 ? void 0 : business.nameEn) || !(business === null || business === void 0 ? void 0 : business.category) || !(business === null || business === void 0 ? void 0 : business.addressAr) || !(business === null || business === void 0 ? void 0 : business.phone))) {
            return res.status(400).json({
                success: false,
                message: 'يرجى إدخال اسم المشروع بالعربية والإنجليزية والفئة والعنوان ورقم الهاتف',
            });
        }
        // التحقق من وجود المستخدم
        const duplicateChecks = [{ email: normalizedEmail }];
        if (normalizedPhone) {
            duplicateChecks.push({ phone: normalizedPhone });
        }
        const existingUser = await models_1.User.findOne({ $or: duplicateChecks });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: existingUser.email === normalizedEmail
                    ? 'البريد الإلكتروني مسجل مسبقاً'
                    : 'رقم الهاتف مسجل مسبقاً',
            });
        }
        // إنشاء توكن التفعيل
        const verificationToken = generateToken(Date.now());
        // في development، جعل الحساب مُفعّل مباشرة للاختبار السهل
        const env = process.env.NODE_ENV || 'development';
        const isVerified = env === 'development' ? true : false;
        // إنشاء المستخدم مع جميع الحقول المطلوبة
        const user = await models_1.User.create({
            email: normalizedEmail,
            password,
            firstName: firstName || null,
            lastName: lastName || null,
            phone: normalizedPhone || null,
            role: accountType === 'business_owner' ? 'business_owner' : 'user',
            language: 'ar', // القيمة الافتراضية
            isVerified: isVerified, // مفعّل في development
            verificationToken: verificationToken,
        }); // استخدم as any للتغلب على مشكلة TypeScript
        if (isBusinessOwner) {
            await models_1.Business.create({
                ownerId: user._id,
                nameAr: business.nameAr.trim(),
                nameEn: business.nameEn.trim(),
                descriptionAr: (_a = business.descriptionAr) === null || _a === void 0 ? void 0 : _a.trim(),
                descriptionEn: (_b = business.descriptionEn) === null || _b === void 0 ? void 0 : _b.trim(),
                category: business.category,
                addressAr: business.addressAr.trim(),
                addressEn: (_c = business.addressEn) === null || _c === void 0 ? void 0 : _c.trim(),
                phone: business.phone.trim(),
                email: ((_d = business.email) === null || _d === void 0 ? void 0 : _d.trim()) || normalizedEmail,
                website: (_e = business.website) === null || _e === void 0 ? void 0 : _e.trim(),
                latitude: business.latitude ? Number(business.latitude) : undefined,
                longitude: business.longitude ? Number(business.longitude) : undefined,
                serviceDetails: business.serviceDetails || {},
                status: 'pending',
            });
            return res.status(202).json({
                success: true,
                requiresApproval: true,
                message: 'تم إرسال طلب مزود الخدمة للمراجعة. يمكنك تسجيل الدخول بعد موافقة الإدارة.',
            });
        }
        // توليد التوكن للمصادقة
        const token = generateToken(user.id);
        // إرسال بريد الترحيب والتأكيد
        try {
            // استخدم sendNotificationEmail كبديل حتى تضيف sendWelcomeEmail
            await emailService_1.default.sendNotificationEmail(user.email, 'مرحباً بك في دليل دمشق السياحي', 'شكراً لتسجيلك في دليل دمشق السياحي. يرجى تفعيل حسابك للنقر على الرابط.', `${process.env.CLIENT_URL}/verify-email/${verificationToken}`);
        }
        catch (emailError) {
            console.error('فشل إرسال البريد الترحيبي:', emailError);
        }
        res.status(201).json({
            success: true,
            token,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                language: user.language,
                isVerified: user.isVerified,
                avatarUrl: user.avatarUrl,
                role: user.role,
            },
            message: 'تم إنشاء الحساب بنجاح، يرجى تفعيل بريدك الإلكتروني',
        });
    }
    catch (error) {
        console.error('Register error:', error);
        logErrorToFile('register', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء إنشاء الحساب',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        });
    }
};
exports.register = register;
// تسجيل الدخول
const login = async (req, res) => {
    const { email, password, phone } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
    try {
        if ((!normalizedEmail && !normalizedPhone) || !password) {
            return res.status(400).json({ success: false, message: 'email/phone and password required' });
        }
        const loginConditions = [];
        if (normalizedEmail)
            loginConditions.push({ email: normalizedEmail });
        if (normalizedPhone)
            loginConditions.push({ phone: normalizedPhone });
        const user = await models_1.User.findOne({ $or: loginConditions });
        if (!user) {
            return res.status(401).json({ success: false, message: 'invalid credentials' });
        }
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'invalid credentials' });
        }
        if (user.role === 'business_owner') {
            const business = await models_1.Business.findOne({ ownerId: user._id }).select('status rejectionReason nameAr');
            if (!business || business.status !== 'approved') {
                const statusMessage = (business === null || business === void 0 ? void 0 : business.status) === 'rejected'
                    ? `تم رفض الطلب${business.rejectionReason ? `: ${business.rejectionReason}` : ''}`
                    : (business === null || business === void 0 ? void 0 : business.status) === 'suspended'
                        ? 'حساب مزود الخدمة موقوف حالياً'
                        : 'حساب مزود الخدمة بانتظار موافقة الإدارة';
                return res.status(403).json({ success: false, code: 'PROVIDER_NOT_APPROVED', message: statusMessage });
            }
        }
        user.lastLogin = new Date();
        await user.save();
        const token = generateToken(user.id);
        return res.json({
            success: true,
            token,
            user: {
                id: user.id,
                _id: user._id,
                email: user.email,
                firstName: user.firstName,
                role: user.role
            }
        });
    }
    catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ success: false, message: 'login error', error: error && error.message });
    }
};
exports.login = login;
// تفعيل الحساب
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.params;
        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'توكن التفعيل مطلوب',
            });
        }
        const user = await models_1.User.findOne({ verificationToken: token });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'توكن التفعيل غير صالح أو منتهي',
            });
        }
        // تفعيل الحساب - استخدم undefined بدلاً من null
        user.isVerified = true;
        user.verificationToken = undefined;
        await user.save();
        res.json({
            success: true,
            message: 'تم تفعيل حسابك بنجاح',
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                isVerified: user.isVerified,
            },
        });
    }
    catch (error) {
        console.error('Verify email error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تفعيل الحساب',
        });
    }
};
exports.verifyEmail = verifyEmail;
// إعادة إرسال بريد التفعيل
const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'البريد الإلكتروني مطلوب',
            });
        }
        const user = await models_1.User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'المستخدم غير موجود',
            });
        }
        if (user.isVerified) {
            return res.status(400).json({
                success: false,
                message: 'الحساب مفعل بالفعل',
            });
        }
        // إنشاء توكن جديد
        const verificationToken = generateToken(Date.now());
        user.verificationToken = verificationToken;
        await user.save();
        // إرسال البريد باستخدام sendNotificationEmail
        await emailService_1.default.sendNotificationEmail(user.email, 'تفعيل حسابك في دليل دمشق السياحي', 'لتفعيل حسابك، يرجى النقر على الرابط أدناه:', `${process.env.CLIENT_URL}/verify-email/${verificationToken}`);
        res.json({
            success: true,
            message: 'تم إرسال بريد التفعيل بنجاح',
        });
    }
    catch (error) {
        console.error('Resend verification error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء إرسال بريد التفعيل',
        });
    }
};
exports.resendVerification = resendVerification;
// نسيان كلمة المرور
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'البريد الإلكتروني مطلوب',
            });
        }
        const user = await models_1.User.findOne({ email });
        if (!user) {
            // لإخفاء وجود المستخدم، نعيد نفس الرسالة
            return res.json({
                success: true,
                message: 'إذا كان البريد الإلكتروني مسجلاً، سيصلك رابط إعادة التعيين',
            });
        }
        // إنشاء توكن إعادة التعيين
        const resetToken = generateToken(user.id);
        const resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 دقائق
        // استخدم as any للتعامل مع null
        user.resetPasswordToken = resetToken;
        user.resetPasswordExpire = resetPasswordExpire;
        await user.save();
        // إرسال البريد
        await emailService_1.default.sendPasswordResetEmail(user.email, resetToken);
        res.json({
            success: true,
            message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني',
        });
    }
    catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء معالجة الطلب',
        });
    }
};
exports.forgotPassword = forgotPassword;
// إعادة تعيين كلمة المرور
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;
        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: 'التوكن وكلمة المرور الجديدة مطلوبان',
            });
        }
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
            });
        }
        const user = await models_1.User.findOne({
            resetPasswordToken: token,
            resetPasswordExpire: { $gt: new Date() },
        });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'توكن إعادة التعيين غير صالح أو منتهي',
            });
        }
        // تحديث كلمة المرور
        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();
        res.json({
            success: true,
            message: 'تم تحديث كلمة المرور بنجاح',
        });
    }
    catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تحديث كلمة المرور',
        });
    }
};
exports.resetPassword = resetPassword;
// الحصول على بيانات المستخدم الحالي
const getMe = async (req, res) => {
    try {
        const user = await models_1.User.findById(req.user.id).select('-password -verificationToken -resetPasswordToken -resetPasswordExpire');
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود',
            });
        }
        res.json({
            success: true,
            user,
        });
    }
    catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب بيانات المستخدم',
        });
    }
};
exports.getMe = getMe;
// تحديث الملف الشخصي
const updateProfile = async (req, res) => {
    try {
        const { firstName, lastName, phone, language, avatarUrl } = req.body;
        const userId = req.user.id;
        const user = await models_1.User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود',
            });
        }
        // التحقق من رقم الهاتف إذا تم تحديثه
        if (phone && phone !== user.phone) {
            const existingPhone = await models_1.User.findOne({
                phone,
                _id: { $ne: userId },
            });
            if (existingPhone) {
                return res.status(400).json({
                    success: false,
                    message: 'رقم الهاتف مسجل مسبقاً',
                });
            }
        }
        // تحديث البيانات باستخدام null للقيم الفارغة
        const updateData = {
            firstName: firstName !== undefined ? (firstName || null) : user.firstName,
            lastName: lastName !== undefined ? (lastName || null) : user.lastName,
            phone: phone !== undefined ? (phone || null) : user.phone,
            language: language !== undefined ? language : user.language,
            avatarUrl: avatarUrl !== undefined ? (avatarUrl || null) : user.avatarUrl,
        };
        Object.assign(user, updateData);
        await user.save();
        res.json({
            success: true,
            message: 'تم تحديث الملف الشخصي بنجاح',
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                language: user.language,
                avatarUrl: user.avatarUrl,
            },
        });
    }
    catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تحديث الملف الشخصي',
        });
    }
};
exports.updateProfile = updateProfile;
// تغيير كلمة المرور
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور الحالية والجديدة مطلوبتان',
            });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل',
            });
        }
        const user = await models_1.User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'المستخدم غير موجود',
            });
        }
        // التحقق من كلمة المرور الحالية
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: 'كلمة المرور الحالية غير صحيحة',
            });
        }
        // تحديث كلمة المرور
        user.password = newPassword;
        await user.save();
        res.json({
            success: true,
            message: 'تم تغيير كلمة المرور بنجاح',
        });
    }
    catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تغيير كلمة المرور',
        });
    }
};
exports.changePassword = changePassword;
// تسجيل الخروج
const logout = async (req, res) => {
    try {
        res.json({
            success: true,
            message: 'تم تسجيل الخروج بنجاح',
        });
    }
    catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تسجيل الخروج',
        });
    }
};
exports.logout = logout;
// تحديث الصورة الشخصية
const updateAvatar = async (req, res) => {
    try {
        const userId = req.user.id;
        const { avatarUrl } = req.body;
        if (!avatarUrl) {
            return res.status(400).json({
                success: false,
                message: 'رابط الصورة مطلوب',
            });
        }
        const user = await models_1.User.findById(userId);
        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'المستخدم غير موجود',
            });
        }
        user.avatarUrl = avatarUrl || null;
        await user.save();
        res.json({
            success: true,
            message: 'تم تحديث الصورة الشخصية بنجاح',
            avatarUrl: user.avatarUrl,
        });
    }
    catch (error) {
        console.error('Update avatar error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تحديث الصورة الشخصية',
        });
    }
};
exports.updateAvatar = updateAvatar;
