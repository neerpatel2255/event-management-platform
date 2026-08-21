import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { Otp } from '@/models/Otp';
import jwt from 'jsonwebtoken';

import { z } from 'zod';

const JWT_SECRET = process.env.JWT_SECRET!;

const signupSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['organizer', 'attendee']),
  otp: z.string().length(6, 'OTP must be 6 digits'),
  organizerCode: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const { name, email, password, role, otp, organizerCode } = parsed.data;

    if (role === 'organizer') {
      const expectedCode = process.env.ORGANIZER_INVITE_CODE || 'demo123';
      if (organizerCode !== expectedCode) {
        return NextResponse.json({ error: 'Invalid Organizer Invite Code' }, { status: 403 });
      }
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    // Verify OTP
    const otpRecord = await Otp.findOne({ email });
    if (!otpRecord || otpRecord.otp !== otp) {
      return NextResponse.json({ error: 'Invalid or expired OTP' }, { status: 400 });
    }

    // Delete OTP so it can't be used again
    await Otp.deleteOne({ _id: otpRecord._id });

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
    });

    const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    const response = NextResponse.json({ message: 'User created successfully', user: { id: user._id, name: user.name, role: user.role } }, { status: 201 });
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
