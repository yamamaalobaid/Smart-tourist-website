import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IBooking extends Document {
  bookingNumber: string;
  userId: Types.ObjectId;
  placeId: Types.ObjectId;
  serviceType: string;
  startDate?: Date;
  endDate?: Date;
  bookingDate: Date;
  numberOfGuests: number;
  totalAmount: number;
  currency: string;
  status: string;
  serviceStatus?: string;
  paymentStatus: string;
  paymentMethod?: string;
  transactionId?: string;
  specialRequests?: string;
  serviceDetails?: Record<string, string | number>;
  cancellationReason?: string;
  providerMessage?: string;
  confirmedAt?: Date;
  cancelledAt?: Date;
  completedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const BookingSchema = new Schema<IBooking>({
  bookingNumber: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  placeId: { type: Schema.Types.ObjectId, ref: 'Place', required: true },
  serviceType: { type: String, required: true, enum: ['tour', 'hotel', 'restaurant', 'activity', 'transport'] },
  startDate: Date,
  endDate: Date,
  bookingDate: { type: Date, required: true },
  numberOfGuests: { type: Number, required: true, default: 1 },
  totalAmount: { type: Number, required: true, default: 0 },
  currency: { type: String, required: true, default: 'SYP' },
  status: { type: String, required: true, default: 'pending', enum: ['pending', 'confirmed', 'completed', 'cancelled'] },
  serviceStatus: { type: String, default: 'requested', enum: ['requested', 'accepted', 'driver_assigned', 'picked_up', 'in_transit', 'delivered', 'approved', 'active', 'returned', 'completed', 'cancelled'] },
  paymentStatus: { type: String, required: true, default: 'pending', enum: ['pending', 'submitted', 'paid', 'failed', 'refunded'] },
  paymentMethod: String,
  transactionId: String,
  specialRequests: String,
  serviceDetails: { type: Schema.Types.Mixed, default: {} },
  cancellationReason: String,
  providerMessage: { type: String, maxlength: 1000 },
  confirmedAt: Date,
  cancelledAt: Date,
  completedAt: Date,
}, { timestamps: true });


export default mongoose.model<IBooking>('Booking', BookingSchema);
