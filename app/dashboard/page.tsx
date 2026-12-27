'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AudioLines, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, FileCheck2, FileText, History, Plus, Search, X } from 'lucide-react';
import { HistoryPage, pageSize, sources, stamp } from '@/lib/history';
import { WorkspaceHeader } from '../workspace-header';
import { CallDetails } from './call-details';
import './dashboard.css';

const localDate = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
  hour: 'numeric', minute: '2-digit',
});

function Metrics({ stats }: { stats?: HistoryPage['stats'] }) {
  const cards = [
    { title: 'Approved calls', value: stats?.total, icon: FileCheck2 },
    { title: 'Approved today', value: stats?.today, icon: CalendarDays },
    { title: 'Transcript time', value: stamp(stats?.seconds ?? null), icon: Clock3 },
    { title: 'Documented facts', value: stats?.facts, icon: FileText },
  ];
  return <section aria-label="Consultation statistics" className="metrics">
    {cards.map(({ title, value, icon: Icon }) => <div key={title} className="metric">
      <span><Icon size={20}/></span>
      <div><small>{title}</small><strong>{value ?? '—'}</strong></div>
    </div>)}
  </section>;
}

export default function Dashboard() {
  const [data, setData] = useState<HistoryPage>();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const details = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('call')) setSelected(params.get('call')!);
    const message = params.get('notice');
    if (!message) return;
    setNotice(message);
    window.history.replaceState(null, '', '/dashboard');
  }, []);

  useEffect(() => {
    if (notice !== 'saved') return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError(false);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/consultations?page=' + page, {
          signal, cache: 'no-store',
          // Keep free-text clinical searches out of request URLs and access logs.
          headers: { 'X-Consultation-Search': encodeURIComponent(query.trim()) },
        });
        if (!response.ok) throw new Error();
        const result: HistoryPage = await response.json();
        if (!signal.aborted) setData(result);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, query ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [page, query, retry]);

  const current = data?.items.find(item => item.id === selected) ?? data?.items[0];
  const pages = Math.ceil((data?.matches ?? 0) / pageSize);
  function search(value: string) {
    setPage(1);
    setQuery(value);
  }
  return <main className="app-shell dashboard">
    <WorkspaceHeader/>
    <div className="dashboard-inner">
      <section className="workspace-heading">
        <div>
          <div className="eyebrow">DASHBOARD <span className="heading-line"/></div>
          <h1>Consultation <em>history</em></h1>
          <p>Review approved calls, transcripts and clinical notes.</p>
        </div>
        <Link href="/?new=1" className="primary-button"><Plus size={17}/> New consultation</Link>
      </section>
      {notice === 'saved' && <div role="status" className="toast"><CheckCircle2 size={17}/> Consultation saved</div>}
      {notice === 'audio-failed' && <div role="alert" className="error-banner">
        Note saved. This browser couldn’t keep the audio for replay.
        <button aria-label="Dismiss" onClick={() => setNotice('')}><X size={16}/></button>
      </div>}
      <Metrics stats={data?.stats}/>
      <div className="history-grid">
        <aside className="panel history-list">
          <div className="history-heading">
            <h2>Saved calls <span className="count">{data?.matches ?? '—'}</span></h2>
            <label className="search-box"><Search size={16}/>
              <input aria-label="Search notes and transcripts" placeholder="Search notes and transcripts" maxLength={100}
                value={query} onChange={event => search(event.target.value)}/>
              {query && <button aria-label="Clear search" onClick={() => search('')}><X size={14}/></button>}
            </label>
          </div>
          <div className="call-list" aria-busy={loading}>
            {error ? <div className="history-empty" role="alert">Couldn’t load saved calls.
              <button className="subtle-button" onClick={() => setRetry(retry + 1)}>Try again</button>
            </div> : loading ? <div className="history-empty" role="status">Loading calls…</div>
            : data?.items.length ? data.items.map(call => <button key={call.id} className="call-row"
              aria-current={call.id === current?.id} onClick={() => {
                setSelected(call.id);
                if (window.matchMedia('(max-width: 760px)').matches) details.current?.scrollIntoView({block: 'start'});
              }}>
              <span className="call-icon">{call.source === 'record' || call.source === 'upload'
                ? <AudioLines size={18}/> : <FileText size={18}/>}</span>
              <span className="call-label"><strong>{call.title}</strong>
                <time dateTime={call.createdAt}>{localDate.format(new Date(call.createdAt))}</time>
                <span>{call.source ? sources[call.source] : 'Consultation'}{call.seconds != null && ' · ' + stamp(call.seconds)} · {call.facts} {call.facts === 1 ? 'fact' : 'facts'}</span>
              </span>
              <ChevronRight size={16}/>
            </button>) : <div className="history-empty"><History size={24}/>
              {query ? <>No matching calls.<button className="subtle-button" onClick={() => search('')}>Clear search</button></> :
                <>No approved calls yet.</>}
            </div>}
          </div>
          {pages > 1 && <div className="pagination">
            <button className="icon-button" aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15}/></button>
            Page {page} of {pages}
            <button className="icon-button" aria-label="Next page" disabled={loading || page >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={15}/></button>
          </div>}
        </aside>
        <div className="panel history-detail" ref={details}>
          {current && !error ? <CallDetails key={current.id} call={current} date={localDate.format(new Date(current.createdAt))}/>
            : <div className="history-empty"><FileCheck2 size={30}/><strong>{loading ? 'Loading history…' : error ? 'History unavailable' : query ? 'No consultation selected' : 'Your approved notes will appear here'}</strong>
              {!loading && !query && !error && <Link className="subtle-button" href="/?new=1">Start a consultation</Link>}
            </div>}
        </div>
      </div>
      <div className="history-caption">Times in IST · Transcript time uses the last timestamp of each timed call (mm:ss).</div>
    </div>
  </main>;
}
