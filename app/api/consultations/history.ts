import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { consultationsCollection } from '@/lib/mongo';
import { HistoryPage, pageSize } from '@/lib/history';

export const cookieName = 'suno-history';
export function historyToken(request: NextRequest) {
  const token = request.cookies.get(cookieName)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export function ownerId(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function visibility(request: NextRequest) {
  const token = historyToken(request);
  const owners: object[] = token ? [{ ownerId: ownerId(token) }] : [];
  // Only local development can read demo records saved before browser scoping.
  if (process.env.NODE_ENV === 'development' &&
      /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.get('host') || '')) {
    owners.push({ ownerId: { $exists: false } });
  }
  return owners.length ? { status: 'approved', $or: owners } : null;
}

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

const empty = { total: 0, today: 0, seconds: null, facts: 0 };
export async function getHistory(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const id = params.get('id');
  const scope = visibility(request);
  const missing = () => reply({ error: 'Consultation unavailable.' }, 404);
  if (!scope) return id ? missing() : reply({ items: [], matches: 0, stats: empty });
  try {
    const collection = await consultationsCollection();
    if (id !== null) {
      if (!/^[a-f\d]{24}$/i.test(id)) return missing();
      const call = await collection.findOne({ ...scope, _id: new ObjectId(id) }, {
        projection: { _id: 0, note: 1, segments: 1, observations: 1 },
      });
      return call ? reply(call) : missing();
    }

    const page = Math.max(1, Math.min(100000, parseInt(params.get('page') || '', 10) || 1));
    const search = decodeURIComponent(request.headers.get('X-Consultation-Search') || '').trim().slice(0, 100);
    const match = search && new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const filter = match ? [{ $match: { $or: [
      { 'note.facts.text': match }, { 'segments.text': match }, { observations: match },
    ] } }] : [];
    const today = new Date(new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }) + 'T00:00:00+05:30');
    const [result] = await collection.aggregate([
      { $match: scope },
      { $sort: { createdAt: -1, _id: -1 } },
      { $set: { seconds: { $max: '$segments.end' }, facts: { $size: '$note.facts' } } },
      { $facet: {
        stats: [{ $group: {
          _id: null, total: { $sum: 1 }, facts: { $sum: '$facts' },
          today: { $sum: { $cond: [{ $gte: ['$createdAt', today] }, 1, 0] } },
          seconds: { $sum: '$seconds' }, timed: { $max: '$seconds' },
        } }],
        count: [...filter, { $count: 'matches' }],
        items: [...filter, { $skip: (page - 1) * pageSize }, { $limit: pageSize },
          { $project: {
            _id: 0, id: { $toString: '$_id' }, createdAt: 1, source: 1, seconds: 1, facts: 1,
            title: { $let: {
              vars: { complaint: { $first: { $filter: {
                input: '$note.facts', as: 'fact', cond: { $eq: ['$$fact.section', 'Chief complaints'] },
              } } } },
              in: { $ifNull: ['$$complaint.text', { $first: '$note.facts.text' }, 'Consultation'] },
            } },
          } },
        ],
      } },
    ]).toArray();
    const totals = result.stats[0];
    return reply({
      items: result.items, matches: result.count[0]?.matches ?? 0,
      stats: totals ? {
        total: totals.total, today: totals.today, facts: totals.facts,
        seconds: totals.timed == null ? null : totals.seconds,
      } : empty,
    } satisfies HistoryPage);
  } catch {
    return reply({ error: 'Could not load consultation history. Check the database connection.' }, 503);
  }
}
