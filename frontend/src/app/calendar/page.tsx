import type { Metadata } from 'next';
import CalendarPage from '@/components/calendar/CalendarPage';

export const metadata: Metadata = {
  title: 'Events Calendar | KMY Capital',
  description: 'Earnings reports and macro financial events — FOMC, CPI, NFP, PCE — with impact classification.',
};

export default function Calendar() {
  return <CalendarPage />;
}
