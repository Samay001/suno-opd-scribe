'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Clipboard, FileAudio, FileText, Mic, MoreHorizontal, Pause, Play, Plus, Printer, RotateCcw, Search, ShieldCheck, Sparkles, Square, Upload, X } from 'lucide-react';
import { ClinicalNote, Fact, Segment, emptyNote, sections } from '@/lib/types';
import { sampleNote, sampleSegments } from '@/lib/sample';

import { useRouter } from 'next/navigation';
import { WorkspaceHeader } from './workspace-header';
import { Source as InputMode, stamp } from '@/lib/history';
import { saveRecording } from '@/lib/recordings';

function parseTranscript(text: string): Segment[] { return text.split(/\n+/).map((line,index) => { const match = line.trim().match(/^(Doctor|Patient|Speaker\s*\d+|Other)\s*:\s*(.+)$/i); const role = match?.[1]?.toLowerCase(); return {id:`s${index+1}`,speaker:role?.startsWith('doctor') ? 'Doctor' : role?.startsWith('patient') ? 'Patient' : match?.[1] || 'Unknown',role:role?.startsWith('doctor') ? 'Doctor' as const : role?.startsWith('patient') ? 'Patient' as const : 'Unknown' as const,text:match?.[2] || line.trim(),start:null,end:null}; }).filter(s=>s.text); }

