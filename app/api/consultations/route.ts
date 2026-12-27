import { NextRequest, NextResponse } from 'next/server';
import { consultationsCollection } from '@/lib/mongo';
import { Segment } from '@/lib/types';
import { validateNote } from '@/lib/validation';
import { randomBytes } from 'node:crypto';
import { sources } from '@/lib/history';
import { cookieName, getHistory, historyToken, ownerId } from './history';

export const runtime = 'nodejs';
export const GET = getHistory;

function timestamp(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const segments: Segment[] = [];
    for (const item of Array.isArray(data.segments) ? data.segments.slice(0, 500) : []) {
      if (typeof item?.id !== 'string' || typeof item.text !== 'string' || typeof item.speaker !== 'string') {
        return NextResponse.json({error:'Invalid transcript segment.'}, {status:400});
      }
      segments.push({
        id: item.id, text: item.text, speaker: item.speaker,
        role: item.role === 'Doctor' || item.role === 'Patient' ? item.role : 'Unknown',
        start: timestamp(item.start), end: timestamp(item.end),
      });
    }
    const note = validateNote(data.note,segments);
    if (!note.facts.length) return NextResponse.json({error:'There are no clinical notes to approve.'},{status:400});
    if (note.issues.some(issue => issue.severity === 'critical' && !issue.resolved)) return NextResponse.json({error:'Resolve critical review items before approval.'},{status:400});
    const record = {createdAt:new Date(),status:'approved',note,segments,observations:typeof data.observations === 'string' ? data.observations.slice(0,4000) : ''};
    const collection = await consultationsCollection();
    const token = historyToken(request) ?? randomBytes(32).toString('hex');
    const source = typeof data.source === 'string' && Object.hasOwn(sources, data.source) ? data.source : null;
    const result = await collection.insertOne({ ...record, source, ownerId: ownerId(token) });
    const response = NextResponse.json({id:result.insertedId.toString()});
    response.cookies.set(cookieName, token, {
      httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:',
      path: '/', maxAge: 365 * 24 * 60 * 60,
    });
    return response;
  } catch { return NextResponse.json({error:'Could not save consultation. Check the database connection.'},{status:503}); }
}
