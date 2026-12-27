import { Segment } from './types';

const base = 'https://api.sarvam.ai/speech-to-text/job/v1';
async function api(path: string, method: 'GET'|'POST' = 'GET', body?: unknown) {
  const response = await fetch(`${base}${path}`, {method,headers:{'api-subscription-key':process.env.SARVAM_API_KEY || '', ...(body ? {'Content-Type':'application/json'} : {})},body:body ? JSON.stringify(body) : undefined,cache:'no-store'});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || data.detail || `Sarvam returned ${response.status}`);
  return data;
}

export async function startTranscription(file: File) {
  const name = `consultation.${file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g,'') || 'webm'}`;
  const created = await api('', 'POST', {job_parameters:{model:'saaras:v4',mode:'codemix',with_diarization:true,timestamp_granularity:'segment',keyterms:['diabetes','hypertension','penicillin','paracetamol','CBC']}});
  const links = await api('/upload-files','POST',{job_id:created.job_id,files:[name]});
  const url = links.upload_urls?.[name]?.file_url;
  if (!url) throw new Error('Sarvam did not return an upload URL.');
  const contentType = file.type.toLowerCase().startsWith('audio/webm') ? 'audio/webm' : file.type || 'application/octet-stream';
  const upload = await fetch(url,{method:'PUT',headers:{'Content-Type':contentType,...(String(links.storage_container_type).startsWith('Azure') ? {'x-ms-blob-type':'BlockBlob'} : {})},body:file});
  if (!upload.ok) throw new Error(`Audio upload failed (${upload.status}).`);
  await api(`/${encodeURIComponent(created.job_id)}/start`,'POST');
  return created.job_id as string;
}

export async function getTranscription(jobId: string) {
  const status = await api(`/${encodeURIComponent(jobId)}/status`);
  if (status.job_state === 'Failed') throw new Error(status.error_message || 'Transcription failed.');
  if (status.job_state !== 'Completed') return {status:status.job_state as string};
  const filename = status.job_details?.[0]?.outputs?.[0]?.file_name;
  if (!filename) throw new Error(status.job_details?.[0]?.error_message || 'Transcription output is missing.');
  const links = await api('/download-files','POST',{job_id:jobId,files:[filename]});
  const url = links.download_urls?.[filename]?.file_url;
  if (!url) throw new Error('Sarvam did not return a result URL.');
  const resultResponse = await fetch(url,{cache:'no-store'});
  if (!resultResponse.ok) throw new Error('Could not download the transcription.');
  const result = await resultResponse.json();
  const entries = result.diarized_transcript?.entries;
  const segments: Segment[] = Array.isArray(entries) ? entries.map((s:Record<string,unknown>,index:number) => ({id:`s${index+1}`,speaker:String(s.speaker_id ?? 'unknown'),role:'Unknown',text:String(s.transcript || ''),start:Number(s.start_time_seconds),end:Number(s.end_time_seconds)})) : [];
  if (!segments.length) throw new Error('No speech was detected. Try a clearer recording or paste the transcript.');
  return {status:'Completed',segments};
}
