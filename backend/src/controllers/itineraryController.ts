import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Itinerary, ItineraryDay, ItineraryItem, Place, User } from '../models';

type PreparedScheduleItem = {
  placeId: mongoose.Types.ObjectId;
  startTime?: string;
  endTime?: string;
  transportMode?: string;
  notes?: string;
  orderIndex: number;
};

type PreparedScheduleDay = {
  dayNumber: number;
  date: Date;
  titleAr?: string;
  titleEn?: string;
  notes?: string;
  items: PreparedScheduleItem[];
};

const isValidDate = (value: unknown): value is string | Date =>
  (typeof value === 'string' || value instanceof Date) && !Number.isNaN(new Date(value).getTime());

const dateOnly = (date: Date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

const parseTimeMinutes = (time: string) => {
  const match = time.match(/^(\d{1,2}):([0-5]\d)(?:\s?(AM|PM))?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (match[3]) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  } else if (hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
};

const prepareSchedule = async (
  requestedDays: any[],
  startDate: Date,
  endDate: Date,
): Promise<{ days: PreparedScheduleDay[] } | { error: string }> => {
  const seenDayNumbers = new Set<number>();
  const preparedDays: PreparedScheduleDay[] = [];

  for (const requestedDay of requestedDays) {
    const dayNumber = Number(requestedDay?.dayNumber);
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || seenDayNumbers.has(dayNumber)) {
      return { error: 'رقم يوم الرحلة غير صالح أو مكرر.' };
    }
    seenDayNumbers.add(dayNumber);

    const date = requestedDay.date === undefined
      ? new Date(dateOnly(startDate) + (dayNumber - 1) * 86400000)
      : isValidDate(requestedDay.date) ? new Date(requestedDay.date) : null;
    if (!date || dateOnly(date) < dateOnly(startDate) || dateOnly(date) > dateOnly(endDate)) {
      return { error: 'تاريخ أحد الأيام خارج فترة الرحلة.' };
    }

    if (requestedDay.items !== undefined && !Array.isArray(requestedDay.items)) {
      return { error: 'قائمة محطات أحد الأيام غير صالحة.' };
    }
    const requestedItems = requestedDay.items || [];
    const items: PreparedScheduleItem[] = [];
    for (let index = 0; index < requestedItems.length; index += 1) {
      const requestedItem = requestedItems[index] || {};
      const startTime = requestedItem.startTime || requestedItem.time || undefined;
      const endTime = requestedItem.endTime || undefined;
      const startMinutes = startTime ? parseTimeMinutes(startTime) : null;
      const endMinutes = endTime ? parseTimeMinutes(endTime) : null;
      if ((startTime && startMinutes === null) || (endTime && endMinutes === null)) {
        return { error: 'أوقات المحطات يجب أن تكون بصيغة ساعة صحيحة.' };
      }
      if (startMinutes !== null && endMinutes !== null && endMinutes <= startMinutes) {
        return { error: 'وقت نهاية المحطة يجب أن يأتي بعد وقت بدايتها.' };
      }

      const transportModes = ['walk', 'car', 'bus', 'taxi', 'metro'];
      if (requestedItem.transportMode && !transportModes.includes(requestedItem.transportMode)) {
        return { error: 'وسيلة التنقل المختارة غير صالحة.' };
      }

      let place: { _id: mongoose.Types.ObjectId } | null = null;
      if (requestedItem.placeId && mongoose.Types.ObjectId.isValid(String(requestedItem.placeId))) {
        place = await Place.findOne({
          _id: requestedItem.placeId,
          isActive: { $ne: false },
        }).select('_id').lean() as { _id: mongoose.Types.ObjectId } | null;
      } else if (requestedItem.placeName) {
        const escapedName = String(requestedItem.placeName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        place = await Place.findOne({
          $or: [{ nameAr: new RegExp(escapedName, 'i') }, { nameEn: new RegExp(escapedName, 'i') }],
          isActive: { $ne: false },
        }).select('_id').lean() as { _id: mongoose.Types.ObjectId } | null;
      }
      if (!place) return { error: 'تعذر العثور على أحد الأماكن المختارة. حدّث الصفحة ثم أعد اختياره.' };

      items.push({
        placeId: place._id,
        startTime,
        endTime,
        transportMode: requestedItem.transportMode,
        notes: requestedItem.notes || requestedItem.location,
        orderIndex: Number.isInteger(requestedItem.orderIndex) ? requestedItem.orderIndex : index,
      });
    }

    preparedDays.push({
      dayNumber,
      date,
      titleAr: requestedDay.titleAr,
      titleEn: requestedDay.titleEn,
      notes: requestedDay.notes,
      items,
    });
  }

  return { days: preparedDays };
};

const replaceItineraryDays = async (itineraryId: mongoose.Types.ObjectId, days: PreparedScheduleDay[]) => {
  const existingDays = await ItineraryDay.find({ itineraryId }).select('_id').lean();
  const existingDayIds = existingDays.map((day) => day._id);
  if (existingDayIds.length) {
    await ItineraryItem.deleteMany({ itineraryDayId: { $in: existingDayIds } });
  }
  await ItineraryDay.deleteMany({ itineraryId });

  for (const scheduleDay of days) {
    const day = await ItineraryDay.create({
      itineraryId,
      dayNumber: scheduleDay.dayNumber,
      date: scheduleDay.date,
      titleAr: scheduleDay.titleAr,
      titleEn: scheduleDay.titleEn,
      notes: scheduleDay.notes,
    });
    if (scheduleDay.items.length) {
      await ItineraryItem.insertMany(scheduleDay.items.map((item) => ({
        ...item,
        itineraryDayId: day._id,
      })));
    }
  }
};

const attachItineraryDays = async (itineraries: any[]) => {
  if (!itineraries.length) return itineraries;
  const itineraryIds = itineraries.map((itinerary) => itinerary._id);
  const days = await ItineraryDay.find({ itineraryId: { $in: itineraryIds } })
    .sort({ dayNumber: 1 })
    .lean();
  const dayIds = days.map((day) => day._id);
  const items = dayIds.length
    ? await ItineraryItem.find({ itineraryDayId: { $in: dayIds } })
      .populate('placeId', '_id nameAr nameEn category addressAr latitude longitude')
      .sort({ orderIndex: 1 })
      .lean()
    : [];
  const itemsByDay: Record<string, typeof items> = {};
  for (const item of items) {
    const dayId = String(item.itineraryDayId);
    if (!itemsByDay[dayId]) itemsByDay[dayId] = [];
    itemsByDay[dayId].push(item);
  }
  const daysByItinerary: Record<string, any[]> = {};
  for (const day of days) {
    const itineraryId = String(day.itineraryId);
    if (!daysByItinerary[itineraryId]) daysByItinerary[itineraryId] = [];
    daysByItinerary[itineraryId].push({
      ...day,
      items: itemsByDay[String(day._id)] || [],
    });
  }
  return itineraries.map((itinerary) => ({
    ...itinerary,
    days: daysByItinerary[String(itinerary._id)] || [],
  }));
};

export const createItinerary = async (req: any, res: Response) => {
  try {
    const userId = req.user?.id;
    const { titleAr, startDate: rawStartDate, endDate: rawEndDate } = req.body;
    if (!userId) return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول لإنشاء خطة.' });
    if (typeof titleAr !== 'string' || !titleAr.trim() || !isValidDate(rawStartDate) || !isValidDate(rawEndDate)) {
      return res.status(400).json({ success: false, message: 'أدخل عنوان الرحلة وتاريخي البداية والنهاية بشكل صحيح.' });
    }
    const startDate = new Date(rawStartDate);
    const endDate = new Date(rawEndDate);
    if (dateOnly(endDate) < dateOnly(startDate)) {
      return res.status(400).json({ success: false, message: 'تاريخ نهاية الرحلة يجب ألا يسبق تاريخ بدايتها.' });
    }

    if (req.body.days !== undefined && !Array.isArray(req.body.days)) {
      return res.status(400).json({ success: false, message: 'تفاصيل أيام الرحلة غير صالحة.' });
    }
    const requestedDays = req.body.days || [];
    const preparedSchedule = await prepareSchedule(requestedDays, startDate, endDate);
    if ('error' in preparedSchedule) return res.status(400).json({ success: false, message: preparedSchedule.error });

    const itinerary = await Itinerary.create({
      userId,
      titleAr: titleAr.trim(),
      titleEn: req.body.titleEn || null,
      descriptionAr: req.body.descriptionAr || null,
      descriptionEn: req.body.descriptionEn || null,
      startDate,
      endDate,
      isPublic: req.body.isPublic === true,
      likesCount: 0,
      viewsCount: 0,
    });

    await replaceItineraryDays(itinerary._id, preparedSchedule.days);
    const [savedItinerary] = await attachItineraryDays([itinerary.toObject()]);

    res.status(201).json({ success: true, data: savedItinerary });
  } catch (error: any) {
    console.error('createItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getUserItineraries = async (req: any, res: Response) => {
  try {
    const userId = req.user?.id;
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const filter: any = { userId };
    if (req.query.isPublic !== undefined) filter.isPublic = String(req.query.isPublic) === 'true';

    const count = await Itinerary.countDocuments(filter);
    const itineraries = await Itinerary.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const itinerariesWithDays = await attachItineraryDays(itineraries);

    res.json({ success: true, count, data: itinerariesWithDays, pagination: { page, limit, totalPages: Math.ceil(count / limit) } });
  } catch (error: any) {
    console.error('getUserItineraries:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getPublicItineraries = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const search = req.query.search as string;

    const filter: any = { isPublic: true };
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { titleAr: regex },
        { titleEn: regex },
        { descriptionAr: regex },
        { descriptionEn: regex },
      ];
    }

    const count = await Itinerary.countDocuments(filter);
    const itineraries = await Itinerary.find(filter)
      .populate('userId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    res.json({ success: true, count, data: itineraries, pagination: { page, limit, totalPages: Math.ceil(count / limit) } });
  } catch (error: any) {
    console.error('getPublicItineraries:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getItinerary = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: 'Itinerary not found' });
    }
    const itinerary = await Itinerary.findById(id)
      .populate('userId', 'firstName lastName avatarUrl')
      .lean();

    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });
    const ownerId = (itinerary.userId as any)?._id || itinerary.userId;
    if (!itinerary.isPublic && String(ownerId) !== String((req as any).user?.id || '')) {
      return res.status(404).json({ success: false, message: 'Itinerary not found' });
    }
    const [itineraryWithDays] = await attachItineraryDays([itinerary]);
    res.json({ success: true, data: itineraryWithDays });
  } catch (error: any) {
    console.error('getItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateItinerary = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول لتعديل الخطة.' });
    const itinerary = await Itinerary.findOne({ _id: id, userId });
    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });

    const { titleAr, titleEn, descriptionAr, descriptionEn, startDate: rawStartDate, endDate: rawEndDate, isPublic } = req.body;
    const startDate = rawStartDate === undefined ? itinerary.startDate : isValidDate(rawStartDate) ? new Date(rawStartDate) : null;
    const endDate = rawEndDate === undefined ? itinerary.endDate : isValidDate(rawEndDate) ? new Date(rawEndDate) : null;
    if (!startDate || !endDate || dateOnly(endDate) < dateOnly(startDate)) {
      return res.status(400).json({ success: false, message: 'تحقق من تاريخي بداية الرحلة ونهايتها.' });
    }
    if (titleAr !== undefined && (typeof titleAr !== 'string' || !titleAr.trim())) {
      return res.status(400).json({ success: false, message: 'عنوان الرحلة مطلوب.' });
    }
    if (req.body.days !== undefined && !Array.isArray(req.body.days)) {
      return res.status(400).json({ success: false, message: 'تفاصيل أيام الرحلة غير صالحة.' });
    }

    const preparedSchedule = Array.isArray(req.body.days)
      ? await prepareSchedule(req.body.days, startDate, endDate)
      : null;
    if (preparedSchedule && 'error' in preparedSchedule) return res.status(400).json({ success: false, message: preparedSchedule.error });

    if (titleAr !== undefined) itinerary.titleAr = titleAr.trim();
    if (titleEn !== undefined) itinerary.titleEn = titleEn;
    if (descriptionAr !== undefined) itinerary.descriptionAr = descriptionAr;
    if (descriptionEn !== undefined) itinerary.descriptionEn = descriptionEn;
    itinerary.startDate = startDate;
    itinerary.endDate = endDate;
    if (typeof isPublic === 'boolean') itinerary.isPublic = isPublic;
    await itinerary.save();
    if (preparedSchedule) await replaceItineraryDays(itinerary._id, preparedSchedule.days);
    const [updatedItinerary] = await attachItineraryDays([itinerary.toObject()]);

    res.json({ success: true, data: updatedItinerary });
  } catch (error: any) {
    console.error('updateItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const deleteItinerary = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const itinerary = await Itinerary.findOneAndDelete({ _id: id, userId });
    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });

    // Delete associated days and items
    const dayIds = (await ItineraryDay.find({ itineraryId: id }).select('_id').lean()).map((day) => day._id);
    await ItineraryDay.deleteMany({ itineraryId: id });
    if (dayIds.length) await ItineraryItem.deleteMany({ itineraryDayId: { $in: dayIds } });

    res.json({ success: true, message: 'Itinerary deleted' });
  } catch (error: any) {
    console.error('deleteItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const copyItinerary = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const src = await Itinerary.findById(id);
    if (!src) return res.status(404).json({ success: false, message: 'Not found' });
    const copy = await Itinerary.create({
      userId: req.user?.id,
      titleAr: src.titleAr,
      titleEn: src.titleEn,
      descriptionAr: src.descriptionAr,
      descriptionEn: src.descriptionEn,
      startDate: src.startDate,
      endDate: src.endDate,
      isPublic: false,
      likesCount: 0,
      viewsCount: 0,
    });
    const sourceDays = await ItineraryDay.find({ itineraryId: src._id }).sort({ dayNumber: 1 }).lean();
    for (const sourceDay of sourceDays) {
      const copiedDay = await ItineraryDay.create({
        itineraryId: copy._id,
        dayNumber: sourceDay.dayNumber,
        date: sourceDay.date,
        titleAr: sourceDay.titleAr,
        titleEn: sourceDay.titleEn,
        notes: sourceDay.notes,
      });
      const sourceItems = await ItineraryItem.find({ itineraryDayId: sourceDay._id }).sort({ orderIndex: 1 }).lean();
      for (const sourceItem of sourceItems) {
        await ItineraryItem.create({
          itineraryDayId: copiedDay._id,
          placeId: sourceItem.placeId,
          startTime: sourceItem.startTime,
          endTime: sourceItem.endTime,
          transportMode: sourceItem.transportMode,
          notes: sourceItem.notes,
          orderIndex: sourceItem.orderIndex,
        });
      }
    }
    const [copyWithDays] = await attachItineraryDays([copy.toObject()]);
    res.status(201).json({ success: true, data: copyWithDays });
  } catch (error: any) {
    console.error('copyItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const shareItinerary = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول لمشاركة الخطة.' });
    const itinerary = await Itinerary.findOneAndUpdate(
      { _id: id, userId },
      { isPublic: true },
      { new: true },
    ).lean();
    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });
    const publicUrl = `${process.env.FRONTEND_URL || process.env.CLIENT_URL || ''}/itineraries/shared/${id}`;
    res.json({
      success: true,
      data: {
        shareUrl: publicUrl,
        shareToken: id,
        itinerary,
      },
    });
  } catch (error: any) {
    console.error('shareItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const likeItinerary = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const itinerary = await Itinerary.findByIdAndUpdate(id, { $inc: { likesCount: 1 } }, { new: true }).lean();
    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });
    res.json({ success: true, data: itinerary });
  } catch (error: any) {
    console.error('likeItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const addDayToItinerary = async (req: any, res: Response) => {
  try {
    const { id: itineraryId } = req.params;
    const { dayNumber, date } = req.body;

    const day = await ItineraryDay.create({
      itineraryId,
      dayNumber,
      date: new Date(date),
    });

    res.status(201).json({ success: true, data: day });
  } catch (error: any) {
    console.error('addDayToItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const addItemToDay = async (req: any, res: Response) => {
  try {
    const { dayId } = req.params;
    const { placeId, startTime, endTime, transportMode, notes, orderIndex } = req.body;

    const day = await ItineraryDay.findById(dayId);
    if (!day) return res.status(404).json({ success: false, message: 'Itinerary day not found' });

    const item = await ItineraryItem.create({
      itineraryDayId: day._id,
      placeId,
      startTime,
      endTime,
      transportMode,
      notes,
      orderIndex,
    });

    res.status(201).json({ success: true, data: item });
  } catch (error: any) {
    console.error('addItemToDay:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
