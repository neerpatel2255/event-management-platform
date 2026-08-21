import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICheckinAttemptLog extends Document {
  registrationId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  station: string;
  attemptedAt: Date;
  source: 'online' | 'offline-sync';
  result: 'success' | 'duplicate-rejected' | 'invalid-token' | 'invalid-payment-status';
}

const CheckinAttemptLogSchema = new Schema<ICheckinAttemptLog>({
  registrationId: { type: Schema.Types.ObjectId, ref: 'Registration', required: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  station: { type: String, required: true },
  attemptedAt: { type: Date, required: true },
  source: { type: String, enum: ['online', 'offline-sync'], required: true },
  result: { type: String, enum: ['success', 'duplicate-rejected', 'invalid-token', 'invalid-payment-status'], required: true },
});

export const CheckinAttemptLog: Model<ICheckinAttemptLog> = mongoose.models.CheckinAttemptLog || mongoose.model<ICheckinAttemptLog>('CheckinAttemptLog', CheckinAttemptLogSchema);
export default CheckinAttemptLog;
