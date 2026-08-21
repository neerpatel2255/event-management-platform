import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const JWT_SECRET = process.env.JWT_SECRET;
const MONGODB_URI = process.env.MONGODB_URI;
const BASE_URL = 'http://localhost:3000';

// Minimal Mongoose Models
const EventSchema = new mongoose.Schema({
  name: String,
  date: String,
  time: String,
  capacity: Number,
  registeredCount: { type: Number, default: 0 },
  organizerId: mongoose.Schema.Types.ObjectId,
});
const Event = mongoose.models.Event || mongoose.model('Event', EventSchema);

async function runTest() {
  console.log('Connecting to database...');
  await mongoose.connect(MONGODB_URI);

  // 1. Create a dummy organizer and event
  const organizerId = new mongoose.Types.ObjectId();
  const event = await Event.create({
    name: 'Concurrency Test Event',
    date: '2026-10-10',
    time: '10:00',
    capacity: 50,
    registeredCount: 0,
    organizerId: organizerId,
  });
  console.log(`Created Event: ${event._id} with capacity 50`);

  // Generate 500 unique attendee cookies
  const attendees = Array.from({ length: 500 }).map(() => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = jwt.sign({ userId, role: 'attendee' }, JWT_SECRET);
    return `token=${token}`;
  });

  console.log('\n--- PHASE 1: 500 Concurrent Registrations ---');
  console.log(`Firing 500 requests to ${BASE_URL}/api/events/${event._id}/register...`);

  // Fire all 500 requests concurrently
  const regPromises = attendees.map(cookie => 
    fetch(`${BASE_URL}/api/events/${event._id}/register`, {
      method: 'POST',
      headers: {
        'Cookie': cookie,
        'Content-Type': 'application/json'
      }
    }).then(async res => {
      return { status: res.status, body: await res.json() };
    }).catch(err => {
      return { status: 500, error: err.message };
    })
  );

  const regResults = await Promise.all(regPromises);

  let regSuccesses = 0;
  let regFulls = 0;
  let regErrors = 0;
  let validQrToken = null;
  let validRegId = null;

  for (const res of regResults) {
    if (res.status === 200) {
      regSuccesses++;
      if (!validQrToken) {
        validQrToken = res.body.registration.qrToken;
        validRegId = res.body.registration._id;
      }
    } else if (res.status === 409 && res.body?.error === 'Event is full') {
      regFulls++;
    } else {
      regErrors++;
      console.log('Unexpected response:', res);
    }
  }

  console.log('Registration Summary:');
  console.log(`- Success (200): ${regSuccesses} (Expected 50)`);
  console.log(`- Rejected (409): ${regFulls} (Expected 450)`);
  console.log(`- Errors: ${regErrors}`);
  
  if (regSuccesses !== 50 || regFulls !== 450) {
    console.error('❌ REGISTRATION ASSERTION FAILED!');
  } else {
    console.log('✅ REGISTRATION ASSERTION PASSED!');
  }

  if (!validQrToken) {
    console.error('No valid QR token found, aborting phase 2');
    process.exit(1);
  }

  console.log('\n--- PHASE 2: 50 Concurrent Check-ins ---');
  console.log(`Firing 50 requests to ${BASE_URL}/api/registrations/${validRegId}/checkin...`);

  // Generate an organizer cookie
  const organizerToken = jwt.sign({ userId: organizerId.toString(), role: 'organizer' }, JWT_SECRET);
  const orgCookie = `token=${organizerToken}`;

  const checkinPromises = Array.from({ length: 50 }).map(() => 
    fetch(`${BASE_URL}/api/registrations/${validRegId}/checkin`, {
      method: 'POST',
      headers: {
        'Cookie': orgCookie,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ qrToken: validQrToken })
    }).then(async res => {
      return { status: res.status, body: await res.json() };
    }).catch(err => {
      return { status: 500, error: err.message };
    })
  );

  const checkinResults = await Promise.all(checkinPromises);

  let checkinSuccesses = 0;
  let checkinDuplicates = 0;
  let checkinErrors = 0;

  for (const res of checkinResults) {
    if (res.status === 200) {
      checkinSuccesses++;
    } else if (res.status === 409) {
      checkinDuplicates++;
    } else {
      checkinErrors++;
      console.log('Unexpected checkin response:', res);
    }
  }

  console.log('Check-in Summary:');
  console.log(`- Success (200): ${checkinSuccesses} (Expected 1)`);
  console.log(`- Rejected (409): ${checkinDuplicates} (Expected 49)`);
  console.log(`- Errors: ${checkinErrors}`);

  if (checkinSuccesses !== 1 || checkinDuplicates !== 49) {
    console.error('❌ CHECK-IN ASSERTION FAILED!');
  } else {
    console.log('✅ CHECK-IN ASSERTION PASSED!');
  }

  console.log('\nCleaning up dummy event...');
  await Event.findByIdAndDelete(event._id);
  mongoose.connection.close();
}

runTest().catch(console.error);
