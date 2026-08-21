import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { User } from '@/models/User';
import { Otp } from '@/models/Otp';
import { z } from 'zod';
import nodemailer from 'nodemailer';

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const body = await req.json();
    const { email } = forgotPasswordSchema.parse(body);

    const existingUser = await User.findOne({ email });
    // IMPORTANT: Always return success to prevent email enumeration
    if (!existingUser) {
      return NextResponse.json({ success: true, message: 'If that email is in our database, we will send a password reset link.' });
    }

    // Generate 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Upsert OTP
    await Otp.findOneAndUpdate(
      { email },
      { otp: otpCode, createdAt: new Date() },
      { upsert: true, returnDocument: 'after' }
    );

    console.log('\n=============================================');
    console.log(`[MOCK EMAIL] Password reset OTP for ${email} is ${otpCode}`);
    console.log('=============================================\n');

    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      transporter.sendMail({
        from: `"Event Platform" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Password Reset OTP',
        html: `<p>Your OTP for resetting your password is: <strong>${otpCode}</strong></p><p>It will expire in 5 minutes.</p>`,
      }).then(() => {
        console.log(`Successfully sent reset password email to ${email}`);
      }).catch(err => {
        console.error('Failed to send reset email asynchronously:', err);
      });
    }

    return NextResponse.json({ success: true, message: 'If that email is in our database, we will send a password reset link.' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }
    console.error('Forgot Password Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
