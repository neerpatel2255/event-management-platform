import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import { Event } from '@/models/Event';
import { Registration } from '@/models/Registration';

const rateLimitMap = new Map<string, number[]>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const timestamps = rateLimitMap.get(userId) || [];
  
  const validTimestamps = timestamps.filter(t => now - t < windowMs);
  
  if (validTimestamps.length >= 5) {
    rateLimitMap.set(userId, validTimestamps);
    return false;
  }
  
  validTimestamps.push(now);
  rateLimitMap.set(userId, validTimestamps);
  return true;
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authResult = requireAuth(req, 'organizer');
    if (authResult instanceof NextResponse) return authResult;

    if (!checkRateLimit(authResult.userId)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a minute before asking another question." },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    await dbConnect();
    const { id } = params;
    const body = await req.json();
    const { question } = body;

    if (!question) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    const event = await Event.findById(id);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const registered = event.registeredCount;
    const capacity = event.capacity;
    const spotsLeft = capacity - registered;

    const checkedInCount = await Registration.countDocuments({ eventId: id, checkedIn: true });
    
    let noShowPercentage = 0;
    if (registered > 0) {
      noShowPercentage = ((registered - checkedInCount) / registered) * 100;
    }

    // Peak check-in time (15-min buckets)
    const peakTimeAgg = await Registration.aggregate([
      { $match: { eventId: new mongoose.Types.ObjectId(id), checkedIn: true, checkedInAt: { $ne: null } } },
      {
        $group: {
          _id: {
            $toDate: {
              $subtract: [
                { $toLong: "$checkedInAt" },
                { $mod: [{ $toLong: "$checkedInAt" }, 15 * 60 * 1000] }
              ]
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    let peakCheckinTime = 'N/A';
    if (peakTimeAgg.length > 0) {
      peakCheckinTime = new Date(peakTimeAgg[0]._id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' (' + peakTimeAgg[0].count + ' check-ins)';
    }

    const stats = {
      totalCheckedIn: checkedInCount,
      totalRegistered: registered,
      noShowPercentage: noShowPercentage.toFixed(1) + '%',
      peakCheckInTime: peakCheckinTime,
      spotsLeft: spotsLeft
    };

    const fallbackText = `Total Checked In: ${stats.totalCheckedIn}\nTotal Registered: ${stats.totalRegistered}\nNo-show Percentage: ${stats.noShowPercentage}\nPeak Check-in Time: ${stats.peakCheckInTime}\nSpots Left: ${stats.spotsLeft}`;

    const systemPrompt = `You are a helpful AI assistant for an event organizer. You have been provided with the following exact real-time statistics about their event in JSON format:
${JSON.stringify(stats, null, 2)}

INSTRUCTIONS:
1. Answer the user's question ONLY using the numbers provided above.
2. NEVER invent, estimate, or hallucinate data.
3. If the question cannot be answered using the provided statistics, clearly state that you do not have that information.
4. Keep your answer concise and helpful.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      let selectedModel = 'meta-llama/llama-3.1-8b-instruct:free';
      try {
        const modelsRes = await fetch('https://openrouter.ai/api/v1/models');
        if (modelsRes.ok) {
          const modelsData = await modelsRes.json();
          const freeModel = modelsData.data?.find((m: any) => 
            m.id.endsWith(':free') || (m.pricing?.prompt === "0" && m.pricing?.completion === "0")
          );
          if (freeModel) {
            selectedModel = freeModel.id;
          }
        }
      } catch (err) {
        console.warn('Failed to fetch OpenRouter models dynamically:', err);
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'MIC Event App'
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question }
          ]
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OpenRouter Error:', response.status, errorText);
        throw new Error('API Error');
      }

      const data = await response.json();
      const answer = data.choices[0]?.message?.content;

      if (!answer) {
        throw new Error('Empty response from OpenRouter');
      }

      return NextResponse.json({ answer });
    } catch (error) {
      console.error('Fetch exception:', error);
      return NextResponse.json({ answer: `[AI unavailable. Showing raw stats]\n\n${fallbackText}` });
    }

  } catch (error) {
    console.error('Ask AI error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
