import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMedicationSchedule extends Document {
  userId: Types.ObjectId;
  medicationName: string;
  dosage: string;
  schedule: Record<string, unknown>;
  timezone: string;
  createdAt?: Date;
}

const MedicationScheduleSchema = new Schema<IMedicationSchedule>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  medicationName: { type: String, required: true, trim: true },
  dosage: { type: String, required: true, trim: true },
  schedule: { type: Schema.Types.Mixed, required: true },
  timezone: { type: String, default: 'Asia/Damascus' },
}, { timestamps: true });

export default mongoose.model<IMedicationSchedule>('MedicationSchedule', MedicationScheduleSchema);
