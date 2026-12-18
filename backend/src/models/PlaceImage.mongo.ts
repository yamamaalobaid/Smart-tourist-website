import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPlaceImage extends Document {
  placeId: Types.ObjectId;
  imageUrl: string;
  captionAr?: string;
  captionEn?: string;
  isPrimary: boolean;
  displayOrder: number;
  uploadedBy: Types.ObjectId;
  moderationStatus?: 'pending' | 'approved' | 'rejected';
  createdAt?: Date;
  updatedAt?: Date;
}

const PlaceImageSchema = new Schema<IPlaceImage>({
  placeId: { type: Schema.Types.ObjectId, ref: 'Place', required: true },
  imageUrl: { type: String, required: true },
  captionAr: String,
  captionEn: String,
  isPrimary: { type: Boolean, default: false },
  displayOrder: { type: Number, default: 1 },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  moderationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved', index: true },
}, { timestamps: true });

export default mongoose.model<IPlaceImage>('PlaceImage', PlaceImageSchema);
