import type { ClinicalNote, Segment } from './types';

export const pageSize = 10;
export const sources = {
  sample: 'Sample', record: 'Recording', upload: 'Upload', transcript: 'Pasted transcript',
};
export type Source = keyof typeof sources;
export type Summary = {
  id: string;
  createdAt: string;
  title: string;
  source?: Source;
  seconds: number | null;
  facts: number;
};
export type HistoryPage = {
  items: Summary[];
  matches: number;
  stats: { total: number; today: number; seconds: number | null; facts: number };
};
export type SavedCall = { note: ClinicalNote; segments: Segment[]; observations: string };

export function stamp(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}