export default function Home() {
  const router = useRouter();
  const [source, setSource] = useState<InputMode>('sample');
  const [keepAudio, setKeepAudio] = useState(false);
  const [mode,setMode] = useState<InputMode>('sample');
  const [segments,setSegments] = useState<Segment[]>(sampleSegments);
  const [note,setNote] = useState<ClinicalNote>(sampleNote);
  const [observations,setObservations] = useState('');
  const [transcriptInput,setTranscriptInput] = useState('');
  const [query,setQuery] = useState('');
  const [activeEvidence,setActiveEvidence] = useState<string[]>([]);
  const [busy,setBusy] = useState('');
  const [error,setError] = useState('');
  const [toast,setToast] = useState('');
  const [approved,setApproved] = useState(false);
  const [recording,setRecording] = useState(false);
  const [paused,setPaused] = useState(false);
  const [duration,setDuration] = useState(0);
  const [audioUrl,setAudioUrl] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const selectedFile = useRef<File | null>(null);
  useEffect(() => { if (!recording || paused) return; const timer = setInterval(()=>setDuration(v=>v+1),1000); return ()=>clearInterval(timer); },[recording,paused]);
  useEffect(() => { if (!toast) return; const timer=setTimeout(()=>setToast(''),3500); return ()=>clearTimeout(timer); },[toast]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('new')) reset();
    return () => {
      recorder.current?.stream.getTracks().forEach(track => track.stop());
      recorder.current = null;
    };
  }, []);
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  function reset() { setSource('transcript');setKeepAudio(false); recorder.current?.stream.getTracks().forEach(t=>t.stop()); recorder.current=null; chunks.current=[]; selectedFile.current=null; setMode('transcript');setSegments([]);setNote(emptyNote());setObservations('');setTranscriptInput('');setQuery('');setActiveEvidence([]);setBusy('');setError('');setApproved(false);setRecording(false);setPaused(false);setDuration(0);setAudioUrl(''); }
  function loadSample() { reset();setSource('sample');setMode('sample');setSegments(sampleSegments);setNote(sampleNote);setToast('Synthetic consultation loaded'); }
  async function startRecording() { setError(''); try { const stream=await navigator.mediaDevices.getUserMedia({audio:true}); const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(type=>MediaRecorder.isTypeSupported(type)); const media=new MediaRecorder(stream,mime ? {mimeType:mime} : undefined); chunks.current=[];media.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data)};media.onstop=()=>{ if (recorder.current !== media) return; const blob=new Blob(chunks.current,{type:media.mimeType}); const ext=media.mimeType.includes('mp4')?'mp4':'webm'; selectedFile.current=new File([blob],`consultation.${ext}`,{type:media.mimeType});setAudioUrl(URL.createObjectURL(blob));stream.getTracks().forEach(t=>t.stop()); };media.start(1000);reset();setSource('record');recorder.current=media;setRecording(true);setPaused(false);setMode('record');setApproved(false);setNote(emptyNote());setSegments([]); } catch { setError('Microphone access was denied or unavailable. Try uploading audio instead.'); } }
  function stopRecording() { recorder.current?.stop();setRecording(false);setPaused(false); }
  function togglePause() { if (!recorder.current) return; if (paused) recorder.current.resume(); else recorder.current.pause();setPaused(!paused); }
  async function transcribe(file: File) { setError('');setBusy('Uploading audio…');setApproved(false);try { const data=new FormData();data.append('audio',file);const response=await fetch('/api/transcribe',{method:'POST',body:data});const result=await response.json();if(!response.ok) throw new Error(result.error);let jobId=result.jobId as string;setBusy('Transcribing and identifying speakers…');for(let attempt=0;attempt<120;attempt++){await new Promise(resolve=>setTimeout(resolve,5000));const statusResponse=await fetch(`/api/transcribe?jobId=${encodeURIComponent(jobId)}`);const status=await statusResponse.json();if(!statusResponse.ok) throw new Error(status.error);if(status.status==='Completed'){setSegments(status.segments);setNote(emptyNote());setBusy('');setToast('Transcript ready. Generate clinical notes.');return;}}throw new Error('Transcription is taking longer than expected. Please retry.');}catch(e){setError(e instanceof Error?e.message:'Transcription failed.');setBusy('');} }
  async function extract(currentSegments=segments) { if (!currentSegments.length) {setError('Add a transcript first.');return;}setError('');setBusy('Preparing evidence-backed notes…');try {const response=await fetch('/api/extract',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({segments:currentSegments,observations})});const result=await response.json();if(!response.ok) throw new Error(result.error);setNote(result.note);setApproved(false);setToast('Draft ready for doctor review');}catch(e){setError(e instanceof Error?e.message:'Unable to extract notes.');}finally{setBusy('');} }
  function usePastedTranscript() {const parsed=parseTranscript(transcriptInput);if(!parsed.length){setError('Paste a transcript with one utterance per line.');return;}selectedFile.current=null;setAudioUrl('');setKeepAudio(false);setSource('transcript');setSegments(parsed);setNote(emptyNote());setError('');setApproved(false);setToast('Transcript loaded. Generate clinical notes.');}
  function editFact(id:string,text:string) {setNote(previous=>({...previous,facts:previous.facts.map(f=>f.id===id?{...f,text,status:'doctor-confirmed'}:f)}));setApproved(false);}
  function resolveIssue(id:string) {setNote(previous=>({...previous,issues:previous.issues.map(issue=>issue.id===id?{...issue,resolved:!issue.resolved}:issue)}));setApproved(false);}
  function addObservation() { const text=observations.trim();if(!text)return;const fact:Fact={id:`f${Date.now()}`,section:'Vitals & examination',text,status:'doctor-confirmed',source:'doctor-observation',evidenceIds:[]};setNote(previous=>({...previous,facts:[...previous.facts,fact]}));setObservations('');setApproved(false);setToast('Doctor observation added'); }
  function textNote() {return sections.map(section=>{const facts=note.facts.filter(f=>f.section===section);return facts.length?`${section}\n${facts.map(f=>`• ${f.text}`).join('\n')}`:''}).filter(Boolean).join('\n\n');}
  async function approve() {
    if (note.issues.some(i => i.severity === 'critical' && !i.resolved)) {
      setError('Resolve critical issues before approval.');
      return;
    }
    if (!note.facts.length) { setError('Generate or add notes first.'); return; }
    setBusy('Saving approved note…');
    setError('');
    const audioFile = keepAudio ? selectedFile.current : null;
    try {
      const response = await fetch('/api/consultations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ segments, note, observations, source }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setApproved(true);
      let notice = 'saved';
      if (audioFile) {
        try { await saveRecording(result.id, audioFile); }
        catch { notice = 'audio-failed'; }
      }
      router.replace(`/dashboard?call=${result.id}&notice=${notice}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save note.');
      setBusy('');
    }
  }
  const filteredSegments=segments.filter(s=>`${s.text} ${s.speaker}`.toLowerCase().includes(query.toLowerCase()));
  const unresolved=note.issues.filter(i=>!i.resolved).length;
  const hasNotes=note.facts.length>0;
  return <main className="app-shell">
    <WorkspaceHeader reset={reset} locked={!!busy || recording}/>
    <section className="workspace-heading"><div><div className="eyebrow">CONSULTATION WORKSPACE <span className="heading-line"/></div><h1>Listen. Document. <em>Verify.</em></h1><p>An evidence-backed clinical note, ready for your review.</p></div><div className="heading-status"><span className={approved?'status-dot green':'status-dot'}/>{approved?'Approved':'Draft in progress'}<span className="slash">/</span>{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</div></section>
    {error&&<div className="error-banner"><AlertTriangle size={16}/>{error}<button onClick={()=>setError('')}><X size={16}/></button></div>}
    {busy&&<div className="busy-banner"><span className="spinner"/>{busy}</div>}
    <section className="columns">
      <aside className="panel conversation-panel"><div className="panel-header"><div><span className="step-label">01 / INPUT</span><h2>Conversation</h2></div><MoreHorizontal size={19} className="muted-icon"/></div>
        <div className="input-tabs" inert={!!busy || recording}><button className={mode==='sample'?'active':''} onClick={loadSample}>Sample</button><button className={mode==='record'?'active':''} onClick={()=>setMode('record')}>Record</button><button className={mode==='upload'?'active':''} onClick={()=>setMode('upload')}>Upload</button><button className={mode==='transcript'?'active':''} onClick={()=>setMode('transcript')}>Paste</button></div>
        {mode==='sample'&&<div className="input-card sample-card"><div className="input-card-icon"><Sparkles size={19}/></div><div><strong>Sample consultation</strong><p>Hinglish · 2 speakers · 49 sec</p></div><span className="ready-pill">READY</span></div>}
        {mode==='record'&&<div className="record-card" inert={!!busy}><div className="record-visual"><div className={recording&&!paused?'record-pulse':''}><Mic size={24}/></div><strong>{recording?(paused?'Recording paused':'Recording in progress'):'Ready to record'}</strong><span>{stamp(duration)}</span></div><div className="record-controls">{!recording?<button className="primary-button" onClick={startRecording}><Mic size={16}/> Start recording</button>:<><button className="subtle-button" onClick={togglePause}>{paused?<Play size={15}/>:<Pause size={15}/>} {paused?'Resume':'Pause'}</button><button className="danger-button" onClick={stopRecording}><Square size={14}/> Finish</button></>}{selectedFile.current&&!recording&&<button className="primary-button" onClick={()=>transcribe(selectedFile.current!)}>Transcribe audio <ArrowRight size={16}/></button>}</div><p className="microcopy">Use only synthetic examples. Obtain consent from everyone recorded.</p></div>}
        {mode==='upload'&&<div className="upload-card" inert={!!busy}><Upload size={24}/><strong>Upload a consultation</strong><p>MP3, M4A, WAV or WebM · max 20 MB</p><input ref={fileInput} type="file" accept="audio/*" hidden onChange={e=>{const file=e.target.files?.[0];if(file){reset();setMode('upload');setSource('upload');selectedFile.current=file;setAudioUrl(URL.createObjectURL(file));setToast(`${file.name} selected`);}}}/><button className="subtle-button" onClick={()=>fileInput.current?.click()}>Choose audio file</button>{selectedFile.current&&<button className="primary-button" onClick={()=>transcribe(selectedFile.current!)}>Transcribe {selectedFile.current.name} <ArrowRight size={15}/></button>}</div>}
        {mode==='transcript'&&<div className="paste-card" inert={!!busy}><label htmlFor="transcript">Paste a conversation</label><textarea id="transcript" value={transcriptInput} onChange={e=>setTranscriptInput(e.target.value)} placeholder={'Doctor: What brings you in today?\nPatient: I have had fever for three days.\nDoctor: Any breathing difficulty?\nPatient: No.'}/><p>Put each utterance on a new line. Prefix with Doctor: or Patient: when known.</p><button className="primary-button" onClick={usePastedTranscript}>Use transcript <ArrowRight size={15}/></button></div>}
        <div className="transcript-title"><div><FileAudio size={16}/><strong>Transcript</strong><span className="count">{segments.length}</span></div>{audioUrl&&<audio ref={audio} src={audioUrl} controls/>}</div>
        <div className="search-box"><Search size={15}/><input placeholder="Search conversation" value={query} onChange={e=>setQuery(e.target.value)}/></div>
        <div className="transcript-list">{filteredSegments.length?filteredSegments.map(s=><button key={s.id} className={`segment ${activeEvidence.includes(s.id)?'highlighted':''}`} onClick={()=>{setActiveEvidence([s.id]);if(audio.current&&s.start!==null){audio.current.currentTime=s.start;audio.current.play();}}}><span className="segment-time">{stamp(s.start)}</span><span className="segment-content"><span className={`speaker ${((note.roles[s.speaker]||s.role)==='Doctor')?'doctor':'patient'}`}>{note.roles[s.speaker]||s.role||`Speaker ${s.speaker}`}</span><span>{s.text}</span></span>{audioUrl&&s.start!==null&&<Play size={13} className="segment-play"/>}</button>):<div className="empty-transcript">No transcript yet. Record, upload, paste, or load a sample.</div>}</div>
      </aside>
      <section className="panel notes-panel"><div className="panel-header"><div><span className="step-label">02 / DOCUMENT</span><h2>Clinical note</h2></div><span className="draft-pill">{approved?'APPROVED':'DRAFT'}</span></div><div className="note-toolbar"><div className="note-tab"><FileText size={15}/> Structured note</div><button className="generate-button" onClick={()=>extract()} disabled={!!busy||!segments.length}><Sparkles size={15}/> {hasNotes?'Regenerate':'Generate'} notes</button></div><div className="note-scroll">{hasNotes?sections.map(section=>{const facts=note.facts.filter(f=>f.section===section);if(!facts.length)return null;return <div className="note-section" key={section}><h3>{section}</h3>{facts.map(f=><div className="fact-row" key={f.id}><span className={`fact-indicator ${f.status}`}/><div className="fact-body"><textarea aria-label={`${section} fact`} rows={Math.max(1,Math.ceil(f.text.length/65))} value={f.text} onChange={e=>editFact(f.id,e.target.value)}/><div className="fact-meta"><span className={f.source==='doctor-observation'?'source-doctor':'source-conversation'}>{f.source==='doctor-observation'?'Doctor observation':'Conversation'}</span><span>·</span><span>{f.status.replace('-',' ')}</span></div></div>{f.evidenceIds.length>0&&<button className="evidence-button" title="View supporting conversation" onClick={()=>setActiveEvidence(f.evidenceIds)}><span>{f.evidenceIds.length}</span><FileAudio size={14}/></button>}</div>)}</div>}):<div className="empty-note"><div><FileText size={25}/></div><h3>A clear note starts here</h3><p>Capture a consultation or paste a transcript, then generate an evidence-backed draft for review.</p><button className="subtle-button" disabled={!!busy || recording} onClick={loadSample}>Explore sample <ArrowRight size={15}/></button></div>}</div><div className="notes-footer"><span><ShieldCheck size={15}/> Doctor approval required</span><span>{note.facts.length} documented facts</span></div></section>
      <aside className="panel review-panel"><div className="panel-header"><div><span className="step-label">03 / VERIFY</span><h2>Doctor review</h2></div><span className="review-counter">{unresolved}</span></div><div className="review-scroll"><div className="review-intro"><div className="intro-icon"><ShieldCheck size={20}/></div><strong>Review before it enters the record.</strong><p>Check the evidence, clarify uncertainties, and make any clinical corrections.</p></div><div className="review-section-title"><span>REVIEW QUEUE</span><span>{unresolved} OPEN</span></div>{note.issues.length?note.issues.map(issue=><div className={`issue-card ${issue.resolved?'resolved':''}`} key={issue.id}><div className="issue-top"><AlertTriangle size={16}/><strong>{issue.title}</strong></div><p>{issue.detail}</p>{issue.evidenceIds.length>0&&<button className="source-link" onClick={()=>setActiveEvidence(issue.evidenceIds)}>View source <ArrowRight size={13}/></button>}<button className="resolve-button" onClick={()=>resolveIssue(issue.id)}>{issue.resolved?<><CheckCircle2 size={15}/> Resolved</>:<><Check size={15}/> Mark reviewed</>}</button></div>):<div className="no-issues"><CheckCircle2 size={19}/><span>No review items detected</span></div>}
        {activeEvidence.length>0&&<div className="evidence-card"><div className="evidence-head"><span>SUPPORTING EVIDENCE</span><button onClick={()=>setActiveEvidence([])}><X size={14}/></button></div>{segments.filter(s=>activeEvidence.includes(s.id)).map(s=><div key={s.id} className="evidence-quote"><span>{note.roles[s.speaker]||s.role||`Speaker ${s.speaker}`} · {stamp(s.start)}</span><p>“{s.text}”</p><button onClick={()=>{if(audio.current&&s.start!==null){audio.current.currentTime=s.start;audio.current.play();}}} disabled={!audioUrl||s.start===null}><Play size={13}/> Replay segment</button></div>)}</div>}
        <div className="review-section-title observations-title"><span>DOCTOR OBSERVATIONS</span></div><div className="observation-card"><p>Add findings unavailable from audio, such as examination or reviewed reports.</p><textarea value={observations} onChange={e=>setObservations(e.target.value)} placeholder="e.g. BP 120/80, pulse 82, mild throat redness…"/><button className="add-button" onClick={addObservation} disabled={!observations.trim()}><Plus size={15}/> Add to note</button></div></div><div className="review-footer">
        {audioUrl && <label className="keep-audio"><input type="checkbox" checked={keepAudio} disabled={!!busy} onChange={e=>setKeepAudio(e.target.checked)}/> Keep audio in this browser for replay</label>}
        <button className="approve-button" disabled={!!busy||recording||approved||!hasNotes} onClick={approve}>{approved?<><CheckCircle2 size={17}/> Approved</>:<>Review & approve <ArrowRight size={17}/></>}</button><div className="export-actions"><button onClick={async()=>{await navigator.clipboard.writeText(textNote());setToast('Clinical note copied');}} disabled={!hasNotes}><Clipboard size={15}/> Copy note</button><button onClick={()=>window.print()} disabled={!hasNotes}><Printer size={15}/> Print</button></div><button className="new-consultation" disabled={!!busy || recording} onClick={reset}>Start next consultation <ArrowRight size={15}/></button></div></aside>
    </section><footer className="bottom-bar"><span><span className="live-dot"/> SUNO · CLINICAL DOCUMENTATION</span><span>AI drafts. Doctors decide.</span><span>v0.1 / SYNTHETIC DEMO</span></footer>{toast&&<div className="toast"><CheckCircle2 size={16}/>{toast}</div>}</main>;
}
