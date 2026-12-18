import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAnalyticsEvent extends Document {
  eventName: string;
  path?: string;
  sessionId?: string;
  userId?: Types.ObjectId;
  metadata?: Record<string, string | number | boolean>;
  createdAt?: Date;
}

const AnalyticsEventSchema = new Schema<IAnalyticsEvent>({
  eventName: { type: String, required: true, trim: true, maxlength: 80 },
  path: { type: String, maxlength: 300 },
  sessionId: { type: String, maxlength: 120, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

AnalyticsEventSchema.index({ createdAt: -1 });
AnalyticsEventSchema.index({ eventName: 1, createdAt: -1 });

export default mongoose.model<IAnalyticsEvent>('AnalyticsEvent', AnalyticsEventSchema);
