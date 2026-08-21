import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Otp } from '@/models/Otp';
import nodemailer from 'nodemailer';

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const { email, role, organizerCode } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    if (role === 'organizer') {
      const expectedCode = process.env.ORGANIZER_INVITE_CODE || 'demo123';
      if (organizerCode !== expectedCode) {
        return NextResponse.json({ error: 'Invalid Organizer Invite Code' }, { status: 403 });
      }
    }

    // Ensure User model is initialized
    User.schema;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 });
    }

    // Generate 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Upsert OTP in DB for this email
    await Otp.findOneAndUpdate(
      { email },
      { otp: otpCode, createdAt: new Date() },
      { upsert: true, returnDocument: 'after' }
    );

    // MOCK EMAIL SENDING fallback for dev
    console.log('\n=============================================');
    console.log(`[EMAIL] OTP for ${email} is: ${otpCode}`);
    console.log('=============================================\n');

    // Attempt to send real email if credentials exist
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail', // You can use other services or generic SMTP
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      transporter.sendMail({
        from: `"Event Platform" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Your Sign Up OTP',
        html: `<p>Your OTP for signing up is: <strong>${otpCode}</strong></p><p>It will expire in 5 minutes.</p>`,
      }).then(() => {
        console.log(`Successfully sent real email to ${email}`);
      }).catch(err => {
        console.error('Failed to send real email asynchronously:', err);
      });
    } else {
      console.log('EMAIL_USER or EMAIL_PASS not set in .env.local, skipping real email send.');
    }

    return NextResponse.json({ success: true, message: 'OTP sent' });
  } catch (error) {
    console.error('Send OTP Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
