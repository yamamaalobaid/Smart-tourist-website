import { Request, Response } from 'express';
import ReferenceData, { ReferenceDataType } from '../models/ReferenceData.mongo';

const allowedTypes: ReferenceDataType[] = ['emergency', 'health_facility', 'vaccination', 'transport', 'shopping', 'time_mirror'];

export const listReferenceData = async (req: Request, res: Response) => {
  const type = req.query.type as ReferenceDataType | undefined;
  const filter = type && allowedTypes.includes(type) ? { type, isActive: true } : { isActive: true };
  const records = await ReferenceData.find(filter).sort({ type: 1, key: 1 }).lean();
  return res.json({ success: true, data: records });
};

export const upsertReferenceData = async (req: Request, res: Response) => {
  const { type, key, data, isActive = true } = req.body || {};
  if (!allowedTypes.includes(type) || typeof key !== 'string' || !key.trim() || !data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ success: false, message: 'بيانات المرجع غير صالحة' });
  }
  const record = await ReferenceData.findOneAndUpdate(
    { type, key: key.trim() },
    { data, isActive: Boolean(isActive) },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  return res.json({ success: true, data: record });
};

export const deleteReferenceData = async (req: Request, res: Response) => {
  const record = await ReferenceData.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!record) return res.status(404).json({ success: false, message: 'المرجع غير موجود' });
  return res.json({ success: true, data: record });
};
