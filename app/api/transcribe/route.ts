import { NextRequest, NextResponse } from 'next/server';
import { getTranscription, startTranscription } from '@/lib/sarvam';

export const runtime = 'nodejs';
export async function POST(request: NextRequest) {
  if (!process.env.SARVAM_API_KEY) return NextResponse.json({error:'SARVAM_API_KEY is not configured. Use the sample or paste a transcript.'},{status:503});
  try {
    const data = await request.formData();
    const file = data.get('audio');
    if (!(file instanceof File) || file.size < 1000) return NextResponse.json({error:'Choose a non-empty audio file.'},{status:400});
    if (file.size > 20 * 1024 * 1024) return NextResponse.json({error:'Keep audio files under 20 MB for this demo.'},{status:400});
    const jobId = await startTranscription(file);
    return NextResponse.json({jobId});
  } catch (error) { return NextResponse.json({error:error instanceof Error ? error.message : 'Transcription could not start.'},{status:502}); }
}
export async function GET(request: NextRequest) {
  if (!process.env.SARVAM_API_KEY) return NextResponse.json({error:'SARVAM_API_KEY is not configured.'},{status:503});
  const jobId = request.nextUrl.searchParams.get('jobId');
  if (!jobId || !/^[-\w]+$/.test(jobId)) return NextResponse.json({error:'Invalid job ID.'},{status:400});
  try { return NextResponse.json(await getTranscription(jobId)); }
  catch (error) { return NextResponse.json({error:error instanceof Error ? error.message : 'Transcription failed.'},{status:502}); }
}
