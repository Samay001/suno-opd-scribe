import { Activity, LayoutDashboard, Mic, RotateCcw, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export function WorkspaceHeader({ reset, locked }: { reset?: () => void; locked?: boolean }) {
  return <header className="topbar">
    <div className="brand">
      <div className="brand-mark"><Activity size={21}/></div>
      <div><strong>suno<span>.</span></strong><small>OPD SCRIBE</small></div>
    </div>
    <nav className="workspace-nav" aria-label="Main">
      {reset ? <span aria-current="page"><Mic size={15}/> Workspace</span>
        : <Link href="/"><Mic size={15}/> Workspace</Link>}
      {reset ? <Link href="/dashboard" aria-disabled={locked} onClick={e => { if (locked) e.preventDefault(); }}>
        <LayoutDashboard size={15}/> Dashboard</Link>
        : <span aria-current="page"><LayoutDashboard size={15}/> Dashboard</span>}
    </nav>
    <div className="top-actions">
      <span className="synthetic-badge"><ShieldCheck size={14}/> Synthetic data only</span>
      {reset && <button className="icon-button" title="New consultation" disabled={locked} onClick={reset}><RotateCcw size={17}/></button>}
    </div>
  </header>;
}
