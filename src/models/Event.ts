import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IEvent extends Document {
  name: string;
  date: Date;
  capacity: number;
  registeredCount: number;
  location?: string;
  description?: string;
  organizerId: mongoose.Types.ObjectId;
  isPaid: boolean;
  price?: number;
  currency: string;
  createdAt: Date;
}

const EventSchema = new Schema<IEvent>({
  name: { type: String, required: true },
  date: { type: Date, required: true },
  capacity: { type: Number, required: true },
  registeredCount: { type: Number, default: 0 },
  location: { type: String, default: 'TBA' },
  description: { type: String, default: '' },
  organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  isPaid: { type: Boolean, default: false },
  price: { type: Number },
  currency: { type: String, default: 'USD' },
  createdAt: { type: Date, default: Date.now },
});

export const Event: Model<IEvent> = mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema);
export default Event;
