import { Request, Response } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { User, Business } from '../models';
import emailService from '../services/emailService';
import * as fs from 'fs';
import * as path from 'path';
import { getJwtSecret } from '../utils/jwt';

const ERROR_LOG = path.resolve(__dirname, '../../logs/errors.log');
function logErrorToFile(tag: string, err: any) {
  try {
    const msg = `[${new Date().toISOString()}] ${tag} - ${err && err.stack ? err.stack : String(err)}\n`;
    fs.mkdirSync(path.dirname(ERROR_LOG), { recursive: true });
    fs.appendFileSync(ERROR_LOG, msg);
  } catch (e) {
    console.error('Failed to write error log', e);
  }
}

// توليد JWT Token
const generateToken = (id: number): string => {
  const expiresIn = process.env.JWT_EXPIRE || '7d';
  // استخدم as any لتجاوز مشكلة النوع في jwt.sign
  return jwt.sign({ id }, getJwtSecret(), { expiresIn } as any);
};

// تسجيل مستخدم جديد
export const register = async (req: Request, res: Response) => {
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

    if (isBusinessOwner && (!business?.nameAr || !business?.nameEn || !business?.category || !business?.addressAr || !business?.phone)) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال اسم المشروع بالعربية والإنجليزية والفئة والعنوان ورقم الهاتف',
      });
    }

    // التحقق من وجود المستخدم
    const duplicateChecks: any[] = [{ email: normalizedEmail }];
    if (normalizedPhone) {
      duplicateChecks.push({ phone: normalizedPhone });
    }

    const existingUser = await User.findOne({ $or: duplicateChecks });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: existingUser.email === normalizedEmail 
          ? 'البريد الإلكتروني مسجل مسبقاً'
          : 'رقم الهاتف مسجل مسبقاً',
      });
    }

    const isVerified = true;

    // إنشاء المستخدم مع جميع الحقول المطلوبة
    const user = await User.create({
      email: normalizedEmail,
      password,
      firstName: firstName || null,
      lastName: lastName || null,
      phone: normalizedPhone || null,
      role: accountType === 'business_owner' ? 'business_owner' : 'user',
      language: 'ar', // القيمة الافتراضية
      isVerified,
    } as any); // استخدم as any للتغلب على مشكلة TypeScript

    if (isBusinessOwner) {
      await Business.create({
        ownerId: user._id,
        nameAr: business.nameAr.trim(),
        nameEn: business.nameEn.trim(),
        descriptionAr: business.descriptionAr?.trim(),
        descriptionEn: business.descriptionEn?.trim(),
        category: business.category,
        addressAr: business.addressAr.trim(),
        addressEn: business.addressEn?.trim(),
        phone: business.phone.trim(),
        email: business.email?.trim() || normalizedEmail,
        website: business.website?.trim(),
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
        isActive: user.isActive,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
      message: 'تم إنشاء الحساب بنجاح',
    });
  } catch (error: any) {
    console.error('Register error:', error);
    logErrorToFile('register', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إنشاء الحساب',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// تسجيل الدخول
export const login = async (req: Request, res: Response) => {
  const { email, password, phone } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
  
  try {
    if ((!normalizedEmail && !normalizedPhone) || !password) {
      return res.status(400).json({ success: false, message: 'email/phone and password required' });
    }

    const loginConditions: any[] = [];
    if (normalizedEmail) loginConditions.push({ email: normalizedEmail });
    if (normalizedPhone) loginConditions.push({ phone: normalizedPhone });

    const user: any = await (User as any).findOne({ $or: loginConditions }) as any;
    if (!user) {
      return res.status(401).json({ success: false, message: 'invalid credentials' });
    }

    const isMatch = await (user as any).comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'invalid credentials' });
    }

    if (user.isDemoAccount && process.env.NODE_ENV === 'production') {
      return res.status(401).json({ success: false, message: 'invalid credentials' });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_DISABLED',
        message: 'هذا الحساب موقوف حالياً. يرجى التواصل مع الإدارة.',
      });
    }

    if (user.role === 'business_owner') {
      const business = await Business.findOne({ ownerId: user._id }).select('status rejectionReason nameAr');
      if (!business || business.status !== 'approved') {
        const statusMessage = business?.status === 'rejected'
          ? `تم رفض الطلب${business.rejectionReason ? `: ${business.rejectionReason}` : ''}`
          : business?.status === 'suspended'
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
        role: user.role,
        isActive: user.isActive,
      } 
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'login error', error: error && error.message });
  }
};

// نسيان كلمة المرور
export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'البريد الإلكتروني مطلوب',
      });
    }

    const user = await User.findOne({ email });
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

    if (!emailService.isConfigured()) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return res.status(503).json({
        success: false,
        code: 'SMTP_NOT_CONFIGURED',
        message: 'خدمة البريد غير مفعّلة حالياً؛ لا يمكن إرسال رابط الاستعادة.',
      });
    }

    const sent = await emailService.sendPasswordResetEmail(user.email, resetToken);
    if (!sent) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return res.status(502).json({
        success: false,
        code: 'RESET_EMAIL_FAILED',
        message: 'تعذر إرسال بريد الاستعادة حالياً.',
      });
    }

    res.json({
      success: true,
      message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني',
    });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء معالجة الطلب',
    });
  }
};

// إعادة تعيين كلمة المرور
export const resetPassword = async (req: Request, res: Response) => {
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

    const user = await User.findOne({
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
  } catch (error: any) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تحديث كلمة المرور',
    });
  }
};

// الحصول على بيانات المستخدم الحالي
export const getMe = async (req: any, res: Response) => {
  try {
    const user = await User.findById(req.user.id).select('-password -resetPasswordToken -resetPasswordExpire');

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
  } catch (error: any) {
    console.error('Get me error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات المستخدم',
    });
  }
};

// تحديث الملف الشخصي
export const updateProfile = async (req: any, res: Response) => {
  try {
    const { firstName, lastName, phone, language, avatarUrl } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
    }

    // التحقق من رقم الهاتف إذا تم تحديثه
    if (phone && phone !== user.phone) {
      const existingPhone = await User.findOne({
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
    const updateData: any = {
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
  } catch (error: any) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تحديث الملف الشخصي',
    });
  }
};

// تغيير كلمة المرور
export const changePassword = async (req: any, res: Response) => {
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

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'المستخدم غير موجود',
      });
    }

    // التحقق من كلمة المرور الحالية
    const isMatch = await (user as any).comparePassword(currentPassword);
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
  } catch (error: any) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تغيير كلمة المرور',
    });
  }
};

// تسجيل الخروج
export const logout = async (req: any, res: Response) => {
  try {
    res.json({
      success: true,
      message: 'تم تسجيل الخروج بنجاح',
    });
  } catch (error: any) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تسجيل الخروج',
    });
  }
};

// تحديث الصورة الشخصية
export const updateAvatar = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { avatarUrl } = req.body;

    if (!avatarUrl) {
      return res.status(400).json({
        success: false,
        message: 'رابط الصورة مطلوب',
      });
    }

    const user = await User.findById(userId);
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
  } catch (error: any) {
    console.error('Update avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تحديث الصورة الشخصية',
    });
  }
};
