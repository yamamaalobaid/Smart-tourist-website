"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteReferenceData = exports.upsertReferenceData = exports.listReferenceData = void 0;
const ReferenceData_mongo_1 = __importDefault(require("../models/ReferenceData.mongo"));
const allowedTypes = ['emergency', 'health_facility', 'vaccination', 'transport', 'shopping'];
const listReferenceData = async (req, res) => {
    const type = req.query.type;
    const filter = type && allowedTypes.includes(type) ? { type, isActive: true } : { isActive: true };
    const records = await ReferenceData_mongo_1.default.find(filter).sort({ type: 1, key: 1 }).lean();
    return res.json({ success: true, data: records });
};
exports.listReferenceData = listReferenceData;
const upsertReferenceData = async (req, res) => {
    const { type, key, data, isActive = true } = req.body || {};
    if (!allowedTypes.includes(type) || typeof key !== 'string' || !key.trim() || !data || typeof data !== 'object' || Array.isArray(data)) {
        return res.status(400).json({ success: false, message: 'بيانات المرجع غير صالحة' });
    }
    const record = await ReferenceData_mongo_1.default.findOneAndUpdate({ type, key: key.trim() }, { data, isActive: Boolean(isActive) }, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true });
    return res.json({ success: true, data: record });
};
exports.upsertReferenceData = upsertReferenceData;
const deleteReferenceData = async (req, res) => {
    const record = await ReferenceData_mongo_1.default.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!record)
        return res.status(404).json({ success: false, message: 'المرجع غير موجود' });
    return res.json({ success: true, data: record });
};
exports.deleteReferenceData = deleteReferenceData;
