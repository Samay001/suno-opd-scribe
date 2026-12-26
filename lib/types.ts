export type Segment = { id: string; speaker: string; role?: 'Doctor' | 'Patient' | 'Unknown'; text: string; start: number | null; end: number | null };
export type Fact = { id: string; section: string; text: string; status: 'documented' | 'denied' | 'uncertain' | 'conflicting' | 'doctor-confirmed'; source: 'conversation' | 'doctor-observation'; evidenceIds: string[] };
export type ReviewIssue = { id: string; title: string; detail: string; severity: 'critical' | 'attention'; resolved: boolean; evidenceIds: string[] };
export type ClinicalNote = { facts: Fact[]; issues: ReviewIssue[]; roles: Record<string, 'Doctor' | 'Patient' | 'Unknown'> };
export const sections = ['Chief complaints', 'History of present illness', 'Relevant negatives', 'Medical history', 'Family history', 'Allergies', 'Vitals & examination', 'Assessment', 'Investigations', 'Medications', 'Plan & follow-up'];
export const emptyNote = (): ClinicalNote => ({ facts: [], issues: [], roles: {} });
