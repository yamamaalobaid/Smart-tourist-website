"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteChat = exports.markMessagesAsRead = exports.sendMessage = exports.acceptSupportChat = exports.getSupportChats = exports.closeChat = exports.startChat = exports.getChat = exports.getUserChats = exports.generateAiReply = void 0;
const models_1 = require("../models");
const ragService_1 = require("../services/ragService");
const generateAiReply = async (req, res) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
    try {
        const { message, history = [] } = req.body || {};
        if (!message || typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: 'يرجى إرسال نص الرسالة',
            });
        }
        const normalizedMessage = message.toLowerCase()
            .replace(/[؟?!.،,:؛;()[\]{}"'_-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const databasePlaces = await models_1.Place.find({ isActive: { $ne: false } })
            .select('nameAr nameEn descriptionAr descriptionEn category addressAr addressEn openingHours entryFee averageRating totalReviews isProviderBusiness')
            .lean();
        const matchedPlace = databasePlaces.find((place) => normalizedMessage.includes(String(place.nameAr || '').toLowerCase())
            || normalizedMessage.includes(String(place.nameEn || '').toLowerCase()));
        if (matchedPlace) {
            const asksFee = /(رسوم|رسم|دخول|ثمن|سعر|تكلفة|fee|cost|price)/i.test(normalizedMessage);
            const asksHours = /(ساعات|مواعيد|متى|وقت|فتح|إغلاق|hours|opening|closing)/i.test(normalizedMessage);
            const asksAddress = /(عنوان|أين|موقع|مكان|address|location|where)/i.test(normalizedMessage);
            const facts = [
                `${matchedPlace.nameAr} (${matchedPlace.nameEn})`,
                matchedPlace.descriptionAr || '',
            ].filter(Boolean);
            if (asksFee) {
                facts.push(matchedPlace.entryFee !== undefined && matchedPlace.entryFee !== null
                    ? `رسم الدخول: ${matchedPlace.entryFee === 0 ? 'مجاني' : `${matchedPlace.entryFee} ل.س`}`
                    : 'رسم الدخول غير متوفر في البيانات الحالية.');
            }
            if (asksHours) {
                facts.push(matchedPlace.openingHours
                    ? `ساعات العمل: ${matchedPlace.openingHours}`
                    : 'ساعات العمل غير متوفرة في البيانات الحالية.');
            }
            if (asksAddress) {
                facts.push(matchedPlace.addressAr
                    ? `العنوان: ${matchedPlace.addressAr}`
                    : 'العنوان غير متوفر في البيانات الحالية.');
            }
            if (!asksFee && !asksHours && !asksAddress) {
                if (matchedPlace.addressAr) facts.push(`العنوان: ${matchedPlace.addressAr}`);
                if (matchedPlace.openingHours) facts.push(`ساعات العمل: ${matchedPlace.openingHours}`);
                if (matchedPlace.entryFee !== undefined && matchedPlace.entryFee !== null) {
                    facts.push(`رسم الدخول: ${matchedPlace.entryFee === 0 ? 'مجاني' : `${matchedPlace.entryFee} ل.س`}`);
                }
            }
            return res.json({
                success: true,
                message: facts.filter(Boolean).join('\n'),
                source: 'database-fact',
            });
        }
        const generalTourismIntent = /(أماكن|اماکن|معالم|أفضل|زيارة|سياحية|فنادق|مطاعم|توصية|places|hotels|restaurants|attractions)/i.test(normalizedMessage);
        if (generalTourismIntent) {
            const suggestions = databasePlaces
                .filter((place) => place.isProviderBusiness !== true)
                .sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
                .slice(0, 8)
                .map((place) => `${place.nameAr}${place.addressAr ? ` — ${place.addressAr}` : ''}`);
            return res.json({
                success: true,
                message: suggestions.length
                    ? `أماكن مقترحة للزيارة في دمشق:\n${suggestions.map((item, index) => `${index + 1}. ${item}`).join('\n')}`
                    : 'لا تتوفر قائمة أماكن موثقة حالياً.',
                source: 'database-local',
            });
        }
        if (/الحجز|احجز|احجزي|حجز|reservation|booking|book/i.test(normalizedMessage)) {
            return res.json({
                success: true,
                message: 'يمكن الحجز من صفحة الفندق أو المطعم أو خدمة النقل المعتمدة، ثم تأكيد المبلغ والتوفر مع المزود. لا يتم تأكيد الحجز قبل موافقة المزود وإتمام عملية الدفع.',
                source: 'database-local',
            });
        }
        const retrievedPlaces = await (0, ragService_1.retrieveTourismContext)(message);
        const tourismContext = (0, ragService_1.formatTourismContext)(retrievedPlaces);
        const geminiApiKey = (_a = process.env.GEMINI_API_KEY) === null || _a === void 0 ? void 0 : _a.trim();
        const hfApiKey = ((_b = process.env.HF_API_KEY) === null || _b === void 0 ? void 0 : _b.trim()) || ((_c = process.env.HUGGINGFACE_API_KEY) === null || _c === void 0 ? void 0 : _c.trim());
        const provider = geminiApiKey ? 'gemini' : hfApiKey ? 'huggingface' : null;
        const apiKey = geminiApiKey || hfApiKey;
        if (!provider || !apiKey) {
            return res.status(503).json({
                success: false,
                message: 'خدمة الذكاء الاصطناعي غير مفعلة. أضف GEMINI_API_KEY إلى ملف backend/.env ثم أعد تشغيل الخادم.',
            });
        }
        const model = provider === 'gemini'
            ? process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
            : process.env.HF_MODEL || process.env.HUGGINGFACE_MODEL || 'openai/gpt-oss-120b';
        const sanitizedHistory = Array.isArray(history)
            ? history.slice(-6).map((entry) => ({
                role: (entry === null || entry === void 0 ? void 0 : entry.role) === 'assistant' ? 'assistant' : 'user',
                content: typeof (entry === null || entry === void 0 ? void 0 : entry.content) === 'string' ? entry.content.trim().slice(0, 4000) : '',
            }))
                .filter((entry) => entry.content.length > 0)
            : [];
        const systemInstruction = [
            'أنت مساعد سياحي ذكي متخصص في دمشق.',
            'أجب بلغة المستخدم وبشكل واضح ومختصر.',
            'استخدم سياق قاعدة البيانات التالي عند الإجابة عن الأماكن السياحية.',
            'لا تخترع أسعاراً أو ساعات عمل أو عناوين أو معلومات غير موجودة في السياق.',
            'إذا لم يحتوي السياق على جواب، صرّح بأن المعلومة غير متوفرة حالياً واقترح على المستخدم تصفح الأماكن أو طرح سؤال أوضح.',
            'سياق قاعدة البيانات:',
            tourismContext,
        ].join('\n');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        let completionResponse;
        try {
            completionResponse = provider === 'gemini'
                ? await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/json',
                        'x-goog-api-key': apiKey,
                    },
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: systemInstruction }] },
                        contents: [
                            ...sanitizedHistory.map((entry) => ({
                                role: entry.role === 'assistant' ? 'model' : 'user',
                                parts: [{ text: entry.content }],
                            })),
                            { role: 'user', parts: [{ text: message.slice(0, 4000) }] },
                        ],
                        generationConfig: {
                            temperature: 0.7,
                            maxOutputTokens: 350,
                        },
                    }),
                })
                : await fetch('https://router.huggingface.co/v1/chat/completions', {
                    method: 'POST',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${apiKey}`,
                    },
                    body: JSON.stringify({
                        model,
                        messages: [
                            { role: 'system', content: systemInstruction },
                            ...sanitizedHistory.map((entry) => ({
                                role: entry.role,
                                content: entry.content,
                            })),
                            { role: 'user', content: message.slice(0, 4000) },
                        ],
                        temperature: 0.7,
                        max_tokens: 350,
                    }),
                });
        }
        finally {
            clearTimeout(timeout);
        }
        if (!completionResponse.ok) {
            const errorText = await completionResponse.text();
            let providerMessage = '';
            try {
                const parsedError = JSON.parse(errorText);
                providerMessage = ((_d = parsedError === null || parsedError === void 0 ? void 0 : parsedError.error) === null || _d === void 0 ? void 0 : _d.message) || (parsedError === null || parsedError === void 0 ? void 0 : parsedError.error) || (parsedError === null || parsedError === void 0 ? void 0 : parsedError.message) || '';
            }
            catch {
                providerMessage = '';
            }
            if (provider === 'gemini') {
                console.error('Gemini API request failed:', completionResponse.status, providerMessage || errorText);
                const fallbackPlaces = retrievedPlaces.slice(0, 5)
                    .map((place, index) => `${index + 1}. ${place.nameAr}${place.addressAr ? ` — ${place.addressAr}` : ''}`)
                    .join('\n');
                return res.json({
                    success: true,
                    message: fallbackPlaces
                        ? `خدمة التوليد الذكي غير متاحة مؤقتاً، لكنني أستطيع مساعدتك بهذه المعلومات من قاعدة البيانات:\n${fallbackPlaces}`
                        : 'خدمة التوليد الذكي غير متاحة مؤقتاً. يمكنك تصفح الأماكن والحجز من الأقسام الموجودة في الموقع.',
                    source: 'database-fallback',
                });
            }
            const normalizedProviderMessage = providerMessage.toLowerCase();
            if (normalizedProviderMessage.includes('user location is not supported')) {
                return res.status(503).json({
                    success: false,
                    message: 'خدمة Hugging Face غير متاحة من موقع الشبكة الحالي. جرّب مزود AI آخر أو شغّل الخادم من منطقة مدعومة.',
                });
            }
            if (normalizedProviderMessage.includes('model is loading') || normalizedProviderMessage.includes('currently loading')) {
                return res.status(503).json({
                    success: false,
                    message: 'النموذج على Hugging Face غير جاهز حالياً. انتظر قليلاً ثم أعد المحاولة.',
                });
            }
            if (normalizedProviderMessage.includes('no remaining credits')) {
                return res.status(503).json({
                    success: false,
                    message: 'انتهت الأرصدة المجانية في Hugging Face لهذا الحساب. استخدم Ollama محلياً بدون بطاقة أو أضف رصيداً إلى الحساب.',
                });
            }
            throw new Error(providerMessage || errorText || 'Hugging Face request failed');
        }
        const completionData = await completionResponse.json();
        const aiMessage = provider === 'gemini'
            ? ((_h = (_g = (_f = (_e = completionData === null || completionData === void 0 ? void 0 : completionData.candidates) === null || _e === void 0 ? void 0 : _e[0]) === null || _f === void 0 ? void 0 : _f.content) === null || _g === void 0 ? void 0 : _g.parts) === null || _h === void 0 ? void 0 : _h.map((part) => part.text || '').join('').trim()) || ''
            : ((_m = (_l = (_k = (_j = completionData === null || completionData === void 0 ? void 0 : completionData.choices) === null || _j === void 0 ? void 0 : _j[0]) === null || _k === void 0 ? void 0 : _k.message) === null || _l === void 0 ? void 0 : _l.content) === null || _m === void 0 ? void 0 : _m.toString().trim()) || '';
        if (!aiMessage) {
            throw new Error(`لا يوجد محتوى من ${provider === 'gemini' ? 'Gemini' : 'Hugging Face'}`);
        }
        return res.json({
            success: true,
            message: aiMessage,
            source: provider === 'gemini'
                ? retrievedPlaces.length > 0 ? 'gemini-rag' : 'gemini-rag-no-match'
                : retrievedPlaces.length > 0 ? 'huggingface-rag' : 'huggingface-rag-no-match',
        });
    }
    catch (error) {
        console.error('AI chat error:', error);
        if ((error === null || error === void 0 ? void 0 : error.name) === 'AbortError') {
            return res.status(504).json({
                success: false,
                message: 'استغرقت خدمة الذكاء الاصطناعي وقتاً أطول من المتوقع. حاول مرة أخرى.',
            });
        }
        return res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء معالجة الرسالة. حاول مرة أخرى لاحقاً.',
        });
    }
};
exports.generateAiReply = generateAiReply;
// =============================================
// دوال مساعدة لإنشاء السجلات
// =============================================
/**
 * دالة مساعدة لإنشاء محادثة جديدة
 */
const createChatRecord = async (chatData) => {
    const fullChatData = {
        ...chatData,
        lastMessageAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    return await models_1.Chat.create(fullChatData);
};
/**
 * دالة مساعدة لإنشاء رسالة جديدة
 */
const createMessageRecord = async (messageData) => {
    const fullMessageData = {
        ...messageData,
        isRead: false,
        readAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    return await models_1.Message.create(fullMessageData);
};
// =============================================
// دوال التحكم
// =============================================
/**
 * الحصول على محادثات المستخدم
 */
const getUserChats = async (req, res) => {
    try {
        const userId = req.user.id;
        const { status } = req.query;
        const filter = { $or: [{ userId }, { agentId: userId }] };
        if (status) {
            filter.status = status;
        }
        const chats = await models_1.Chat.find(filter)
            .populate('user', 'firstName lastName avatarUrl')
            .populate('agent', 'firstName lastName avatarUrl')
            .populate({
            path: 'messages',
            options: { sort: { createdAt: -1 }, limit: 1 }
        })
            .sort({ lastMessageAt: -1 })
            .lean();
        res.json({
            success: true,
            data: chats,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.getUserChats = getUserChats;
/**
 * الحصول على محادثة محددة مع رسائلها
 */
const getChat = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const chat = await models_1.Chat.findOne({
            _id: id,
            $or: [{ userId }, { agentId: userId }],
        })
            .populate('user', 'id firstName lastName avatarUrl')
            .populate('agent', 'id firstName lastName avatarUrl');
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'المحادثة غير موجودة',
            });
        }
        // الحصول على الرسائل
        const messages = await models_1.Message.find({ chatId: id })
            .populate('sender', 'id firstName lastName avatarUrl')
            .sort({ createdAt: 1 })
            .limit(100);
        // تحديث الرسائل كمقروءة
        await models_1.Message.updateMany({ chatId: id, senderId: { $ne: userId }, isRead: false }, { isRead: true, readAt: new Date() });
        res.json({
            success: true,
            data: {
                chat,
                messages,
            },
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.getChat = getChat;
/**
 * بدء محادثة جديدة
 */
const startChat = async (req, res) => {
    try {
        const { agentId, subject } = req.body;
        const userId = req.user.id;
        // التحقق من وجود محادثة سابقة
        const existingChat = await models_1.Chat.findOne({
            userId,
            agentId,
            status: 'active',
        });
        if (existingChat) {
            return res.json({
                success: true,
                data: existingChat,
                message: 'هناك محادثة نشطة بالفعل',
            });
        }
        // إنشاء محادثة جديدة باستخدام الدالة المساعدة
        const chat = await createChatRecord({
            userId,
            agentId,
            subject,
            status: 'active',
        });
        res.status(201).json({
            success: true,
            data: chat,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.startChat = startChat;
/**
 * إغلاق محادثة
 */
const closeChat = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const chat = await models_1.Chat.findOneAndUpdate({
            _id: id,
            $or: [{ userId }, { agentId: userId }],
        }, { status: 'closed' });
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'المحادثة غير موجودة',
            });
        }
        res.json({
            success: true,
            message: 'تم إغلاق المحادثة',
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.closeChat = closeChat;
/**
 * الحصول على محادثات الدعم (للمسؤولين)
 */
const getSupportChats = async (req, res) => {
    try {
        const { status = 'pending' } = req.query;
        const chats = await models_1.Chat.find({ status, agentId: null })
            .populate('user', 'id firstName lastName avatarUrl')
            .populate({
            path: 'messages',
            options: { sort: { createdAt: -1 }, limit: 1 }
        })
            .sort({ createdAt: -1 });
        res.json({
            success: true,
            data: chats,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.getSupportChats = getSupportChats;
/**
 * قبول محادثة دعم (للمسؤولين)
 */
const acceptSupportChat = async (req, res) => {
    try {
        const { id } = req.params;
        const agentId = req.user.id;
        const chat = await models_1.Chat.findByIdAndUpdate(id, { agentId, status: 'active' });
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'المحادثة غير موجودة',
            });
        }
        if (chat.agentId) {
            return res.status(400).json({
                success: false,
                message: 'المحادثة مقبولة بالفعل',
            });
        }
        // إرسال رسالة ترحيبية باستخدام الدالة المساعدة
        await createMessageRecord({
            chatId: parseInt(id),
            senderId: agentId,
            content: 'مرحباً، كيف يمكنني مساعدتك اليوم؟',
            messageType: 'text',
        });
        res.json({
            success: true,
            message: 'تم قبول المحادثة',
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.acceptSupportChat = acceptSupportChat;
/**
 * إرسال رسالة جديدة
 */
const sendMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { content, messageType = 'text' } = req.body;
        const userId = req.user.id;
        // التحقق من وجود المحادثة
        const chat = await models_1.Chat.findOne({
            _id: id,
            $or: [{ userId }, { agentId: userId }],
            status: 'active',
        });
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'المحادثة غير موجودة أو غير نشطة',
            });
        }
        // إنشاء الرسالة باستخدام الدالة المساعدة
        const message = await createMessageRecord({
            chatId: parseInt(id),
            senderId: userId,
            content,
            messageType,
        });
        // تحديث وقت آخر رسالة في المحادثة
        await models_1.Chat.findByIdAndUpdate(id, { lastMessageAt: new Date() });
        // تضمين معلومات المرسل
        const messageWithSender = await models_1.Message.findById(message._id).populate('sender', 'id firstName lastName avatarUrl');
        res.status(201).json({
            success: true,
            data: messageWithSender,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.sendMessage = sendMessage;
/**
 * تحديث حالة الرسائل كمقروءة
 */
const markMessagesAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        // التحقق من وجود المحادثة
        const chat = await models_1.Chat.findOne({
            _id: id,
            $or: [{ userId }, { agentId: userId }],
        });
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'المحادثة غير موجودة',
            });
        }
        // تحديث الرسائل كمقروءة
        const result = await models_1.Message.updateMany({ chatId: id, senderId: { $ne: userId }, isRead: false }, { isRead: true, readAt: new Date() });
        res.json({
            success: true,
            message: `تم تحديث ${result.modifiedCount} رسالة كمقروءة`,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.markMessagesAsRead = markMessagesAsRead;
/**
 * حذف محادثة
 */
const deleteChat = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const chat = await models_1.Chat.findOne({
            _id: id,
            $or: [{ userId }, { agentId: userId }],
        });
        if (!chat) {
            return res.status(404).json({
                success: false,
                message: 'المحادثة غير موجودة',
            });
        }
        // حذف الرسائل أولاً (إذا كان هناك علاقة حذف متتالي)
        await models_1.Message.deleteMany({ chatId: id });
        // ثم حذف المحادثة
        await models_1.Chat.findOneAndDelete({ _id: id });
        res.json({
            success: true,
            message: 'تم حذف المحادثة بنجاح',
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
exports.deleteChat = deleteChat;
