import { ClinicalNote, Fact, ReviewIssue, Segment, sections } from './types';

export function validateNote(raw: unknown, segments: Segment[]): ClinicalNote {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ids = new Set(segments.map(s => s.id));
  const facts: Fact[] = Array.isArray(data.facts) ? data.facts.slice(0, 80).flatMap((item, index) => {
    if (!item || typeof item !== 'object') return [];
    const f = item as Record<string, unknown>;
    const text = typeof f.text === 'string' ? f.text.trim().slice(0, 500) : '';
    const source = f.source === 'doctor-observation' ? 'doctor-observation' : 'conversation';
    const evidenceIds = Array.isArray(f.evidenceIds) ? f.evidenceIds.filter((id): id is string => typeof id === 'string' && ids.has(id)) : [];
    if (!text || (source === 'conversation' && evidenceIds.length === 0)) return [];
    return [{ id: `f${index + 1}`, section: sections.includes(String(f.section)) ? String(f.section) : 'History of present illness', text, status: ['documented','denied','uncertain','conflicting','doctor-confirmed'].includes(String(f.status)) ? f.status as Fact['status'] : 'uncertain', source, evidenceIds }];
  }) : [];
  const issues: ReviewIssue[] = Array.isArray(data.issues) ? data.issues.slice(0, 30).flatMap((item, index) => {
    if (!item || typeof item !== 'object') return [];
    const issue = item as Record<string, unknown>;
    if (typeof issue.title !== 'string' || typeof issue.detail !== 'string') return [];
    return [{id:`i${index + 1}`,title:issue.title.slice(0,120),detail:issue.detail.slice(0,300),severity:issue.severity === 'critical' ? 'critical' as const : 'attention' as const,resolved:issue.resolved === true,evidenceIds:Array.isArray(issue.evidenceIds) ? issue.evidenceIds.filter((id):id is string => typeof id === 'string' && ids.has(id)) : []}];
  }) : [];
  const roles: ClinicalNote['roles'] = {};
  const suppliedRoles = data.roles && typeof data.roles === 'object' ? data.roles as Record<string, unknown> : {};
  for (const speaker of new Set(segments.map(s => s.speaker))) roles[speaker] = suppliedRoles[speaker] === 'Doctor' || suppliedRoles[speaker] === 'Patient' ? suppliedRoles[speaker] as 'Doctor' | 'Patient' : 'Unknown';
  return {facts,issues,roles};
}
