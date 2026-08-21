import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;

export interface JwtPayload {
  userId: string;
  role: 'organizer' | 'attendee';
}

export function requireAuth(req: NextRequest, requiredRole?: 'organizer' | 'attendee'): JwtPayload | NextResponse {
  const token = req.cookies.get('token')?.value;

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;

    if (requiredRole && decoded.role !== requiredRole) {
      return NextResponse.json({ error: 'Forbidden: Insufficient role' }, { status: 403 });
    }

    return decoded;
  } catch (err: any) {
    if (err instanceof jwt.TokenExpiredError || err.name === 'TokenExpiredError') {
      return NextResponse.json({ code: 'TOKEN_EXPIRED', message: 'Session expired. Please log in again.' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
  }
}
