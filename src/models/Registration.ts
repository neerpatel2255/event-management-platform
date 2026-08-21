import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRegistration extends Document {
  eventId: mongoose.Types.ObjectId;
  attendeeId: mongoose.Types.ObjectId;
  qrToken: string;
  tokenUsed: boolean;
  checkedIn: boolean;
  checkedInAt: Date | null;
  checkedInStation: string | null;
  paymentStatus: 'not_required' | 'pending' | 'paid' | 'failed';
  amountPaid?: number;
  mockPaymentId?: string;
  expiresAt?: Date;
  createdAt: Date;
}

const RegistrationSchema = new Schema<IRegistration>({
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  attendeeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  qrToken: { type: String, required: true, unique: true },
  tokenUsed: { type: Boolean, default: false },
  checkedIn: { type: Boolean, default: false },
  checkedInAt: { type: Date, default: null },
  checkedInStation: { type: String, default: null },
  paymentStatus: { type: String, enum: ['not_required', 'pending', 'paid', 'failed'], default: 'not_required' },
  amountPaid: { type: Number },
  mockPaymentId: { type: String },
  expiresAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

export const Registration: Model<IRegistration> = mongoose.models.Registration || mongoose.model<IRegistration>('Registration', RegistrationSchema);
export default Registration;
