import { POST as CheckinPOST } from '@/app/api/registrations/[id]/checkin/route';
import { POST as RegisterPOST } from '@/app/api/events/[id]/register/route';
import { POST as MockPayPOST } from '@/app/api/registrations/[id]/mock-pay/route';
import { POST as CleanupPOST } from '@/app/api/admin/cleanup-expired-carts/route';
import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Event } from '@/models/Event';
import { Registration } from '@/models/Registration';
import { User } from '@/models/User';
import { CheckinAttemptLog } from '@/models/CheckinAttemptLog';

// Mock auth module
jest.mock('@/lib/auth', () => ({
  requireAuth: jest.fn(),
}));

import { requireAuth } from '@/lib/auth';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET = 'test-secret';
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Event.deleteMany({});
  await Registration.deleteMany({});
  await User.deleteMany({});
  await CheckinAttemptLog.deleteMany({});
  jest.clearAllMocks();
  
  // Mock fetch for the webhook to prevent actual network calls during tests
  global.fetch = jest.fn(() => Promise.resolve({ ok: true })) as jest.Mock;
});

function createRequest(url: string, body: any) {
  return new NextRequest(new URL(url, 'http://localhost:3000'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('Check-in and Registration Logic', () => {
  it('1. A valid un-checked-in ticket successfully checks in and sets checkedIn: true', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Test Event', date: new Date(), capacity: 10, organizerId: new mongoose.Types.ObjectId() });
    const reg = await Registration.create({ eventId: event._id, attendeeId: attendee._id, qrToken: 'token123' });

    (requireAuth as jest.Mock).mockReturnValue({ userId: new mongoose.Types.ObjectId().toString(), role: 'organizer' });

    const req = createRequest(`/api/registrations/${reg._id}/checkin`, { qrToken: 'token123' });
    const res = await CheckinPOST(req, { params: { id: reg._id.toString() } });
    
    expect(res.status).toBe(200);
    const updatedReg = await Registration.findById(reg._id);
    expect(updatedReg?.checkedIn).toBe(true);
    expect(updatedReg?.tokenUsed).toBe(true);
  });

  it('2. A second check-in attempt on the same ticket returns a 409 duplicate conflict', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Test Event', date: new Date(), capacity: 10, organizerId: new mongoose.Types.ObjectId() });
    const reg = await Registration.create({ eventId: event._id, attendeeId: attendee._id, qrToken: 'token123', checkedIn: true, tokenUsed: true });

    (requireAuth as jest.Mock).mockReturnValue({ userId: new mongoose.Types.ObjectId().toString(), role: 'organizer' });

    const req = createRequest(`/api/registrations/${reg._id}/checkin`, { qrToken: 'token123' });
    const res = await CheckinPOST(req, { params: { id: reg._id.toString() } });
    
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toContain('Already checked in');
  });

  it('3. An offline sync payload preserves and saves the original clientScannedAt timestamp', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Test Event', date: new Date(), capacity: 10, organizerId: new mongoose.Types.ObjectId() });
    const reg = await Registration.create({ eventId: event._id, attendeeId: attendee._id, qrToken: 'token123' });

    (requireAuth as jest.Mock).mockReturnValue({ userId: new mongoose.Types.ObjectId().toString(), role: 'organizer' });

    const pastDate = new Date('2025-01-01T12:00:00Z');
    const req = createRequest(`/api/registrations/${reg._id}/checkin`, { qrToken: 'token123', clientScannedAt: pastDate.toISOString() });
    const res = await CheckinPOST(req, { params: { id: reg._id.toString() } });
    
    expect(res.status).toBe(200);
    const updatedReg = await Registration.findById(reg._id);
    expect(updatedReg?.checkedInAt?.toISOString()).toBe(pastDate.toISOString());
  });

  it('4. Registration fails with 409 when event reaches exact capacity', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    // Event has capacity 1, and registeredCount is already 1
    const event = await Event.create({ name: 'Test Event', date: new Date(), capacity: 1, registeredCount: 1, organizerId: new mongoose.Types.ObjectId() });

    (requireAuth as jest.Mock).mockReturnValue({ userId: attendee._id.toString(), role: 'attendee' });

    const req = createRequest(`/api/events/${event._id}/register`, {});
    const res = await RegisterPOST(req, { params: { id: event._id.toString() } });
    
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toBe('Event is full');
  });

  it('5. Registration for a paid event returns paymentStatus: pending', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Paid Event', date: new Date(), capacity: 10, organizerId: new mongoose.Types.ObjectId(), isPaid: true, price: 100 });

    (requireAuth as jest.Mock).mockReturnValue({ userId: attendee._id.toString(), role: 'attendee' });

    const req = createRequest(`/api/events/${event._id}/register`, {});
    const res = await RegisterPOST(req, { params: { id: event._id.toString() } });
    
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.registration.paymentStatus).toBe('pending');
    expect(data.qrDataUrl).toBe(''); // QR code should not be generated for pending
  });

  it('6. Scanner rejects check-in for a pending registration', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Paid Event', date: new Date(), capacity: 10, organizerId: new mongoose.Types.ObjectId(), isPaid: true, price: 100 });
    const reg = await Registration.create({ eventId: event._id, attendeeId: attendee._id, qrToken: 'token_pending', paymentStatus: 'pending', expiresAt: new Date(Date.now() + 10000) });

    (requireAuth as jest.Mock).mockReturnValue({ userId: new mongoose.Types.ObjectId().toString(), role: 'organizer' });

    const req = createRequest(`/api/registrations/${reg._id}/checkin`, { qrToken: 'token_pending' });
    const res = await CheckinPOST(req, { params: { id: reg._id.toString() } });
    expect(res.status).toBe(402);
    const data = await res.json();
    expect(data.error).toContain('Payment status: pending');
  });

  it('7. Mock payment endpoint updates status to paid and allows check-in', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Paid Event', date: new Date(), capacity: 10, organizerId: new mongoose.Types.ObjectId(), isPaid: true, price: 100 });
    const reg = await Registration.create({ eventId: event._id, attendeeId: attendee._id, qrToken: 'token_paid', paymentStatus: 'pending', expiresAt: new Date(Date.now() + 10000) });

    (requireAuth as jest.Mock).mockReturnValue({ userId: attendee._id.toString(), role: 'attendee' });

    // Since it's imported at the top, we can use MockPayPOST directly.
    const payReq = createRequest(`/api/registrations/${reg._id}/mock-pay`, {});
    const payRes = await MockPayPOST(payReq, { params: { id: reg._id.toString() } });
    expect(payRes.status).toBe(200);

    const updatedReg = await Registration.findById(reg._id);
    expect(updatedReg?.paymentStatus).toBe('paid');

    // Now checkin should succeed
    (requireAuth as jest.Mock).mockReturnValue({ userId: new mongoose.Types.ObjectId().toString(), role: 'organizer' });
    const checkinReq = createRequest(`/api/registrations/${reg._id}/checkin`, { qrToken: 'token_paid' });
    const checkinRes = await CheckinPOST(checkinReq, { params: { id: reg._id.toString() } });
    expect(checkinRes.status).toBe(200);
  });

  it('8. Admin cleanup endpoint restores capacity for expired carts', async () => {
    const attendee = await User.create({ name: 'Test User', email: 'test@example.com', passwordHash: '123', role: 'attendee' });
    const event = await Event.create({ name: 'Paid Event', date: new Date(), capacity: 10, registeredCount: 1, organizerId: new mongoose.Types.ObjectId(), isPaid: true, price: 100 });
    // Create an expired registration
    const reg = await Registration.create({ eventId: event._id, attendeeId: attendee._id, qrToken: 'token_expired', paymentStatus: 'pending', expiresAt: new Date(Date.now() - 10000) });

    // Mock an admin user
    (requireAuth as jest.Mock).mockReturnValue({ userId: new mongoose.Types.ObjectId().toString(), role: 'admin' });

    const req = createRequest(`/api/admin/cleanup-expired-carts`, {});
    const res = await CleanupPOST(req);
    expect(res.status).toBe(200);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent?.registeredCount).toBe(0); // Capacity restored

    const deletedReg = await Registration.findById(reg._id);
    expect(deletedReg).toBeNull(); // Registration deleted
  });
});