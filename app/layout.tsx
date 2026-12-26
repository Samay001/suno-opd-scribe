import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Suno | OPD Scribe', description: 'Evidence-backed clinical documentation for Indian OPDs' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
