import mongoose, { Document, Schema, Types } from 'mongoose';

export type BusinessStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface IBusiness extends Document {
  ownerId: Types.ObjectId;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  category: string;
  addressAr?: string;
  addressEn?: string;
  phone?: string;
  email?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  serviceDetails?: Record<string, unknown>;
  paymentQrImage?: string;
  status: BusinessStatus;
  isVerified: boolean;
  rejectionReason?: string;
  placeId?: Types.ObjectId;
}

const BusinessSchema = new Schema<IBusiness>({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  nameAr: { type: String, required: true, trim: true },
  nameEn: { type: String, required: true, trim: true },
  descriptionAr: String,
  descriptionEn: String,
  category: { type: String, required: true },
  addressAr: String,
  addressEn: String,
  phone: String,
  email: String,
  website: String,
  latitude: Number,
  longitude: Number,
  serviceDetails: { type: Schema.Types.Mixed, default: {} },
  paymentQrImage: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending', index: true },
  isVerified: { type: Boolean, default: false, index: true },
  rejectionReason: String,
  placeId: { type: Schema.Types.ObjectId, ref: 'Place' },
}, { timestamps: true });

export default mongoose.model<IBusiness>('Business', BusinessSchema);
