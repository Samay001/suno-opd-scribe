import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clipboard, FileAudio, Play, Printer } from 'lucide-react';
import { SavedCall, Summary, stamp } from '@/lib/history';
import { sections } from '@/lib/types';
import { getRecording } from '@/lib/recordings';

const tabs = ['Clinical note', 'Transcript', 'Review'] as const;

export function CallDetails({ call, date }: { call: Summary; date: string }) {
  const [data, setData] = useState<SavedCall>();
  const [tab, setTab] = useState<typeof tabs[number]>('Clinical note');
  const [evidence, setEvidence] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [copyStatus, setCopyStatus] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const audio = useRef<HTMLAudioElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setFailed(false);
    fetch('/api/consultations?id=' + call.id, { signal, cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(value => { if (!signal.aborted) setData(value); })
      .catch(() => { if (!signal.aborted) setFailed(true); });
    let url = '';
    getRecording(call.id).then(file => {
      if (!signal.aborted && file) {
        url = URL.createObjectURL(file);
        setAudioUrl(url);
      }
    }).catch(() => setAudioUrl(''));
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [call.id, retry]);

  useEffect(() => {
    if (!copyStatus) return;
    const timer = setTimeout(() => setCopyStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  useEffect(() => {
    const first = content.current?.querySelector('.highlighted');
    if (first) first.scrollIntoView({ block: 'nearest' });
    else content.current?.scrollTo(0, 0);
  }, [tab, evidence]);

  if (failed) return <div className="history-empty" role="alert">Couldn’t open this consultation.
    <button className="subtle-button" onClick={() => setRetry(retry + 1)}>Try again</button>
  </div>;
  if (!data) return <div className="history-empty" role="status">Opening consultation…</div>;
  const { note, segments, observations } = data;
  const groups = sections.map(title => ({title, facts: note.facts.filter(fact => fact.section === title)}))
    .filter(group => group.facts.length);

  async function copy() {
    const text = groups.map(group => [group.title, ...group.facts.map(fact => '• ' + fact.text)].join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(text); setCopyStatus('Copied'); }
    catch { setCopyStatus('Copy unavailable'); }
  }

  function showEvidence(ids: string[]) {
    setEvidence(ids);
    setTab('Transcript');
  }

  return <>
    <header className="detail-header">
      <div className="detail-meta"><span><CheckCircle2 size={14}/> Approved</span>{date} IST</div>
      <h2>{call.title}</h2>
      <div className="detail-actions">
        <button className="subtle-button" onClick={copy}><Clipboard size={14}/>{copyStatus || 'Copy note'}</button>
        <button className="subtle-button" onClick={() => window.print()}><Printer size={14}/> Print note</button>
      </div>
      {audioUrl ? <audio ref={audio} controls src={audioUrl} aria-label="Consultation recording"/> :
        <small><FileAudio size={14}/> No audio saved in this browser</small>}
    </header>
    <div className="detail-tabs" role="group" aria-label="Consultation views">
      {tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => { setTab(name); setEvidence([]); }}>
        {name}{name !== 'Clinical note' && <span className="count">{name === 'Transcript' ? segments.length : note.issues.length}</span>}
      </button>)}
    </div>
    <div className="detail-content" ref={content}>
      <div className="saved-note" hidden={tab !== 'Clinical note'}>
        {groups.map(({title, facts}) => <section className="note-section" key={title}>
          <h3>{title}</h3>
          {facts.map(fact => <div key={fact.id} className="fact-row">
            <span className={'fact-indicator ' + fact.status}/>
            <div className="fact-body">{fact.text}
              <div className="fact-meta">{fact.source === 'doctor-observation' ? 'Doctor observation' : 'Conversation'} · {fact.status.replace('-', ' ')}</div>
            </div>
            {!!fact.evidenceIds.length && <button className="evidence-button" title="Show supporting transcript"
              aria-label={'Show evidence for ' + fact.text} onClick={() => showEvidence(fact.evidenceIds)}>
              {fact.evidenceIds.length}<FileAudio size={14}/>
            </button>}
          </div>)}
        </section>)}
      </div>
      {tab === 'Transcript' && <div className="saved-transcript">
        {!segments.length && <p>No transcript was saved for this call.</p>}
        {segments.map(segment => {
          const role = note.roles[segment.speaker] || segment.role;
          const speaker = role && role !== 'Unknown' ? role : 'Speaker ' + segment.speaker;
          return <div key={segment.id} className={'segment ' + (evidence.includes(segment.id) ? 'highlighted' : '')}>
            {segment.start != null && <span className="segment-time">{stamp(segment.start)}</span>}
            <div className="segment-content"><strong className={'speaker ' + (role === 'Doctor' ? 'doctor' : 'patient')}>{speaker}</strong>{segment.text}</div>
            {audioUrl && segment.start != null && <button className="icon-button" aria-label={'Play at ' + stamp(segment.start)}
              onClick={() => {
                if (audio.current && segment.start != null) {
                  audio.current.currentTime = segment.start;
                  void audio.current.play();
                }
              }}><Play size={14}/></button>}
          </div>;
        })}
      </div>}
      {tab === 'Review' && <div className="saved-review">
        {!note.issues.length && <p>No review items for this call.</p>}
        {note.issues.map(issue => <div key={issue.id} className={'issue-card ' + (issue.resolved ? 'resolved' : '')}>
          <strong>{issue.title}</strong> · {issue.resolved ? 'Resolved' : 'Open'}
          <p>{issue.detail}</p>
          {!!issue.evidenceIds.length && <button className="source-link" onClick={() => showEvidence(issue.evidenceIds)}>View source</button>}
        </div>)}
        {observations && <section className="note-section"><h3>Doctor observations</h3>{observations}</section>}
      </div>}
    </div>
  </>;
}
