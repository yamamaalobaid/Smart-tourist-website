import { Request, Response } from 'express';
import { Itinerary, ItineraryDay, ItineraryItem, Place, User } from '../models';

// Minimal itinerary controller for MongoDB migration
export const createItinerary = async (req: any, res: Response) => {
  try {
    const userId = req.user?.id;
    const { titleAr, startDate, endDate } = req.body;
    if (!userId || !titleAr || !startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'missing required fields' });
    }

    const itinerary = await Itinerary.create({
      userId,
      titleAr,
      titleEn: req.body.titleEn || null,
      descriptionAr: req.body.descriptionAr || null,
      descriptionEn: req.body.descriptionEn || null,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      isPublic: req.body.isPublic || false,
      likesCount: 0,
      viewsCount: 0,
    });

    const requestedDays = Array.isArray(req.body.days) ? req.body.days : [];
    for (const requestedDay of requestedDays) {
      const dayNumber = Number(requestedDay.dayNumber);
      if (!Number.isInteger(dayNumber) || dayNumber < 1) continue;
      const day = await ItineraryDay.create({
        itineraryId: itinerary._id,
        dayNumber,
        date: startDate ? new Date(new Date(startDate).getTime() + (dayNumber - 1) * 86400000) : new Date(startDate),
      });
      const requestedItems = Array.isArray(requestedDay.items) ? requestedDay.items : [];
      for (let index = 0; index < requestedItems.length; index += 1) {
        const requestedItem = requestedItems[index];
        let place = null;
        if (requestedItem.placeId) {
          place = await Place.findById(requestedItem.placeId).select('_id').lean();
        } else if (requestedItem.placeName) {
          const escapedName = String(requestedItem.placeName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          place = await Place.findOne({
            $or: [{ nameAr: new RegExp(escapedName, 'i') }, { nameEn: new RegExp(escapedName, 'i') }],
            isActive: { $ne: false },
          }).select('_id').lean();
        }
        if (!place) continue;
        await ItineraryItem.create({
          itineraryDayId: day._id,
          placeId: place._id,
          startTime: requestedItem.time,
          notes: requestedItem.location,
          orderIndex: index,
        });
      }
    }

    res.status(201).json({ success: true, data: itinerary });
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
    const itineraries = await Itinerary.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean();

    res.json({ success: true, count, data: itineraries, pagination: { page, limit, totalPages: Math.ceil(count / limit) } });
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
    const itinerary = await Itinerary.findById(id)
      .populate('userId', 'firstName lastName avatarUrl')
      .lean();

    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });

    const days = await ItineraryDay.find({ itineraryId: id }).sort({ dayNumber: 1 }).lean();
    const dayIds = days.map((day) => day._id);
    const items = dayIds.length
      ? await ItineraryItem.find({ itineraryDayId: { $in: dayIds } })
        .populate('placeId', 'nameAr nameEn category featuredImage')
        .sort({ orderIndex: 1 })
        .lean()
      : [];
    const itemsByDay: Record<string, typeof items> = {};

    items.forEach((item) => {
      const dayId = String(item.itineraryDayId);
      if (!itemsByDay[dayId]) itemsByDay[dayId] = [];
      itemsByDay[dayId].push(item);
    });

    const daysWithItems = days.map((day) => ({
      ...day,
      items: itemsByDay[String(day._id)] || [],
    }));

    res.json({ success: true, data: { ...itinerary, days: daysWithItems } });
  } catch (error: any) {
    console.error('getItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateItinerary = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const updates = req.body;

    const itinerary = await Itinerary.findOneAndUpdate(
      { _id: id, userId },
      updates,
      { new: true }
    ).lean();

    if (!itinerary) return res.status(404).json({ success: false, message: 'Itinerary not found' });

    res.json({ success: true, data: itinerary });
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
    res.status(201).json({ success: true, data: copy });
  } catch (error: any) {
    console.error('copyItinerary:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const shareItinerary = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const itinerary = await Itinerary.findByIdAndUpdate(id, { isPublic: true }, { new: true }).lean();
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