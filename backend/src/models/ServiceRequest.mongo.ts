import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IServiceRequest extends Document {
  requestType: 'shopping' | 'transport' | 'luggage';
  userId: Types.ObjectId;
  status: string;
  details: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}

const ServiceRequestSchema = new Schema<IServiceRequest>({
  requestType: { type: String, required: true, enum: ['shopping', 'transport', 'luggage'], index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, required: true, default: 'pending' },
  details: { type: Schema.Types.Mixed, required: true, default: {} },
}, { timestamps: true });

ServiceRequestSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IServiceRequest>('ServiceRequest', ServiceRequestSchema);
