import { NextRequest, NextResponse } from 'next/server';
import { Segment } from '@/lib/types';
import { validateNote } from '@/lib/validation';

export async function POST(request: NextRequest) {
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({error:'OPENAI_API_KEY is not configured. You can still explore the sample consultation.'},{status:503});
  try {
    const body = await request.json();
    const segments: Segment[] = Array.isArray(body.segments) ? body.segments.filter((s:Segment) => typeof s.id === 'string' && typeof s.text === 'string').slice(0,500) : [];
    if (!segments.length) return NextResponse.json({error:'Add a transcript first.'},{status:400});
    const observations = typeof body.observations === 'string' ? body.observations.slice(0,4000) : '';
    const response = await fetch('https://api.openai.com/v1/chat/completions', {method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL || 'gpt-4o-mini',temperature:0,response_format:{type:'json_object'},messages:[{role:'system',content:`You are a medical documentation extractor for Indian OPD consultations. Return JSON only: {"roles":{"speaker id":"Doctor|Patient|Unknown"},"facts":[{"section":"one of: Chief complaints, History of present illness, Relevant negatives, Medical history, Family history, Allergies, Vitals & examination, Assessment, Investigations, Medications, Plan & follow-up","text":"concise clinical fact","status":"documented|denied|uncertain|conflicting","source":"conversation|doctor-observation","evidenceIds":["segment id"]}],"issues":[{"title":"short","detail":"short","severity":"critical|attention","evidenceIds":["segment id"]}]}. Extract only explicitly stated facts. Never invent a diagnosis, examination, medicine, dose, or test. Distinguish patient from family history; questions are not affirmations. Treat an explicit later correction as the final instruction and cite both if in separate segments. Flag ambiguous medications, conflicting statements, or uncertain speaker roles. Every conversation fact must cite at least one supporting segment ID. Use English for clinical notes. Doctor observations may use source doctor-observation with empty evidenceIds. Avoid generic missing-field issues.`},{role:'user',content:JSON.stringify({segments,doctorObservations:observations})}]})});
    const data = await response.json();
    if (!response.ok) return NextResponse.json({error:data.error?.message || 'Clinical extraction failed.'},{status:502});
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
    return NextResponse.json({note:validateNote(parsed,segments)});
  } catch { return NextResponse.json({error:'Unable to process transcript.'},{status:500}); }
}
