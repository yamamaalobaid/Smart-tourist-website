import { Request, Response } from 'express';
import { Chat, Message, User, Notification, IChat, IMessage, Place } from '../models';
import { formatTourismContext, retrieveTourismContext } from '../services/ragService';

export const generateAiReply = async (req: Request, res: Response) => {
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

    const databasePlaces = await Place.find({ isActive: { $ne: false } })
      .select('nameAr nameEn descriptionAr descriptionEn category addressAr addressEn openingHours entryFee averageRating totalReviews isProviderBusiness')
      .lean();

    const matchedPlace = databasePlaces.find((place: any) =>
      normalizedMessage.includes(String(place.nameAr || '').toLowerCase())
      || normalizedMessage.includes(String(place.nameEn || '').toLowerCase())
    );

    if (matchedPlace) {
      const asksFee = /(رسوم|رسم|دخول|ثمن|سعر|تكلفة|fee|cost|price)/i.test(normalizedMessage);
      const asksHours = /(ساعات|مواعيد|متى|وقت|فتح|إغلاق|hours|opening|closing)/i.test(normalizedMessage);
      const asksAddress = /(عنوان|أين|موقع|مكان|address|location|where)/i.test(normalizedMessage);

      const facts = [
        `${matchedPlace.nameAr} (${matchedPlace.nameEn})`,
        matchedPlace.descriptionAr ? matchedPlace.descriptionAr : '',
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
        facts.push(matchedPlace.entryFee !== undefined && matchedPlace.entryFee !== null
          ? `رسم الدخول: ${matchedPlace.entryFee === 0 ? 'مجاني' : `${matchedPlace.entryFee} ل.س`}`
          : '');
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
        .filter((place: any) => place.isProviderBusiness !== true)
        .sort((a: any, b: any) => (b.averageRating || 0) - (a.averageRating || 0))
        .slice(0, 8)
        .map((place: any) => `${place.nameAr}${place.addressAr ? ` — ${place.addressAr}` : ''}`);
      return res.json({
        success: true,
        message: suggestions.length
          ? `أماكن مقترحة للزيارة في دمشق:\n${suggestions.map((item: string, index: number) => `${index + 1}. ${item}`).join('\n')}`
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

    const retrievedPlaces = await retrieveTourismContext(message);
    const tourismContext = formatTourismContext(retrievedPlaces);
    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    const hfApiKey = process.env.HF_API_KEY?.trim() || process.env.HUGGINGFACE_API_KEY?.trim();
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
      ? history.slice(-6).map((entry: any) => ({
          role: entry?.role === 'assistant' ? 'assistant' : 'user',
          content: typeof entry?.content === 'string' ? entry.content.trim().slice(0, 4000) : '',
        }))
          .filter((entry: { content: string }) => entry.content.length > 0)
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
    let completionResponse: globalThis.Response;
    try {
      completionResponse = provider === 'gemini'
        ? await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
            {
              method: 'POST',
              signal: controller.signal,
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
              },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemInstruction }] },
                contents: [
                  ...sanitizedHistory.map((entry: { role: string; content: string }) => ({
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
            },
          )
        : await fetch(
            'https://router.huggingface.co/v1/chat/completions',
            {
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
                  ...sanitizedHistory.map((entry: { role: string; content: string }) => ({
                    role: entry.role,
                    content: entry.content,
                  })),
                  { role: 'user', content: message.slice(0, 4000) },
                ],
                temperature: 0.7,
                max_tokens: 350,
              }),
            },
          );
    } finally {
      clearTimeout(timeout);
    }

    if (!completionResponse.ok) {
      const errorText = await completionResponse.text();
      let providerMessage = '';
      try {
        const parsedError = JSON.parse(errorText);
        providerMessage = parsedError?.error?.message || parsedError?.error || parsedError?.message || '';
      } catch {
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

    const completionData = await completionResponse.json() as any;
    const aiMessage = provider === 'gemini'
      ? completionData?.candidates?.[0]?.content?.parts
          ?.map((part: { text?: string }) => part.text || '')
          .join('')
          .trim() || ''
      : completionData?.choices?.[0]?.message?.content?.toString().trim() || '';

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
  } catch (error: any) {
    console.error('AI chat error:', error);
    if (error?.name === 'AbortError') {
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
// =============================================
// دوال مساعدة لإنشاء السجلات
// =============================================

/**
 * دالة مساعدة لإنشاء محادثة جديدة
 */
const createChatRecord = async (chatData: {
  userId: number;
  agentId: number | null;
  subject: string;
  status: 'pending' | 'active' | 'closed' | 'resolved';
}): Promise<IChat> => {
  const fullChatData = {
    ...chatData,
    lastMessageAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return await Chat.create(fullChatData as any);
};

/**
 * دالة مساعدة لإنشاء رسالة جديدة
 */
const createMessageRecord = async (messageData: {
  chatId: any;
  senderId: any;
  content: string;
  messageType: 'text' | 'file' | 'system';
}): Promise<IMessage> => {
  const fullMessageData = {
    ...messageData,
    isRead: false,
    readAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return await Message.create(fullMessageData as any);
};

// =============================================
// دوال التحكم
// =============================================

/**
 * الحصول على محادثات المستخدم
 */
export const getUserChats = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    const filter: any = { $or: [{ userId }, { agentId: userId }] };
    if (status) {
      filter.status = status;
    }

    const chats = await Chat.find(filter)
      .populate('userId', 'firstName lastName avatarUrl')
      .populate('agentId', 'firstName lastName avatarUrl')
      .sort({ lastMessageAt: -1 })
      .lean();

    res.json({
      success: true,
      data: chats,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * الحصول على محادثة محددة مع رسائلها
 */
export const getChat = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const chat = await Chat.findOne({
      _id: id,
      $or: [{ userId }, { agentId: userId }],
    })
      .populate('userId', 'firstName lastName avatarUrl')
      .populate('agentId', 'firstName lastName avatarUrl');

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'المحادثة غير موجودة',
      });
    }

    // الحصول على الرسائل
    const messages = await Message.find({ chatId: id })
      .populate('senderId', 'id firstName lastName avatarUrl')
      .sort({ createdAt: 1 })
      .limit(100);

    // تحديث الرسائل كمقروءة
    await Message.updateMany(
      { chatId: id, senderId: { $ne: userId }, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({
      success: true,
      data: {
        chat,
        messages,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * بدء محادثة جديدة
 */
export const startChat = async (req: any, res: Response) => {
  try {
    const { agentId, subject } = req.body;
    const userId = req.user.id;

    // التحقق من وجود محادثة سابقة
    const existingChat = await Chat.findOne({
      userId,
      subject,
      $or: [{ agentId: { $exists: false } }, { agentId: null }, ...(agentId ? [{ agentId }] : [])],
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
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * إغلاق محادثة
 */
export const closeChat = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const chat = await Chat.findOneAndUpdate(
      {
        _id: id,
        $or: [{ userId }, { agentId: userId }],
      },
      { status: 'closed' }
    );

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
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * الحصول على محادثات الدعم (للمسؤولين)
 */
export const getSupportChats = async (req: any, res: Response) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : 'active';

    const chats = await Chat.find({
      status,
      $or: [{ agentId: { $exists: false } }, { agentId: null }],
    })
      .populate('userId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: chats,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * قبول محادثة دعم (للمسؤولين)
 */
export const acceptSupportChat = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const agentId = req.user.id;

    const existing = await Chat.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'المحادثة غير موجودة' });
    }
    if (existing.agentId) {
      return res.status(400).json({ success: false, message: 'المحادثة مقبولة بالفعل' });
    }
    const chat = await Chat.findByIdAndUpdate(
      id,
      { agentId, status: 'active' },
      { new: true },
    );
    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'المحادثة غير موجودة',
      });
    }

    // إرسال رسالة ترحيبية باستخدام الدالة المساعدة
    await createMessageRecord({
      chatId: id,
      senderId: agentId,
      content: 'مرحباً، كيف يمكنني مساعدتك اليوم؟',
      messageType: 'text',
    });
    await Notification.create({
      userId: chat.userId,
      type: 'message',
      titleAr: 'قبلت الإدارة محادثتك',
      titleEn: 'Your support chat was accepted',
      messageAr: `تم قبول محادثة الدعم «${chat.subject || 'الدعم'}» من مسؤول، ويمكنك بدء المراسلة الآن.`,
      messageEn: `A support agent accepted your chat "${chat.subject || 'Support'}". You can start chatting now.`,
      data: {
        chatId: chat._id,
        status: 'active',
        type: 'support_chat_accepted',
        actionUrl: '/chat',
      },
      isRead: false,
    });

    res.json({
      success: true,
      message: 'تم قبول المحادثة',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * إرسال رسالة جديدة
 */
export const sendMessage = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const content = typeof req.body.content === 'string'
      ? req.body.content
      : typeof req.body.message === 'string'
        ? req.body.message
        : '';
    const { messageType = 'text' } = req.body;
    if (!content.trim()) return res.status(400).json({ success: false, message: 'يرجى إدخال نص الرسالة' });
    const userId = req.user.id;

    // التحقق من وجود المحادثة
    const chat = await Chat.findOne({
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
      chatId: id,
      senderId: userId,
      content,
      messageType,
    });

    // تحديث وقت آخر رسالة في المحادثة
    await Chat.findByIdAndUpdate(id, { lastMessageAt: new Date() });

    // تضمين معلومات المرسل
    const messageWithSender = await Message.findById(message._id).populate('senderId', 'id firstName lastName avatarUrl');

    res.status(201).json({
      success: true,
      data: messageWithSender,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * تحديث حالة الرسائل كمقروءة
 */
export const markMessagesAsRead = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // التحقق من وجود المحادثة
    const chat = await Chat.findOne({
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
    const result = await Message.updateMany(
      { chatId: id, senderId: { $ne: userId }, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({
      success: true,
      message: `تم تحديث ${result.modifiedCount} رسالة كمقروءة`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * حذف محادثة
 */
export const deleteChat = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const chat = await Chat.findOne({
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
    await Message.deleteMany({ chatId: id });

    // ثم حذف المحادثة
    await Chat.findOneAndDelete({ _id: id });

    res.json({
      success: true,
      message: 'تم حذف المحادثة بنجاح',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
