import mongoose, { Document, Schema } from 'mongoose';

export type ReferenceDataType = 'emergency' | 'health_facility' | 'vaccination' | 'transport' | 'shopping' | 'time_mirror';

export interface IReferenceData extends Document {
  type: ReferenceDataType;
  key: string;
  data: Record<string, unknown>;
  isActive: boolean;
}

const ReferenceDataSchema = new Schema<IReferenceData>({
  type: { type: String, required: true, enum: ['emergency', 'health_facility', 'vaccination', 'transport', 'shopping', 'time_mirror'], index: true },
  key: { type: String, required: true, trim: true },
  data: { type: Schema.Types.Mixed, required: true, default: {} },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

ReferenceDataSchema.index({ type: 1, key: 1 }, { unique: true });

export default mongoose.model<IReferenceData>('ReferenceData', ReferenceDataSchema);
