import { NextRequest, NextResponse } from 'next/server';
import { consultationsCollection } from '@/lib/mongo';
import { Segment } from '@/lib/types';
import { validateNote } from '@/lib/validation';

export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const segments: Segment[] = Array.isArray(data.segments) ? data.segments.slice(0,500) : [];
    const note = validateNote(data.note,segments);
    if (!note.facts.length) return NextResponse.json({error:'There are no clinical notes to approve.'},{status:400});
    if (note.issues.some(issue => issue.severity === 'critical' && !issue.resolved)) return NextResponse.json({error:'Resolve critical review items before approval.'},{status:400});
    const record = {createdAt:new Date(),status:'approved',note,segments,observations:typeof data.observations === 'string' ? data.observations.slice(0,4000) : ''};
    const collection = await consultationsCollection();
    const result = await collection.insertOne(record);
    return NextResponse.json({id:result.insertedId.toString()});
  } catch (error) { return NextResponse.json({error:error instanceof Error ? error.message : 'Could not save consultation.'},{status:503}); }
}
