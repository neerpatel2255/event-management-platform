import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

// We need to define models manually or import them if the paths resolve cleanly.
// Since we are running outside Next.js, we will just define the schema here for simplicity.
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['organizer', 'attendee'], required: true },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.models.User || mongoose.model('User', UserSchema);

async function seed() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGODB_URI is not defined in .env.local');
    }

    await mongoose.connect(uri);
    console.log('Connected to MongoDB.');

    // Pre-create Organizer
    const orgEmail = 'organizer@demo.com';
    const orgPassword = 'password123';
    
    // Pre-create Attendee
    const attEmail = 'attendee@demo.com';
    const attPassword = 'password123';

    // Clear these users if they exist
    await User.deleteMany({ email: { $in: [orgEmail, attEmail] } });
    
    const passwordHash = await bcrypt.hash(orgPassword, 10);

    await User.create([
      {
        name: 'Demo Organizer',
        email: orgEmail,
        passwordHash,
        role: 'organizer',
      },
      {
        name: 'Demo Attendee',
        email: attEmail,
        passwordHash,
        role: 'attendee',
      }
    ]);

    console.log('=============================================');
    console.log('Successfully created demo accounts!');
    console.log('--- Organizer ---');
    console.log(`Email: ${orgEmail}`);
    console.log(`Pass:  ${orgPassword}`);
    console.log('--- Attendee ---');
    console.log(`Email: ${attEmail}`);
    console.log(`Pass:  ${attPassword}`);
    console.log('=============================================');

    await mongoose.disconnect();
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
